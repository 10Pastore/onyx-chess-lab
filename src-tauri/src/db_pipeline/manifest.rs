//! `manifest.json`: one entry per published database, written next to the `.db3.zst` files.
//! The app catalog is made from it, and next month's validation compares against it.

use std::path::Path;

use serde::{Deserialize, Serialize};

use crate::error::Error;

pub(super) const MANIFEST_FILE: &str = "manifest.json";
const FORMAT_VERSION: u32 = 1;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub(super) struct Manifest {
    pub format_version: u32,
    pub databases: Vec<ManifestEntry>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub(super) struct ManifestEntry {
    pub id: String,
    /// Month of the source, `YYYY-MM`.
    pub version: String,
    pub title: String,
    pub description: String,
    pub game_count: u64,
    /// The player, event and site counts include the "Unknown" row every database has.
    pub player_count: u64,
    pub event_count: u64,
    pub site_count: u64,
    /// Latest complete game date, `YYYY.MM.DD`.
    pub newest_game: Option<String>,
    /// Size and SHA-256 of the `.db3`, once decompressed.
    pub storage_size: u64,
    pub db_sha256: String,
    /// The compressed file to publish, its size and SHA-256.
    pub file: String,
    pub compressed_size: u64,
    pub sha256: String,
    pub source: Source,
    pub licenses: Vec<License>,
    pub changes: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub(super) struct Source {
    pub name: String,
    pub url: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub(super) struct License {
    pub name: String,
    pub url: String,
    pub applies_to: String,
}

impl Manifest {
    /// Reads a manifest; a missing file is an error.
    pub fn read(path: &Path) -> Result<Self, Error> {
        let invalid = |error: String| Error::InvalidRequest(format!("{}: {error}", path.display()));
        let text = std::fs::read_to_string(path).map_err(|error| invalid(error.to_string()))?;
        let manifest: Manifest =
            serde_json::from_str(&text).map_err(|error| invalid(error.to_string()))?;
        if manifest.format_version != FORMAT_VERSION {
            return Err(invalid(format!(
                "unsupported manifest format {}",
                manifest.format_version
            )));
        }
        Ok(manifest)
    }

    pub fn entry(&self, id: &str) -> Option<&ManifestEntry> {
        self.databases.iter().find(|entry| entry.id == id)
    }
}

/// Adds the entry to the manifest at `path`, replacing the one with the same id.
pub(super) fn upsert(path: &Path, entry: ManifestEntry) -> Result<(), Error> {
    let mut manifest = if path.exists() {
        Manifest::read(path)?
    } else {
        Manifest {
            format_version: FORMAT_VERSION,
            databases: Vec::new(),
        }
    };
    match manifest
        .databases
        .iter_mut()
        .find(|current| current.id == entry.id)
    {
        Some(current) => *current = entry,
        None => manifest.databases.push(entry),
    }
    let mut text = serde_json::to_string_pretty(&manifest)
        .map_err(|error| Error::InvalidRequest(error.to_string()))?;
    text.push('\n');
    let partial = path.with_extension("json.partial");
    std::fs::write(&partial, text)?;
    std::fs::rename(&partial, path)?;
    Ok(())
}
