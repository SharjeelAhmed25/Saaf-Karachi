import type { ReactNode } from "react";
import { WorkerShell } from "@/components/worker-shell";

export default function WorkerLayout({ children }: { children: ReactNode }) {
  return <WorkerShell>{children}</WorkerShell>;
}
