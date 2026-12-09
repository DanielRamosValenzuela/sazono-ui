import { useCallback, useSyncExternalStore } from "react";
import { isViewAsTab } from "./view-as";

const STORAGE_KEY = "sazono-active-branch";
const CHANGE_EVENT = "sazono-active-branch-change";

function branchStorage() {
  return isViewAsTab() ? window.sessionStorage : window.localStorage;
}

function readStoredBranchId() {
  try {
    return branchStorage().getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useRememberedBranch(
  candidateIds: string[]
): [string, (branchId: string) => void] {
  const stored = useSyncExternalStore(subscribe, readStoredBranchId, () => null);

  const setBranchId = useCallback((branchId: string) => {
    try {
      branchStorage().setItem(STORAGE_KEY, branchId);
    } catch {
      return;
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  const branchId =
    stored && candidateIds.includes(stored) ? stored : (candidateIds[0] ?? "");

  return [branchId, setBranchId];
}
