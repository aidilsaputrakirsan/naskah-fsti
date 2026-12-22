---
title: "Identity and access"
summary: "Login authorities, account identity, sessions, project authorization, organizations, sharing, and Git tokens."
status: current
type: architecture
scope: community
audience:
  - backend-contributor
  - operator
  - security-reviewer
  - coding-agent
topics:
  - authentication
  - oidc
  - authorization
  - sharing
related:
  - docs/community/architecture/external-repositories.md
  - docs/community/configuration/external-git.md
  - docs/community/operations/deployment.md
  - docs/community/reference/api.md
code_paths:
  - backend/src/access
  - backend/src/external_repositories/login
  - backend/src/external_repositories/oauth
---

# Identity and access

Identity, application authorization, and repository authorization are distinct
capabilities even when one external-provider callback supplies both an
application session and a repository grant.

## Login authorities

Supported application identities are:

- local accounts with Argon2 password verification and session cookies;
- one generic discovery-based OIDC configuration;
- any configured external repository provider with `login_enabled = true`.

The public auth config exposes an ordered `identity_providers` collection for
the sign-in page. Repository provider configuration is independent: an
instance may permit connection without being a login option.

The platform account is identified by its internal user UUID. It may own many
login methods. A federated login method is the tuple:

```text
(authority_kind, authority_id, subject)
```

Generic OIDC uses normalized issuer as the authority ID. An OIDC login is
rejected unless the verified ID token carries a non-empty `email` with
`email_verified=true`; the display name comes from the `name` claim, then
`preferred_username`. External login uses
the stable provider instance ID. The full tuple maps to exactly one platform
account, and one account may bind at most one subject for an authority.

Subject is not globally unique, and accounts are never merged by matching
email. A verified email already owned by another account produces an account
link prompt: the user authenticates through an existing method and then
explicitly connects the new provider. The first provider used to create an
account is only its initial login method, not a permanent primary authority.

Removing an external connection also removes its external login method when it
has one. Access rejects removal of the final login method; a local password
counts as a login method independently of federated identities.

## Sessions and credential storage

Application sessions use an HTTP-only, `SameSite=Lax` cookie. With
`COOKIE_SECURE=true` every authentication cookie (session and OIDC login state)
carries the `__Host-` prefix, so a sibling subdomain on a shared parent domain
cannot plant or overwrite it. Because `SameSite` treats sibling subdomains as
same-site, Core also rejects unsafe-method requests and WebSocket upgrades whose
`Origin` does not match the request `Host`; requests without `Origin` (Git
clients, workers) are unaffected. Session, personal access, and
named guest tokens are stored as 32-byte SHA-256 fingerprints; plaintext is
not recoverable. Personal access token plaintext is returned once at creation.
Project share links are intentionally recoverable and store one canonical token
value so managers can copy an existing link.

Naskah FSTI hardening (`AUDIT.md`):

- OIDC login uses PKCE (S256). The code verifier is kept with the one-time
  login state in `oidc_states.pkce_verifier` and sent with the code exchange,
  so an intercepted authorization code cannot be redeemed elsewhere.
- With `COOKIE_SECURE=true` responses also carry
  `Strict-Transport-Security: max-age=31536000`, without `includeSubDomains`
  because the parent domain is shared with other applications.
- Sign-in endpoints are rate-limited per client IP in memory, in a one-minute
  window: `AUTH_RATE_LIMIT_PER_MINUTE` (default 20) for password login,
  registration and share-link temporary login, and six times that for
  `/v1/auth/oidc/*`, since a campus NAT may put many lecturers behind one
  address. Excess requests get `429` with `Retry-After`. `0` disables the
  limit (CI does). Behind Dokploy's Traefik set
  `RATE_LIMIT_TRUST_FORWARDED_FOR=true`, so the client is the right-most
  `X-Forwarded-For` entry rather than the proxy.
- Request tracing logs the path without the query string, because WebSocket
  URLs may carry `share_token`, `guest_session` or `session_token`. The web
  client authenticates its WebSockets with the session cookie and never puts
  a session token in the URL.

Provider OAuth grants are encrypted with the deployment-level external Git key.
Tokens never appear in browser configuration, Git URLs, provider TOML, or
distribution JSON.

## Project authorization

Access computes effective project capability from all applicable sources:

- direct project role;
- organization grant and membership;
- OIDC group-role mapping;
- authenticated share-link redemption;
- named temporary guest session.

Read, write, and manage are separate capabilities. A weaker direct role does
not mask a stronger organization grant. REST and WebSocket boundaries ask the
Access façade; they never rely on UI visibility or query grant tables directly.

Project access changes advance an access epoch and notify realtime clients so
stale connections reauthorize.

## Organizations and sharing

Organizations own memberships and administrators. OIDC group synchronization
may grant organization roles but cannot silently downgrade an existing owner.

Naskah FSTI: organization membership opens the content of projects shared
with that organization, so a site administrator cannot map an OIDC group they
belong to (`403`, audited as `admin.org_group_role.self_mapping_refused`).
Another administrator has to create that mapping. Every membership change made
by group synchronization at sign-in is audited as
`organization.membership.sync` with the organization IDs.

