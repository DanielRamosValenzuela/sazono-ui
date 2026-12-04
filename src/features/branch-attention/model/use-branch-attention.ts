import { useQuery } from "@tanstack/react-query";
import { adminApi } from "@/shared/api/admin-api";
import {
  ATTENTION_KINDS,
  type AttentionItem,
  type AttentionKind,
} from "@/shared/types/analytics";

export type KnownAttentionItem = AttentionItem & { kind: AttentionKind };

function isKnownKind(kind: string): kind is AttentionKind {
  return ATTENTION_KINDS.some((entry) => entry === kind);
}

type UseBranchAttentionOptions = {
  token: string | null;
  branchId: string | null;
  enabled: boolean;
  refetchInterval?: number;
};

export function useBranchAttention({
  token,
  branchId,
  enabled,
  refetchInterval,
}: UseBranchAttentionOptions) {
  const query = useQuery({
    queryKey: ["admin", "branch-attention", branchId],
    enabled: enabled && Boolean(token) && Boolean(branchId),
    retry: false,
    refetchInterval,
    queryFn: () => adminApi.getBranchAttention(token!, branchId!),
  });

  const items = (query.data?.items ?? []).filter(
    (item): item is KnownAttentionItem =>
      item.count > 0 && isKnownKind(item.kind),
  );
  const total = items.reduce((sum, item) => sum + item.count, 0);

  return { query, items, total };
}
