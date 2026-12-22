//! Naskah FSTI: download any revision as a ZIP, straight from its Git commit.
//!
//! Documents and assets are both stored as blobs in the project repository, so
//! the archive holds exactly the files the History panel shows for that
//! revision. The ZIP format comes from the Workspace facade, which also builds
//! the current-project archive.

use super::local_repository::{ensure_initialized, InitializeRepositoryError};
use super::revision_transfer::RevisionTransferError;
use super::VersioningContext;
use crate::workspace::{build_project_zip, sanitize_project_path, BuildZipError};
use git2::{Oid, Repository, TreeWalkMode, TreeWalkResult};
use sqlx::PgPool;
use thiserror::Error;
use uuid::Uuid;

#[derive(Debug, Error)]
pub(crate) enum RevisionArchiveError {
    #[error("project {project_id} has no revision repository")]
    ProjectNotFound { project_id: Uuid },
    #[error("revision repository lookup failed for project {project_id}")]
    RepositoryPersistence {
        project_id: Uuid,
        #[source]
        source: sqlx::Error,
    },
    #[error("revision repository initialization failed for project {project_id}")]
    RepositoryInitialization {
        project_id: Uuid,
        #[source]
        source: InitializeRepositoryError,
    },
    #[error("revision files could not be read for project {project_id}")]
    Read {
        project_id: Uuid,
        #[source]
        source: RevisionTransferError,
    },
    #[error("revision archive worker failed for project {project_id}")]
    Worker {
        project_id: Uuid,
        #[source]
        source: tokio::task::JoinError,
    },
    #[error("revision archive creation failed for project {project_id}")]
    Archive {
        project_id: Uuid,
        #[source]
        source: BuildZipError,
    },
}

pub(crate) async fn revision_archive(
    db: &PgPool,
    versioning: &VersioningContext,
    project_id: Uuid,
    revision_id: &str,
) -> Result<Vec<u8>, RevisionArchiveError> {
    let entries = {
        let _git_lock = versioning.acquire_project_lock(project_id).await;
        let config = super::load_repository(db, project_id)
            .await
            .map_err(|source| RevisionArchiveError::RepositoryPersistence { project_id, source })?
            .ok_or(RevisionArchiveError::ProjectNotFound { project_id })?;
        ensure_initialized(&config.local_path, &config.default_branch).map_err(|source| {
            RevisionArchiveError::RepositoryInitialization { project_id, source }
        })?;
        read_revision_files(&config.local_path, revision_id)
            .map_err(|source| RevisionArchiveError::Read { project_id, source })?
    };
    tokio::task::spawn_blocking(move || build_project_zip(entries))
        .await
        .map_err(|source| RevisionArchiveError::Worker { project_id, source })?
        .map_err(|source| RevisionArchiveError::Archive { project_id, source })
}

/// Every file of a revision as (project path, bytes).
pub(super) fn read_revision_files(
    repository_path: &str,
    revision_id: &str,
) -> Result<Vec<(String, Vec<u8>)>, RevisionTransferError> {
    let repository = Repository::open(repository_path)
        .map_err(|source| RevisionTransferError::Git { source })?;
    let oid = Oid::from_str(revision_id)
        .map_err(|source| RevisionTransferError::InvalidRevisionId { source })?;
    let commit =
        repository
            .find_commit(oid)
            .map_err(|source| RevisionTransferError::RevisionNotFound {
                revision_id: revision_id.to_string(),
                source,
            })?;
    let tree = commit
        .tree()
        .map_err(|source| RevisionTransferError::Git { source })?;
    let mut blobs = Vec::new();
    let mut invalid_path = None;
    let walk_result = tree.walk(TreeWalkMode::PreOrder, |root, entry| {
        if entry.kind() != Some(git2::ObjectType::Blob) {
            return TreeWalkResult::Ok;
        }
        let Ok(name) = entry.name() else {
            return TreeWalkResult::Ok;
        };
        let raw_path = format!("{root}{name}");
        match sanitize_project_path(&raw_path) {
            Ok(path) => {
                blobs.push((path, entry.id()));
                TreeWalkResult::Ok
            }
            Err(_) => {
                invalid_path = Some(raw_path);
                TreeWalkResult::Abort
            }
        }
    });
    if let Some(path) = invalid_path {
        return Err(RevisionTransferError::InvalidPath { path });
    }
    walk_result.map_err(|source| RevisionTransferError::Git { source })?;
    blobs
        .into_iter()
        .map(|(path, id)| {
            let blob = repository
                .find_blob(id)
                .map_err(|source| RevisionTransferError::Git { source })?;
            Ok((path, blob.content().to_vec()))
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::read_revision_files;
    use super::RevisionTransferError;
    use git2::{Repository, Signature};
    use std::error::Error;
    use std::path::Path;

    fn commit_files(
        repo: &Repository,
        files: &[(&str, &[u8])],
    ) -> Result<git2::Oid, Box<dyn Error>> {
        let workdir = repo.workdir().ok_or("bare repository")?;
        let mut index = repo.index()?;
        for (path, bytes) in files {
            let full = workdir.join(path);
            if let Some(parent) = full.parent() {
                std::fs::create_dir_all(parent)?;
            }
            std::fs::write(&full, bytes)?;
            index.add_path(Path::new(path))?;
        }
        index.write()?;
        let tree = repo.find_tree(index.write_tree()?)?;
        let signature = Signature::now("Uji", "uji@example.com")?;
        let parents = match repo.head() {
            Ok(head) => vec![head.peel_to_commit()?],
            Err(_) => Vec::new(),
        };
        let parent_refs = parents.iter().collect::<Vec<_>>();
        Ok(repo.commit(
            Some("HEAD"),
            &signature,
            &signature,
            "uji",
            &tree,
            &parent_refs,
        )?)
    }

    #[test]
    fn reads_documents_and_assets_of_the_requested_revision() -> Result<(), Box<dyn Error>> {
        let dir = tempfile::tempdir()?;
        let repo = Repository::init(dir.path())?;
        let first = commit_files(
            &repo,
            &[
                ("main.tex", b"versi 1"),
                ("gambar/logo.png", &[0, 159, 146]),
            ],
        )?;
        commit_files(&repo, &[("main.tex", b"versi 2"), ("bab2.tex", b"baru")])?;
        let path = dir.path().to_str().ok_or("path")?;

        let mut files = read_revision_files(path, &first.to_string())?;
        files.sort();
        assert_eq!(
            files,
            vec![
                ("gambar/logo.png".to_string(), vec![0, 159, 146]),
                ("main.tex".to_string(), b"versi 1".to_vec()),
            ]
        );
        Ok(())
    }

    #[test]
    fn unknown_or_malformed_revisions_are_reported_as_such() -> Result<(), Box<dyn Error>> {
        let dir = tempfile::tempdir()?;
        let repo = Repository::init(dir.path())?;
        commit_files(&repo, &[("main.typ", b"halo")])?;
        let path = dir.path().to_str().ok_or("path")?;
        assert!(matches!(
            read_revision_files(path, "bukan-revisi"),
            Err(RevisionTransferError::InvalidRevisionId { .. })
        ));
        assert!(matches!(
            read_revision_files(path, "0123456789abcdef0123456789abcdef01234567"),
            Err(RevisionTransferError::RevisionNotFound { .. })
        ));
        Ok(())
    }
}
