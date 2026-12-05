import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

const loadModifierGroupsEditor = () => import("./modifier-groups-editor");
const loadMenuView = () => import("@/widgets/qr-experience/ui/menu-view");

export const ModifierGroupsEditor = dynamic(
  () =>
    loadModifierGroupsEditor().then((module) => module.ModifierGroupsEditor),
  { ssr: false, loading: () => <Skeleton className="h-40 w-full" /> }
);

export const MenuView = dynamic(
  () => loadMenuView().then((module) => module.MenuView),
  { ssr: false, loading: () => <Skeleton className="h-96 w-full" /> }
);

export function preloadMenuStudioDialogs() {
  for (const load of [loadModifierGroupsEditor, loadMenuView]) {
    void load().catch(() => undefined);
  }
}
