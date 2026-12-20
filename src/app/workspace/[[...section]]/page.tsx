import DemoWorkspace from "../workspace-demo";

export const metadata = {
  title: "System Demonstration | FCUCSM",
  description: "Explore the FCUCSM modules using illustrative sample data.",
};

export default async function WorkspacePage({
  params,
}: {
  params: Promise<{ section?: string[] }>;
}) {
  const resolved = await params;
  const section = resolved.section?.[0] ?? "overview";

  return <DemoWorkspace section={section} />;
}
