import "server-only";

import { neon } from "@neondatabase/serverless";

type NeonSql = ReturnType<typeof neon>;

let sqlClient: NeonSql | undefined;

/**
 * Returns the pooled Neon HTTP client.
 *
 * Database access is intentionally server-only. Never import this module from
 * a Client Component or expose DATABASE_URL to browser code.
 */
export function getDatabase() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  if (!sqlClient) {
    sqlClient = neon(connectionString);
  }

  return sqlClient;
}
