//! Naskah FSTI: reference libraries (Zotero) linked to project .bib files.
//!
//! Owns the encrypted per-account Zotero API key, the Zotero Web API client,
//! and the link between a project .bib file and a Zotero library or
//! collection. Writing the file goes through the Workspace integration facade.

mod cipher;
mod config;
mod http;
mod persistence;
mod zotero_api;

pub(crate) use config::ZoteroConfig;
pub(crate) use http::{
    connect_my_zotero, disconnect_my_zotero, get_my_zotero, list_my_zotero_collections,
    list_my_zotero_libraries, list_project_zotero_links, sync_project_zotero,
    unlink_project_zotero, ConnectZoteroInput, ProjectZoteroLinkListResponse,
    SyncProjectZoteroInput, UnlinkProjectZoteroInput, ZoteroCollectionListResponse,
    ZoteroConnectionStatus, ZoteroLibraryListResponse,
};
pub(crate) use persistence::ProjectZoteroLink;