### Administrator roles (Naskah FSTI)

- **Admin fakultas** is a site administrator (owner of the built-in site
  organization). They manage sign-in settings, organizations, OIDC group
  mappings, storage quotas and the audit log, and see account and project
  metadata (names, owners, sizes). Site administrators have no bypass in
  project authorization, so they cannot open a lecturer's documents.
- **Admin prodi** is the owner of a study-programme organization. They manage
  that organization's members but likewise see project content only when a
  project is shared with them or with their organization by its owner.

A signed-in user redeeming a share link receives a durable project role. A
named temporary guest receives a scoped, expiring project session. Revoking a
link prevents new redemption; it does not silently revoke an authenticated
role already granted through that link. Marking a project as a template
revokes its temporary guest sessions in the template-status transaction.

Naskah FSTI: share links are off until a project manager enables one, and
every link expires. A link created without `expires_at` lasts 30 days, and no
link may outlive `SHARE_LINK_MAX_DAYS` (default 90). Larger requests are refused
with `400`. Settings → Access offers 7, 30 or 90 days and shows the expiry
date. An expired link is shown as disabled. `SHARE_LINK_MAX_DAYS=0` restores
the upstream behaviour of links without an expiry.

## Bootstrap administration

The service does not create a default administrator or print a password on
startup. `BOOTSTRAP_ADMIN_EMAILS` is a comma-separated allowlist: when a
matching user successfully signs in with a verified email, that account is
promoted to site administrator. Local registration cannot prove email
ownership, so it claims a bootstrap address only when
`AUTH_BOOTSTRAP_ADMIN_VIA_LOCAL_REGISTRATION=true` (development only). Production deployments should set the allowlist before the
first intended administrator authenticates, then manage access through normal
policy.

`AUTH_DEV_HEADER_ENABLED` is a development-only identity override and must be
disabled in production. Naskah FSTI refuses to start when it is enabled
together with `COOKIE_SECURE=true` or an `https://` `APP_URL`.

## Campus email-domain policy (Naskah FSTI)

Naskah FSTI admits OIDC sign-ins by verified email domain and derives a campus
role from it (`backend/src/access/campus_policy.rs`):

- `ALLOWED_EMAIL_DOMAINS` lists `domain=role` pairs, with roles `dosen`, `staf`
  or `mahasiswa`. The domain after the last `@` must equal a listed domain
  exactly, so look-alikes such as `lecturer.itk.ac.id.evil.com` and
  sub-subdomains are rejected. Empty keeps the upstream behaviour: any verified
  email is accepted, without a role. A malformed value stops the server at
  startup.
- The check runs in the OIDC callback after ID-token verification and the
  `email_verified` requirement, and before account provisioning or
  `BOOTSTRAP_ADMIN_EMAILS` promotion. Rejected sign-ins redirect to
  `/signin?auth_error=domain_not_allowed`, and an unverified email redirects to
  `auth_error=email_unverified`. A rejection is audited as
  `auth.oidc.domain_rejected`, which records the domain only.
- The role is stored in `users.campus_role` and replaced on every sign-in.
  `/v1/auth/me` returns `campus_role` and a `can_create_projects` hint.
- `STUDENT_CAN_CREATE_PROJECT=false` (the default) stops `mahasiswa` accounts
  from owning new projects. `access::ensure_can_create_projects` enforces this
  on project creation, copy, built-in template instantiation, external Git
  import and PPTX import. Students still open projects they were invited to.
- When `ALLOWED_EMAIL_DOMAINS` is set and the Admin authentication settings
  have never been saved, local password login and registration start
  disabled: campus accounts sign in through the identity provider.
  `AUTH_ALLOW_LOCAL_LOGIN`/`AUTH_ALLOW_LOCAL_REGISTRATION=true` or the Admin
  page turn them back on.
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` select Google
  (`https://accounts.google.com`) as the OIDC provider unless `OIDC_*` values
  are set. `GOOGLE_HOSTED_DOMAIN` adds the `hd` hint, which only affects the
  account chooser.

`AUTH_ANONYMOUS_MODE`, when set, also binds request authorization for share
tokens and guest sessions, not only the settings shown to clients.

The operator walkthrough is in `SETUP-GOOGLE.md` at the repository root.

## Email invitations (Naskah FSTI)

Projects are private: only the owner and the people they invite can open them.
Project managers invite by email from Settings → Access
(`backend/src/access/project_invitation.rs`):

- `POST /v1/projects/{project_id}/invitations` takes `{email, permission}`,
  with `permission` either `read` or `write`. The address is trimmed and
  lowercased. When `ALLOWED_EMAIL_DOMAINS` is set, only those domains can be
  invited.
- If an account already uses that address, the role is granted at once
  (`status: "granted"`). Inviting the owner's own address is refused, so an
  owner is never downgraded.
- Otherwise a row in `project_invitations` is kept (`status: "pending"`). It
  becomes a direct role the first time that address signs in through OIDC.
  The claim never downgrades a stronger existing role. Local password sign-ins
  never claim pending invitations, because they do not prove ownership of the
  address.
