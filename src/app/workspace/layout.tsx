import type { ReactNode } from "react";
import { DemoServiceRegisterProvider } from "./demo-service-register-context";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return <DemoServiceRegisterProvider>{children}</DemoServiceRegisterProvider>;
}
