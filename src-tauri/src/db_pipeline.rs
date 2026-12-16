//! Console entry point of the monthly database pipeline (Stage 5 of
//! `docs/public-launch-plan.es.md`). Built only with the `db-pipeline` Cargo feature, which
//! release builds of the app never enable:
//!
//! ```text
//! cargo run --release --features db-pipeline -- db-pipeline <command> ...
//! ```
//!
//! - `convert` turns a PGN file (`.pgn`, `.pgn.bz2`, `.pgn.zst`) or a `.7z` archive holding one
//!   PGN into a `.db3`. 7-Zip streams the archive, so the PGN is never written to disk.
//! - `validate` checks a converted database.
//! - `package` validates it, compresses it to `.db3.zst` and records it in `manifest.json`.

mod bases;
mod manifest;
mod package;
#[cfg(test)]
mod tests;
mod validate;

use std::collections::HashMap;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use std::time::{Duration, Instant};

use self::bases::{check_version, Base};
use self::manifest::{Manifest, ManifestEntry, MANIFEST_FILE};
use self::validate::{validate, Expected, Report};
use crate::db::{convert_pgn_sources, open_pgn_file, ConvertEvent, PgnSource};
use crate::error::Error;
use crate::AppState;

const USAGE: &str = "\
Usage:
  db-pipeline convert <input>... <output.db3> [options]
  db-pipeline validate <database.db3> --base <id> --version <YYYY-MM> [options]
  db-pipeline package <database.db3> <output folder> --base <id> --version <YYYY-MM> [options]

convert: <input> is a .pgn, .pgn.bz2, .pgn.zst or a .7z archive with one PGN inside.
Several inputs (a base and its updates) are joined into one database, in order.
The output must not exist yet: the pipeline never appends to a database.
  --base <id> --version <YYYY-MM>  Title and credits of a published base
  --title <text>                   Database title (default: the input file name)
  --description <text>             Database description
  --max-mib <n>                    Stop after <n> MiB of each PGN (for timing samples)

validate, package:
  --previous <manifest.json>  Version to compare the counts with
                              (package default: the manifest in the output folder)
  --allow-shrink              Accept a base that lost more than 1 % of its games

package writes <id>-<version>.db3.zst and updates manifest.json in the output folder.

Bases: lumbras-otb, lumbras-online, aj-cor.
Set ONYX_7Z to the 7z executable if it is not in C:\\Program Files\\7-Zip or on PATH.";

enum Failure {
    Usage(String),
    Run(Error),
}

impl From<String> for Failure {
    fn from(message: String) -> Self {
        Failure::Usage(message)
    }
}

impl From<Error> for Failure {
    fn from(error: Error) -> Self {
        Failure::Run(error)
    }
}

/// Runs the pipeline with the arguments after `db-pipeline` and returns the exit code.
pub fn run(args: Vec<String>) -> i32 {
    let rest = args.get(1..).unwrap_or_default();
    let result = match args.first().map(String::as_str) {
        Some("convert") => parse_convert(rest)
            .map_err(Failure::from)
            .and_then(|options| convert(options).map_err(Failure::from)),
        Some("validate") => run_validate(rest),
        Some("package") => run_package(rest),
        _ => {
            eprintln!("{USAGE}");
            return 2;
        }
    };
    match result {
        Ok(()) => 0,
        Err(Failure::Run(error)) => {
            eprintln!("error: {error}");
            1
        }
        Err(Failure::Usage(message)) => {
            eprintln!("error: {message}\n\n{USAGE}");
            2
        }
    }
}

/// Command line arguments: positional ones, `--option value` and `--flag`.
struct Arguments {
    positional: Vec<PathBuf>,
    options: HashMap<String, String>,
}

impl Arguments {
    fn parse(args: &[String], with_value: &[&str], flags: &[&str]) -> Result<Self, String> {
        let mut positional = Vec::new();
        let mut options = HashMap::new();
        let mut iter = args.iter();
        while let Some(arg) = iter.next() {
            if with_value.contains(&arg.as_str()) {
                let value = iter.next().ok_or_else(|| format!("{arg} needs a value"))?;
                options.insert(arg.clone(), value.clone());
            } else if flags.contains(&arg.as_str()) {
                options.insert(arg.clone(), String::new());
            } else if arg.starts_with("--") {
                return Err(format!("unknown option {arg}"));
            } else {
                positional.push(PathBuf::from(arg));
            }
        }
        Ok(Self {
            positional,
            options,
        })
    }