- `GET` lists pending invitations and `DELETE .../invitations/{invitation_id}`
  cancels one. `DELETE /v1/projects/{project_id}/roles/{user_id}` removes a
  direct member. The owner role cannot be removed.
- Every call needs the Manage permission. Grants and removals advance the
  project access epoch and close open realtime sessions, as other grant
  changes do.
- The audit log records `project.invitation.granted`,
  `project.invitation.pending` (email domain only), `project.invitation.revoke`,
  `project.invitation.accepted` and `project.member.remove`. Invitations send
  no email. The inviter tells the invitee to sign in.

## Storage quota (Naskah FSTI)

The Workspace context owns the storage quota (`backend/src/workspace/storage_quota.rs`):

- Usage is the document text, uploaded assets and uploaded PDF artifacts of
  every project an account owns. Writes by collaborators count against the
  project owner. Revision history is not counted.
- The quota follows the campus role (`STORAGE_QUOTA_*`), unless a site
  administrator stored an override in `user_storage_quotas`.
- Asset and PDF uploads, file creation, and REST document writes are refused
  with `403` when they would pass the owner's quota. Document updates count
  only their growth. New projects (create, copy, built-in template, PPTX or
  external Git import) need room left, and a copy needs room for the source
  project's size. Text typed through realtime collaboration is not blocked
  mid-edit.
- `GET /v1/auth/me/storage` returns the caller's usage. Profile shows it.
- `GET /v1/admin/storage/users` and `PUT /v1/admin/storage/users/{user_id}`
  (site administrators only) list account metadata with usage and set
  `{kind: "role_default" | "limited" | "unlimited"}`. The list never includes
  project names or document content. Changes are audited as
  `admin.storage_quota.update`.
- Each entry carries `last_login_at`: `users.last_login_at`, set whenever a
  sign-in session is issued (`session_persistence::insert_session`). Sessions
  are deleted on sign-out, so the time lives on the account; migration
  `202612220001_last_login.sql` seeds it from the newest remaining session.
  The admin list can be sorted by name, last sign-in, storage, projects or
  account age.

## Deleting projects and accounts, and exporting data (Naskah FSTI)

- `DELETE /v1/projects/{project_id}` (owner only) deletes a project for
  everyone (`backend/src/workspace/project_deletion.rs`). Rows go through
  `ON DELETE CASCADE`. External objects under `projects/{project_id}/` are
  queued on `object_deletion_queue` for the cleanup worker, and the local Git
  repository and the thumbnail file are removed. Open editors reload. The
  project list asks the owner to type the project name first.
- `DELETE /v1/auth/me` with `{confirm_email}` deletes every project the caller
  owns, then the account. Sessions, tokens, memberships and grants cascade.
  Traces in other people's projects stay and lose the account reference
  (`ON DELETE SET NULL`, migration `202612130004`). Git commit metadata in
  those projects keeps the author name. External Git links the account made
  are removed with its OAuth grant. The last site administrator cannot delete
  their account. Audit events keep the deleted account's id as a plain value.
- `GET /v1/auth/me/export` streams a ZIP with `account.json`, `projects.json`
  (every project the caller can open, with their role), one ZIP per owned
  project under `projects/`, `activity.json` (the caller's audit events) and
  a README. It is built in an anonymous temporary file under `DATA_DIR`, so it
  never has to fit in memory. Profile → "Data dan akun Anda" offers both
  actions.
- Audited as `project.delete`, `account.delete` and `account.data_export`.

## Audit log (Naskah FSTI)

`audit_events` stores who did what, never document content. Payloads hold
IDs, paths, project names, roles and email domains. Besides the upstream
project, document, file and Git events, Naskah FSTI records:

- Sign-in: `auth.local.login`, `auth.local.login_failed` (email domain only),
  `auth.oidc.callback`, `auth.oidc.domain_rejected`, `auth.logout`,
  `organization.membership.sync`.
- Sharing: `project.share_link.create|enable|revoke|join`,
  `project.invitation.*`, `project.member.remove`, `project.role.upsert`.
- Export: `project.export.zip`, `project.export.pdf_artifact`, and
  `project.export.pdf`. Typst PDFs are compiled in the browser, so the web
  client reports a saved PDF through `POST /v1/projects/{project_id}/export-events`
  (Read permission; recorded with `reported_by: "client"`).
- Data: `project.delete`, `account.delete`, `account.data_export`.
- Administration: `admin.storage_quota.update`,
  `admin.org_group_role.self_mapping_refused` and the upstream `admin.*`
  events.

`scripts/idor-check.mjs` checks every `/v1/projects/{project_id}` operation in
`protocol/openapi.json`, and both realtime websockets, against an outsider, an
anonymous caller and a read-only member. It runs as part of
`scripts/ci/integration.sh`.

## Related

- [External repositories](./external-repositories.md)
- [External Git configuration](../configuration/external-git.md)
- [Deployment](../operations/deployment.md)
- [API guide](../reference/api.md)
