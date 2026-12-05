import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { AdminShell } from "@/widgets/admin-shell";

type AdminLayoutProps = {
  children: ReactNode;
  params: Promise<{
    locale: string;
  }>;
};

export default async function AdminLayout({
  children,
  params,
}: AdminLayoutProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="layout/admin">
      <AdminShell area="platform">{children}</AdminShell>
    </RouteMessages>
  );
}
