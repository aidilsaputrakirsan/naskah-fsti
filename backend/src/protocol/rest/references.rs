//! Naskah FSTI: Zotero integration contracts.

use super::ApiErrorResponse;
use crate::references::{
    ConnectZoteroInput, ProjectZoteroLink, ProjectZoteroLinkListResponse, SyncProjectZoteroInput,
    UnlinkProjectZoteroInput, ZoteroCollectionListResponse, ZoteroConnectionStatus,
    ZoteroLibraryListResponse,
};

json_operation!(
    get_my_zotero,
    get,
    "/v1/auth/me/zotero",
    "references",
    200,
    ZoteroConnectionStatus
);
json_operation!(
    connect_my_zotero,
    put,
    "/v1/auth/me/zotero",
    "references",
    ConnectZoteroInput,
    200,
    ZoteroConnectionStatus
);
empty_operation!(
    disconnect_my_zotero,
    delete,
    "/v1/auth/me/zotero",
    "references",
    204
);
json_operation!(
    list_my_zotero_libraries,
    get,
    "/v1/auth/me/zotero/libraries",
    "references",
    200,
    ZoteroLibraryListResponse
);
json_operation!(
    list_my_zotero_collections,
    get,
    "/v1/auth/me/zotero/libraries/{library_type}/{library_id}/collections",
    "references",
    200,
    ZoteroCollectionListResponse
);
json_operation!(
    list_project_zotero_links,
    get,
    "/v1/projects/{project_id}/zotero/links",
    "references",
    200,
    ProjectZoteroLinkListResponse
);
json_operation!(
    sync_project_zotero,
    post,
    "/v1/projects/{project_id}/zotero/sync",
    "references",
    SyncProjectZoteroInput,
    200,
    ProjectZoteroLink
);
empty_operation!(
    unlink_project_zotero,
    post,
    "/v1/projects/{project_id}/zotero/unlink",
    "references",
    UnlinkProjectZoteroInput,
    204
);
