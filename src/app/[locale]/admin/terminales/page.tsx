import { setRequestLocale } from "next-intl/server";
import { RoleGate } from "@/widgets/admin-shell/ui/role-gate";
import { CardTerminalsPanel } from "@/widgets/admin-card-terminals/ui/card-terminals-panel";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navTerminals", { namespace: "AdminShell" });

export default async function AdminCardTerminalsPage({
  params,
}: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RoleGate allow="restaurantAdmin">
      <CardTerminalsPanel />
    </RoleGate>
  );
}
