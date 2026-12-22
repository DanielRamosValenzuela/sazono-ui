import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { RoleGate } from "@/widgets/admin-shell/ui/role-gate";
import { AdminTipsPanel } from "@/widgets/tips/ui/admin-tips-panel";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navTips", { namespace: "AdminShell" });

export default async function AdminTipsRoutePage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/admin/propinas">
      <RoleGate allow="supervision">
        <AdminTipsPanel />
      </RoleGate>
    </RouteMessages>
  );
}
