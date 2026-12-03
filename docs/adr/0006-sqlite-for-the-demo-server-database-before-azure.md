---
status: accepted
---

# SQLite and local files for the demo; a server database and blob storage before any Azure deploy

The production version is planned for Azure, but the demo stores content in a local SQLite file (through Drizzle) and uploaded media in a local folder. That needs no installation and no cloud account, and the demo runs on one machine. All database access lives in one content-store module and all file access in one media-storage module, so each swap is contained.

## Consequences

- The demo cannot be deployed to serverless hosts as-is.
- SQLite must not be placed on Azure App Service's persistent storage. That storage is a network share, which SQLite does not handle reliably. The database swap therefore comes before the first Azure deploy, not after it.
- Drizzle table definitions are specific to a database dialect, so the two or three tables get redefined for the new database. Queries stay inside the content store.
- In the demo (build step 5): seed media is checked in under `seed/media/`, and uploads are written to `data/media/` (or the folder in `MEDIA_DIRECTORY`), git-ignored like the database. The media table is the index: `/media/<id>` looks the id up there and only then reads the file. The media-storage module is `src/media/storage.ts`.
- Expected production mapping: App Service or Container Apps for the app, Azure Blob Storage for media, Microsoft Entra ID for sign-in.
- **Open:** Postgres or Azure SQL for production. Kevin has not said which is standard for his organisation. It affects the database library: verify Drizzle's SQL Server support before committing to it for Azure SQL.
