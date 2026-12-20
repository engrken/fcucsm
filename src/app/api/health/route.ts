export const runtime = "nodejs";

export function GET() {
  return Response.json(
    {
      status: "ok",
      application: "fcucsm",
      version: "0.1.0",
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
