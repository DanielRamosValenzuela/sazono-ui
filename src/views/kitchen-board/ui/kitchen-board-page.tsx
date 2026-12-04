import { useTranslations } from "next-intl";
import { KitchenBoard } from "@/widgets/kitchen-board";

export function KitchenBoardPage() {
  const t = useTranslations("KitchenBoard");

  return (
    <div className="space-y-4">
      <header>
        <h1 className="font-heading text-xl font-bold tracking-tight sm:text-2xl">
          {t("pageTitle")}
        </h1>
        <p className="sr-only">{t("pageDescription")}</p>
      </header>

      <KitchenBoard />
    </div>
  );
}
