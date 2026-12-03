// Applies SQL migration files in order via a generic query interface.
// Works with both PGlite (in-process, tests) and pg (server, dev+prod).

import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

interface Sql {
  // Both methods must use the same database session for transaction scope.
  exec(sql: string): Promise<void>;
  query(sql: string, params?: unknown[]): Promise<{ rows: unknown[] }>;
}

const MIGRATIONS_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "prisma", "migrations");

export async function applyMigrations(sql: Sql, info = (msg: string) => {}) {
  let files: string[];
  try {
    files = await readdir(MIGRATIONS_DIR);
  } catch {
    info("no migrations directory — skipping");
    return;
  }

  const sorted = files.filter((f) => f.endsWith(".sql")).sort();
  const appliedFiles: string[] = [];
  await sql.exec("BEGIN");
  try {
    // Lock before creating or reading the ledger so a retry sees committed work.
    await sql.exec("SELECT pg_advisory_xact_lock(1128353104, 1)");
    await sql.exec(`
      CREATE TABLE IF NOT EXISTS _migrations (
        name TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ DEFAULT now()
      )
    `);
    const { rows } = await sql.query("SELECT name FROM _migrations ORDER BY name");
    const applied = new Set(rows.map((row) => (row as { name: string }).name));

    for (const file of sorted) {
      if (applied.has(file)) {
        info(`migration ${file} already applied — skipping`);
        continue;
      }
      await sql.exec(await readFile(join(MIGRATIONS_DIR, file), "utf-8"));
      await sql.query("INSERT INTO _migrations (name) VALUES ($1)", [file]);
      appliedFiles.push(file);
    }
    await sql.exec("COMMIT");
  } catch (error) {
    await sql.exec("ROLLBACK");
    throw error;
  }

  for (const file of appliedFiles) {
    info(`applied migration ${file}`);
  }
}
