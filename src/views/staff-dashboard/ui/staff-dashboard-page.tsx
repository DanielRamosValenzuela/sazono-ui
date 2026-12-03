import { useTranslations } from "next-intl";
import { StaffHomeGate } from "@/features/admin-session/ui/staff-home-gate";
import { CashStatusCard } from "@/widgets/cash-register";
import { FloorConsole } from "@/widgets/floor-console";

export function StaffDashboardPage() {
  const t = useTranslations("StaffPage");

  return (
    <StaffHomeGate>
      <div className="space-y-6 lg:space-y-8">
        <header className="max-lg:sr-only">
          <h1 className="font-heading text-3xl font-bold tracking-tight">
            {t("title")}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            {t("description")}
          </p>
        </header>

        <CashStatusCard />

        <FloorConsole />
      </div>
    </StaffHomeGate>
  );
}
