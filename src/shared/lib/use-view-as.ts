"use client";

import { useSyncExternalStore } from "react";
import { getViewAsMeta, subscribeViewAs } from "./view-as";

export function useViewAsMeta() {
  return useSyncExternalStore(subscribeViewAs, getViewAsMeta, getViewAsMeta);
}
