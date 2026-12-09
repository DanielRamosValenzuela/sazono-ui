"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { appConfigApi } from "@/shared/api/app-config-api";
import { isAppUpdateRequired } from "./is-app-update-required";
import { useClientReady } from "@/shared/lib/use-client-ready";
import { isViewAsTab } from "@/shared/lib/view-as";
import { readNativeAppVersion } from "./native-app-version";

export function useAppUpdateGate() {
  const ready = useClientReady();
  const version = useMemo(
    () => (ready && !isViewAsTab() ? readNativeAppVersion() : null),
    [ready],
  );

  const [rechecked, setRechecked] = useState(false);
  const query = useQuery({
    queryKey: ["app-config", "staff-app"],
    queryFn: appConfigApi.getStaffApp,
    enabled: version !== null,
    staleTime: 300_000,
    retry: 1,
  });

  return {
    required: isAppUpdateRequired(version, query.data),
    version,
    config: query.data ?? null,
    recheck: async () => {
      await query.refetch();
      setRechecked(true);
    },
    isRechecking: query.isFetching,
    rechecked,
  };
}
