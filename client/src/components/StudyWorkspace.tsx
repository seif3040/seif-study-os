import type { ReactNode } from "react";

export default function StudyWorkspace({ children }: { children: ReactNode; notes?: ReactNode }) {
  return <div className="min-w-0">{children}</div>;
}
