import { defineConfig } from "drizzle-kit";

// Generates SQL migrations from src/content/tables.ts into drizzle/. The
// content store applies them when it opens the database.
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/content/tables.ts",
  out: "./drizzle",
});
