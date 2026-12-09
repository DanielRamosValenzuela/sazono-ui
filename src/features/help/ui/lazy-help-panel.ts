import { lazy } from "react";

const loadHelpPanel = () => import("./help-panel");

export const HelpPanel = lazy(() =>
  loadHelpPanel().then((module) => ({ default: module.HelpPanel })),
);

export function preloadHelpPanel() {
  void loadHelpPanel().catch(() => undefined);
}
