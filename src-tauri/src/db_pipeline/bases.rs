//! The databases the pipeline publishes, with the source and licence each one must credit.

use super::manifest::{License, Source};

pub(super) struct Base {
    pub id: &'static str,
    pub title: &'static str,
    /// What the catalog says about it.
    pub description: &'static str,
    pub source_name: &'static str,
    pub source_url: &'static str,
    /// Name, link and which games it covers.
    pub licenses: &'static [(&'static str, &'static str, &'static str)],
    /// Fewer games than this means a truncated or wrong source, even without a previous version
    /// to compare with.
    pub min_games: u64,
}

const LUMBRAS_LICENSES: &[(&str, &str, &str)] = &[
    (
        "CC BY-NC 4.0",
        "https://creativecommons.org/licenses/by-nc/4.0/",
        "database",
    ),
    (
        "CC BY-SA 4.0",
        "https://creativecommons.org/licenses/by-sa/4.0/",
        "games from Lichess",
    ),
];

pub(super) const BASES: &[Base] = &[
    Base {
        id: "lumbras-otb",
        title: "Lumbra's Gigabase OTB Complete",
        description: "Over-the-board games from Lumbra's Gigabase.",
        source_name: "Lumbra's Gigabase",
        source_url: "https://lumbrasgigabase.com/",
        licenses: LUMBRAS_LICENSES,
        min_games: 13_000_000,
    },
    Base {
        id: "lumbras-online",
        title: "Lumbra's Gigabase Online Complete",
        description: "Online games from Lumbra's Gigabase. None of them are in the OTB database.",
        source_name: "Lumbra's Gigabase",
        source_url: "https://lumbrasgigabase.com/",
        licenses: LUMBRAS_LICENSES,
        min_games: 6_500_000,
    },
    Base {
        id: "aj-cor",
        title: "Ajedrez Data - Correspondence",
        description: "Correspondence games collected by Ajedrez Data.",
        source_name: "Ajedrez Data",
        source_url: "https://ajedrezdata.com/",
        licenses: &[(
            "Public domain (declared by the author)",
            "https://ajedrezdata.com/",
            "database",
        )],
        // AJ-CORR-PGN-000 (1,591,998 games) and its update 001 (68,478): more than either one.
        min_games: 1_620_000,
    },
];

impl Base {
    pub fn find(id: &str) -> Result<&'static Base, String> {
        BASES.iter().find(|base| base.id == id).ok_or_else(|| {
            let known: Vec<_> = BASES.iter().map(|base| base.id).collect();
            format!("unknown base {id}; known bases: {}", known.join(", "))
        })
    }

    pub fn source(&self) -> Source {
        Source {
            name: self.source_name.to_string(),
            url: self.source_url.to_string(),
        }
    }

    pub fn licenses(&self) -> Vec<License> {
        self.licenses
            .iter()
            .map(|(name, url, applies_to)| License {
                name: name.to_string(),
                url: url.to_string(),
                applies_to: applies_to.to_string(),
            })
            .collect()
    }

    /// The change made to the source, which its licence asks to state.
    pub fn changes(&self) -> String {
        "Converted from PGN to an Onyx .db3 database by Onyx Chess Lab.".to_string()
    }

    /// Title stored inside the database.
    pub fn info_title(&self, version: &str) -> String {
        format!("{} {version}", self.title)
    }

    /// Description stored inside the database, so the credit travels with the file.
    pub fn info_description(&self) -> String {
        let licenses: Vec<_> = self
            .licenses
            .iter()
            .map(|(name, url, applies_to)| format!("{name} ({applies_to}): {url}"))
            .collect();
        format!(
            "{} Source: {} ({}). {} License: {}",
            self.description,
            self.source_name,
            self.source_url,
            self.changes(),
            licenses.join("; ")
        )
    }
}

/// Versions are the month of the source, `YYYY-MM`.
pub(super) fn check_version(version: &str) -> Result<(), String> {
    let valid = version.len() == 7
        && version.split_once('-').is_some_and(|(year, month)| {
            year.len() == 4
                && year.bytes().all(|byte| byte.is_ascii_digit())
                && month.bytes().all(|byte| byte.is_ascii_digit())
                && (1..=12).contains(&month.parse().unwrap_or(0))
        });
    if valid {
        Ok(())
    } else {
        Err(format!("version must look like 2026-12, not {version}"))
    }
}