    fn take(&mut self, option: &str) -> Option<String> {
        self.options.remove(option)
    }

    fn paths<const N: usize>(&mut self, wanted: &str) -> Result<[PathBuf; N], String> {
        <[PathBuf; N]>::try_from(std::mem::take(&mut self.positional))
            .map_err(|_| format!("expected exactly {wanted}"))
    }

    /// `--base` and `--version`, which only make sense together.
    fn base(&mut self) -> Result<Option<(&'static Base, String)>, String> {
        match (self.take("--base"), self.take("--version")) {
            (None, None) => Ok(None),
            (Some(id), Some(version)) => {
                check_version(&version)?;
                Ok(Some((Base::find(&id)?, version)))
            }
            _ => Err("--base and --version go together".to_string()),
        }
    }
}

struct ConvertOptions {
    inputs: Vec<PathBuf>,
    output: PathBuf,
    title: Option<String>,
    description: String,
    max_bytes: Option<u64>,
}

fn parse_convert(args: &[String]) -> Result<ConvertOptions, String> {
    let mut args = Arguments::parse(
        args,
        &[
            "--base",
            "--version",
            "--title",
            "--description",
            "--max-mib",
        ],
        &[],
    )?;
    let mut inputs = std::mem::take(&mut args.positional);
    let output = inputs.pop().filter(|_| !inputs.is_empty());
    let output = output.ok_or_else(|| "expected <input>... and <output.db3>".to_string())?;
    if output
        .extension()
        .is_none_or(|extension| !extension.eq_ignore_ascii_case("db3"))
    {
        return Err("the last path must be the <output.db3>".to_string());
    }
    let max_bytes = match args.take("--max-mib") {
        Some(value) => {
            let mib: u64 = value
                .parse()
                .map_err(|_| "--max-mib needs a whole number".to_string())?;
            Some(mib * 1024 * 1024)
        }
        None => None,
    };
    let (mut title, mut description) = (args.take("--title"), args.take("--description"));
    if let Some((base, version)) = args.base()? {
        if title.is_some() || description.is_some() {
            return Err("--base already sets the title and the description".to_string());
        }
        title = Some(base.info_title(&version));
        description = Some(base.info_description());
    }
    Ok(ConvertOptions {
        inputs,
        output,
        title,
        description: description.unwrap_or_default(),
        max_bytes,
    })
}

struct CheckOptions {
    base: &'static Base,
    version: String,
    previous: Option<PathBuf>,
    allow_shrink: bool,
}

fn parse_check<const N: usize>(
    args: &[String],
    wanted: &str,
) -> Result<([PathBuf; N], CheckOptions), String> {
    let mut args = Arguments::parse(
        args,
        &["--base", "--version", "--previous"],
        &["--allow-shrink"],
    )?;
    let paths = args.paths(wanted)?;
    let (base, version) = args
        .base()?
        .ok_or_else(|| "--base and --version are required".to_string())?;
    Ok((
        paths,
        CheckOptions {
            base,
            version,
            previous: args.take("--previous").map(PathBuf::from),
            allow_shrink: args.take("--allow-shrink").is_some(),
        },
    ))
}

/// Validates the database and fails if any check did.
fn check(database: &Path, options: &CheckOptions) -> Result<Report, Error> {
    let previous = match &options.previous {
        Some(path) => Manifest::read(path)?.entry(options.base.id).cloned(),
        None => None,
    };
    eprintln!("Validating {}", database.display());
    let started = Instant::now();
    let report = validate(
        database,
        &Expected {
            base: options.base,
            version: &options.version,
            previous: previous.as_ref(),
            allow_shrink: options.allow_shrink,
        },
    )?;
    eprintln!("  validated in {}", format_duration(started.elapsed()));
    if report.failures.is_empty() {
        Ok(report)
    } else {
        Err(Error::InvalidRequest(format!(
            "{} check(s) failed:\n  {}",
            report.failures.len(),
            report.failures.join("\n  ")
        )))
    }
}

fn run_validate(args: &[String]) -> Result<(), Failure> {
    let ([database], options) = parse_check(args, "<database.db3>")?;
    check(&database, &options)?;
    Ok(())
}

