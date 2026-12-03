import { useQuery } from "@tanstack/react-query";
import { adminApi } from "@/shared/api/admin-api";

export function useBusinessDayStart(token: string | null, branchId: string | null) {
  const query = useQuery({
    queryKey: ["reports", "business-day-start", branchId],
    enabled: Boolean(token) && Boolean(branchId),
    retry: false,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const branches = await adminApi.listBranches(token!);
      return (
        branches.find((entry) => entry.branchId === branchId)?.settings
          ?.businessDayStartHour ?? 0
      );
    },
  });

  return {
    hour: query.data ?? 0,
    ready: !query.isPending,
  };
}
