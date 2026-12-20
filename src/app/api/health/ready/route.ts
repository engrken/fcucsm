import { getDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "no-store",
};

export async function GET() {
  try {
    // The query throws on connection failure; its driver return type is not
    // guaranteed to be an array for every Neon transport configuration.
    await getDatabase()`SELECT 1 AS ready`;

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