fn run_package(args: &[String]) -> Result<(), Failure> {
    let ([database, folder], mut options) =
        parse_check(args, "<database.db3> and <output folder>")?;
    let manifest_path = folder.join(MANIFEST_FILE);
    if options.previous.is_none() && manifest_path.exists() {
        options.previous = Some(manifest_path.clone());
    }
    package(&database, &folder, &manifest_path, &options)?;
    Ok(())
}

fn package(
    database: &Path,
    folder: &Path,
    manifest_path: &Path,
    options: &CheckOptions,
) -> Result<(), Error> {
    let CheckOptions { base, version, .. } = options;
    let file = format!("{}-{version}.db3.zst", base.id);
    let output = folder.join(&file);
    if output.exists() {
        return Err(Error::InvalidRequest(format!(
            "{} already exists",
            output.display()
        )));
    }
    let report = check(database, options)?;

    std::fs::create_dir_all(folder)?;
    eprintln!("Compressing to {}", output.display());
    let compressed = package::compress(database, &output, package::MAX_COMPRESSED_BYTES)?;
    let facts = report.facts;
    let summary = format!(
        "{} {version}: {} games | newest {} | {:.0} MiB -> {:.0} MiB ({:.1} %)\n  sha256 {}",
        base.id,
        facts.game_count,
        facts.newest_game.as_deref().unwrap_or("unknown"),
        mib(compressed.db_size),
        mib(compressed.size),
        compressed.size as f64 / compressed.db_size as f64 * 100.0,
        compressed.sha256
    );
    manifest::upsert(
        manifest_path,
        ManifestEntry {
            id: base.id.to_string(),
            version: version.clone(),
            title: base.title.to_string(),
            description: base.description.to_string(),
            game_count: facts.game_count,
            player_count: facts.player_count,
            event_count: facts.event_count,
            site_count: facts.site_count,
            newest_game: facts.newest_game,
            storage_size: compressed.db_size,
            db_sha256: compressed.db_sha256,
            file,
            compressed_size: compressed.size,
            sha256: compressed.sha256,
            source: base.source(),
            licenses: base.licenses(),
            changes: base.changes(),
        },
    )?;
    eprintln!("\n{summary}");
    for warning in &report.warnings {
        eprintln!("  warning: {warning}");
    }
    eprintln!("  manifest {}", manifest_path.display());
    Ok(())
}

/// Counts the bytes read through it, so progress can show how much PGN was consumed.
struct CountingReader<R> {
    inner: R,
    count: Arc<AtomicU64>,
}

impl<R: Read> Read for CountingReader<R> {
    fn read(&mut self, buf: &mut [u8]) -> std::io::Result<usize> {
        let read = self.inner.read(buf)?;
        self.count.fetch_add(read as u64, Ordering::Relaxed);
        Ok(read)
    }
}

fn seven_zip() -> PathBuf {
    if let Some(path) = std::env::var_os("ONYX_7Z") {
        return PathBuf::from(path);
    }
    let installed = Path::new(r"C:\Program Files\7-Zip\7z.exe");
    if installed.exists() {
        return installed.to_path_buf();
    }
    PathBuf::from("7z")
}

/// Starts 7-Zip writing the archive's only file to its stdout.
/// A sample (`--max-mib`) stops reading early, which makes 7-Zip complain about the closed
/// pipe: its messages are hidden then.
fn stream_7z(archive: &Path, sample: bool) -> Result<(Child, PgnSource), Error> {
    let mut child = Command::new(seven_zip())
        .args(["e", "-so", "-bd"])
        .arg(archive)
        .stdout(Stdio::piped())
        .stderr(if sample {
            Stdio::null()
        } else {
            Stdio::inherit()
        })
        .spawn()
        .map_err(|error| Error::InvalidRequest(format!("could not start 7-Zip: {error}")))?;
    let stdout = child.stdout.take().expect("stdout is piped");
    let name = archive
        .file_name()
        .map(|name| name.to_string_lossy().into_owned());
    Ok((child, (name, Box::new(stdout))))
}

fn format_duration(duration: Duration) -> String {
    let seconds = duration.as_secs();
    format!("{}m{:02}s", seconds / 60, seconds % 60)
}

fn mib(bytes: u64) -> f64 {
    bytes as f64 / (1024.0 * 1024.0)
}

