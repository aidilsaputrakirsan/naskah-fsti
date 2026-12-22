## Share a project

Project owners manage access from **Settings → Access**. Use named members for ongoing collaboration. Share links are convenient for a specific review or editing session and can be revoked by the owner.

Read access cannot change project content. Write access can edit project files. Management access controls sharing, templates, and repository integration.

## Work through interruptions

The editor reconnects automatically after a short network interruption. Keep the tab open until the connection indicator returns online. If the service remains unavailable, do not assume unsent edits have reached the server.

## Keep a durable copy

The collaboration service and Git are separate. When the deployment provides Git integration, connect a repository you control and synchronize deliberately. You can also download a project archive at any time.

Check the repository status and last synchronization time before treating Git as current.

## Version history and restore

Open the **History** panel to see project snapshots. Select a snapshot and choose **Changes** to compare it with the current version. Red lines exist only in the snapshot; green lines were added after it. The list above the comparison shows every file changed, deleted, or created since that snapshot. Choose **Snapshot content** to read files exactly as they were.

Members with write access can use **Restore this file** or **Restore all**. Before overwriting anything, Naskah saves a snapshot of the current version named "Before restoring …", so a restore can be undone from the history. Files created after the snapshot are not deleted.

To keep a copy of an older version, select its snapshot and choose **Download this version (ZIP)**. The ZIP holds every file and image of the project exactly as it was when the snapshot was taken, named after the project and the snapshot date and time. Every member who can read the project can download it.

## Line comments

Click the margin next to a line number (a **+** appears) to comment on that line, or open the **Comments** panel and choose **Comment on the cursor line**. Lines with open comments carry an orange marker; click it to open the thread.

Every member signed in with an account, read-only reviewers included, can write and reply to comments. The thread author and members with write access can **Resolve** or **Reopen** a thread. Only the author can edit a comment; the author or a project manager can delete it.

Comments follow their line when text is added or removed above it. When the line itself changes, the thread is labelled "Line changed" and is kept. Comments from other members appear within a few seconds.

## Suggesting mode (track changes)

Click **Suggesting** in the editor header, or tick **Track my changes** in the **Suggestions** panel. While it is on, text you type is underlined in green and text you delete stays visible in red strikethrough, with your name. The choice applies to your account in that project and can be turned off at any time.

The **Suggestions** panel lists every suggestion in the open file; click one to jump to its line. Members with write access can **Accept** (keep the change) or **Reject** (restore the text) each suggestion, or **Accept all** / **Reject all**. Members with read access can see suggestions but not decide on them.

Suggestions are stored with the file and appear for other members right away. The preview and PDF use the current text: added text is printed and deleted text is not. Replacing the file from outside the editor, for example uploading it again, restoring from history or a Zotero sync, clears that file's suggestions, so finish the review first.
