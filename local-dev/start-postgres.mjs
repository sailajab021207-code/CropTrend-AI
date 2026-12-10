// Local PostgreSQL for CropTrend AI using embedded-postgres binaries.
// Usage: node start-postgres.mjs
import EmbeddedPostgres from "embedded-postgres";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const pg = new EmbeddedPostgres({
  databaseDir: path.join(__dirname, "data"),
  user: "postgres",
  password: "postgres",
  port: 5432,
  persistent: true,
  onLog: (log) => console.log(log),
  onError: (err) => console.error(err),
});

try {
  await pg.initialise();
} catch (err) {
  // Already initialised on a previous run.
  console.log("initdb skipped:", err?.message ?? err);
}

await pg.start();

try {
  await pg.createDatabase("croptrend");
  console.log("Created database 'croptrend'");
} catch (err) {
  console.log("createDatabase:", err?.message ?? err);
}

console.log("PostgreSQL ready at postgres://postgres:postgres@127.0.0.1:5432/croptrend");

// Keep the process alive; stop is handled via SIGTERM.
process.on("SIGTERM", async () => {
  try {
    await pg.stop();
  } finally {
    process.exit(0);
  }
});
