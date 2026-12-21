"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import {
  createCsmDemoService,
  CSM_DEMO_SERVICE_REGISTER,
  type CsmDemoServiceDraft,
  type CsmDemoServiceRecord,
} from "@/lib/csm-service-register";

interface DemoServiceRegisterContextValue {
  services: CsmDemoServiceRecord[];
  addService: (draft: CsmDemoServiceDraft) => void;
}

const DemoServiceRegisterContext = createContext<DemoServiceRegisterContextValue | null>(null);

export function DemoServiceRegisterProvider({ children }: { children: ReactNode }) {
  const [services, setServices] = useState<CsmDemoServiceRecord[]>(() =>
    CSM_DEMO_SERVICE_REGISTER.map((service) => ({
      ...service,
      questionnaireBinding: service.questionnaireBinding
        ? {
            ...service.questionnaireBinding,
            channels: [...service.questionnaireBinding.channels],
            questionnaireVersionIds: { ...service.questionnaireBinding.questionnaireVersionIds },
          }
        : null,
    })),
  );

  const addService = useCallback((draft: CsmDemoServiceDraft) => {
    setServices((current) => {
      const id = Math.max(0, ...current.map((service) => service.id)) + 1;
      const service = createCsmDemoService(draft, id, current);
      return service ? [...current, service] : current;
    });
  }, []);

  const value = useMemo(() => ({ services, addService }), [services, addService]);

  return <DemoServiceRegisterContext.Provider value={value}>{children}</DemoServiceRegisterContext.Provider>;
}

export function useDemoServiceRegister(): DemoServiceRegisterContextValue {
  const context = useContext(DemoServiceRegisterContext);
  if (!context) throw new Error("useDemoServiceRegister must be used inside DemoServiceRegisterProvider.");
  return context;
}
