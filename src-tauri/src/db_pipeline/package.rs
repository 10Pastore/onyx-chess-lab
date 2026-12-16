//! Compresses a database to `.db3.zst` and checks that it decompresses to the same bytes.

use std::fs::File;
use std::io::{self, BufReader, BufWriter, Read, Write};
use std::path::Path;
use std::time::{Duration, Instant};

use sha2::{Digest, Sha256};

use super::{format_duration, mib};
use crate::error::Error;

/// Measured on 2026-12-13: 34 % of the original size (docs/public-launch-plan.es.md).
const LEVEL: i32 = 19;
/// The largest window zstd decoders accept by default, so the app needs no special setting.
const WINDOW_LOG: u32 = 27;
/// GitHub Releases rejects files of 2 GiB. Stop earlier, to leave time to split the file.
pub(super) const MAX_COMPRESSED_BYTES: u64 = 1900 * 1024 * 1024;

#[derive(Debug, Clone, PartialEq)]
pub(super) struct Compressed {
    pub db_size: u64,
    pub db_sha256: String,
    pub size: u64,
    pub sha256: String,
}

/// Hashes and counts what is read through it.
struct HashingReader<R> {
    inner: R,
    hasher: Sha256,
    bytes: u64,
}

impl<R: Read> HashingReader<R> {
    fn new(inner: R) -> Self {
        Self {
            inner,
            hasher: Sha256::new(),
            bytes: 0,
        }
    }

    fn finish(self) -> (u64, String) {
        let digest = self.hasher.finalize();
        (
            self.bytes,
            digest.iter().map(|byte| format!("{byte:02x}")).collect(),
        )
    }
}

impl<R: Read> Read for HashingReader<R> {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        let read = self.inner.read(buf)?;
        self.hasher.update(&buf[..read]);
        self.bytes += read as u64;
        Ok(read)
    }
}

/// Writes `output` through a `.partial` file, so a file with the final name is always complete
/// and verified.
pub(super) fn compress(input: &Path, output: &Path, max_bytes: u64) -> Result<Compressed, Error> {
    if output.exists() {
        return Err(Error::InvalidRequest(format!(
            "{} already exists",
            output.display()
        )));
    }
    let mut partial = output.as_os_str().to_owned();
    partial.push(".partial");
    let partial = Path::new(&partial);
    let result = compress_and_verify(input, partial, max_bytes);
    match &result {
        Ok(_) => std::fs::rename(partial, output)?,
        Err(_) => {
            let _ = std::fs::remove_file(partial);
        }
    }
    result
}

fn compress_and_verify(input: &Path, partial: &Path, max_bytes: u64) -> Result<Compressed, Error> {
    let started = Instant::now();
    let source = File::open(input)?;
    let total = source.metadata()?.len();
    let mut source = HashingReader::new(source);
    let threads = std::thread::available_parallelism().map_or(1, |count| count.get().min(8));

    let mut encoder = zstd::Encoder::new(BufWriter::new(File::create(partial)?), LEVEL)?;
    encoder.multithread(threads as u32)?;
    encoder.window_log(WINDOW_LOG)?;
    encoder.long_distance_matching(true)?;
    encoder.include_checksum(true)?;
    encoder.set_pledged_src_size(Some(total))?;

    let mut buffer = vec![0; 1024 * 1024];
    let mut last_report = Instant::now();
    loop {
        let read = source.read(&mut buffer)?;
        if read == 0 {
            break;
        }
        encoder.write_all(&buffer[..read])?;
        if last_report.elapsed() >= Duration::from_secs(10) {
            last_report = Instant::now();
            eprintln!(
                "  {:>6.0} of {:.0} MiB | {}",
                mib(source.bytes),
                mib(total),
                format_duration(started.elapsed())
            );
        }
    }
    encoder
        .finish()?
        .into_inner()
        .map_err(|error| error.into_error())?
        .sync_all()?;
    let (db_size, db_sha256) = source.finish();
    eprintln!("  compressed in {}", format_duration(started.elapsed()));

    // Read back from disk with the decoder defaults, as the app does.
    let verifying = Instant::now();
    let mut compressed = HashingReader::new(File::open(partial)?);
    let mut restored = HashingReader::new(zstd::Decoder::with_buffer(BufReader::with_capacity(
        1024 * 1024,
        &mut compressed,
    ))?);
    io::copy(&mut restored, &mut io::sink())?;
    let (_, restored_sha256) = restored.finish();
    let (size, sha256) = compressed.finish();
    if restored_sha256 != db_sha256 {
        return Err(Error::InvalidRequest(
            "the compressed file does not decompress to the original database".to_string(),
        ));
    }
    eprintln!("  verified in {}", format_duration(verifying.elapsed()));

    if size > max_bytes {
        return Err(Error::InvalidRequest(format!(
            "the compressed file is {:.0} MiB and the limit is {:.0} MiB: GitHub rejects files of 2 GiB",
            mib(size),
            mib(max_bytes)
        )));
    }
    Ok(Compressed {
        db_size,
        db_sha256,
        size,
        sha256,
    })
}
