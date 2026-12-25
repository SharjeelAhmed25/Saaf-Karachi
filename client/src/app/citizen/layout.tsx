import type { ReactNode } from "react";
import { CitizenShell } from "@/components/citizen-shell";

export default function CitizenLayout({ children }: { children: ReactNode }) {
  return <CitizenShell>{children}</CitizenShell>;
}
