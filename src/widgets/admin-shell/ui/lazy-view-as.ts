import { lazy } from "react";

export const ViewAsBanner = lazy(() =>
  import("./view-as-banner").then((module) => ({ default: module.ViewAsBanner }))
);

export const ViewAsEndGate = lazy(() =>
  import("@/features/view-as/ui/view-as-end-gate").then((module) => ({
    default: module.ViewAsEndGate,
  }))
);
