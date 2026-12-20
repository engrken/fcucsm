import { getConfiguredOrganizationScope } from "@/server/tenant/organization-context";
import { listPublicServices } from "@/server/repositories/service-catalogue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "no-store",
};

export async function GET() {
  try {
    const organization = await getConfiguredOrganizationScope();
    const services = await listPublicServices(organization);

    return Response.json(
      { status: "ok", services, count: services.length },
      { status: 200, headers },
    );
  } catch {
    // Do not disclose provider errors, query text, or connection details.
    return Response.json(
      { status: "unavailable", message: "The service catalogue is temporarily unavailable." },
      { status: 503, headers },
    );
  }
}