fn convert(options: ConvertOptions) -> Result<(), Error> {
    if options.output.exists() {
        return Err(Error::InvalidRequest(format!(
            "{} already exists; the pipeline never appends to a database",
            options.output.display()
        )));
    }
    let title = options.title.clone().unwrap_or_else(|| {
        options.inputs[0]
            .file_stem()
            .map(|stem| stem.to_string_lossy().into_owned())
            .unwrap_or_else(|| "Database".to_string())
    });

    let consumed = Arc::new(AtomicU64::new(0));
    let mut children = Vec::new();
    let mut sources: Vec<Result<PgnSource, Error>> = Vec::new();
    for input in &options.inputs {
        let is_7z = input
            .extension()
            .is_some_and(|extension| extension.eq_ignore_ascii_case("7z"));
        let (name, reader) = if is_7z {
            // Every 7-Zip starts now and waits on its pipe until its turn comes.
            let (child, source) = stream_7z(input, options.max_bytes.is_some())?;
            children.push(child);
            source
        } else {
            open_pgn_file(input)?
        };
        let counted = CountingReader {
            inner: reader,
            count: consumed.clone(),
        };
        let reader: Box<dyn Read + Send> = match options.max_bytes {
            Some(limit) => Box::new(counted.take(limit)),
            None => Box::new(counted),
        };
        sources.push(Ok((name, reader)));
        eprintln!("Reading {}", input.display());
    }
    eprintln!(
        "Converting to {}{}",
        options.output.display(),
        options
            .max_bytes
            .map(|limit| format!(" (sample: first {:.0} MiB of PGN)", mib(limit)))
            .unwrap_or_default()
    );

    let state = AppState::default();
    let started = Instant::now();
    let mut last_report = Instant::now();
    let mut phase_started = Instant::now();
    let result = convert_pgn_sources(
        sources,
        &options.output,
        None,
        &title,
        &options.description,
        &state,
        &mut |event| match event {
            ConvertEvent::Phase(phase) => {
                if phase != "importing" {
                    eprintln!(
                        "  phase {phase} (after {})",
                        format_duration(phase_started.elapsed())
                    );
                }
                phase_started = Instant::now();
            }
            ConvertEvent::Progress(games, elapsed_ms, _) => {
                if last_report.elapsed() >= Duration::from_secs(10) {
                    last_report = Instant::now();
                    let seconds = (elapsed_ms as f64 / 1000.0).max(0.001);
                    let bytes = consumed.load(Ordering::Relaxed);
                    eprintln!(
                        "  {games:>10} games | {:>8.0} MiB PGN | {:>6.0} games/s | {:>5.1} MiB/s | {}",
                        mib(bytes),
                        games as f64 / seconds,
                        mib(bytes) / seconds,
                        format_duration(started.elapsed())
                    );
                }
            }
        },
    );

    for child in &mut children {
        // With --max-mib the archive is not read to the end: stop 7-Zip.
        if options.max_bytes.is_some() {
            let _ = child.kill();
        }
        let status = child.wait()?;
        if options.max_bytes.is_none() && !status.success() && result.is_ok() {
            let _ = std::fs::remove_file(&options.output);
            return Err(Error::InvalidRequest(format!(
                "7-Zip failed ({status}); the database was removed"
            )));
        }
    }

    let summary = result?;
    let total = started.elapsed();
    let pgn_bytes = consumed.load(Ordering::Relaxed);
    let output_bytes = std::fs::metadata(&options.output)?.len();
    let import_seconds = summary.import_time.as_secs_f64().max(0.001);
    eprintln!();
    eprintln!("Done in {}", format_duration(total));
    eprintln!(
        "  import    {} ({:.0} games/s, {:.1} MiB/s of PGN)",
        format_duration(summary.import_time),
        summary.imported_games as f64 / import_seconds,
        mib(pgn_bytes) / import_seconds
    );
    eprintln!("  indexes   {}", format_duration(summary.index_time));
    eprintln!("  finalize  {}", format_duration(summary.finalize_time));
    eprintln!(
        "  games {} | players {} | events {} | sites {}",
        summary.game_count, summary.player_count, summary.event_count, summary.site_count
    );
    eprintln!(
        "  PGN read {:.0} MiB -> database {:.0} MiB",
        mib(pgn_bytes),
        mib(output_bytes)
    );
    Ok(())
}
