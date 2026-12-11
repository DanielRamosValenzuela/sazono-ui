import type { ReactNode } from "react";

export default function StaffTemplate({ children }: { children: ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
