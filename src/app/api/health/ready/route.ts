import { getDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "no-store",
};

export async function GET() {
  try {
    const rows = await getDatabase()`SELECT 1 AS ready`;

    if (rows.length !== 1) {
      throw new Error("Database readiness query returned an unexpected result.");
    }

    return Response.json(
      {
        status: "ready",
        application: "fcucsm",
        checks: { database: "ok" },
      },
      { status: 200, headers },
    );
  } catch {
    // Deliberately omit provider errors, hostnames, and configuration details.
    return Response.json(
      {
        status: "not_ready",
        application: "fcucsm",
        checks: { database: "unavailable" },
      },
      { status: 503, headers },
    );
  }
}
