"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  Copy,
  QrCode,
  Share2,
  SplitSquareHorizontal,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  buildParticipantUrl,
  ParticipantQr,
} from "@/features/split-share/ui/participant-qr";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { ApiError } from "@/shared/api/http-client";
import { qrSplitApi } from "@/shared/api/qr-split-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { getApiErrorCode } from "@/shared/lib/api-error-code";
import { formatMoney } from "@/shared/lib/format";
import { statusTone } from "@/shared/lib/status-tone";
import { useIdempotencyAttempt } from "@/shared/lib/use-idempotency-attempt";
import type { BillSplitParticipantStatus } from "@/shared/types/billing";
import type {
  CreateDinerBillSplitRequest,
  DinerBillSplit,
  QrBillItems,
} from "@/shared/types/qr-split";
import { BottomSheet } from "@/shared/ui/bottom-sheet";
import { useConfirm } from "@/shared/ui/confirm-dialog";
import { EmptyState } from "@/shared/ui/empty-state";
import { NumberStepper } from "@/shared/ui/form-controls";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { TabBar } from "@/shared/ui/tab-bar";

const MIN_PEOPLE = 2;
const MAX_PEOPLE = 10;
const MIN_SHARE = 500;
const SPLIT_REFETCH_MS = 10_000;

const PAYABLE_STATUSES: BillSplitParticipantStatus[] = [
  "PENDING",
  "PARTIALLY_PAID",
  "FAILED",
];

export type BillSplitSheetView = "create-equal" | "create-items" | "active";

type BillSplitSheetProps = {
  qrToken: string;
  initialView: BillSplitSheetView;
  remainingAmount: number;
  onClose: () => void;
};

type SheetMode = "equal" | "items";

export function BillSplitSheet({
  qrToken,
  initialView,
  remainingAmount,
  onClose,
}: BillSplitSheetProps) {
  const t = useTranslations("QrPage");
  const [creating, setCreating] = useState(initialView !== "active");
  const [mode, setMode] = useState<SheetMode>(
    initialView === "create-items" ? "items" : "equal"
  );
  const [hadActive, setHadActive] = useState(false);

  const splitQuery = useQuery({
    queryKey: ["qr-split", qrToken],
    queryFn: () => qrSplitApi.getCurrentBillSplit(qrToken),
    staleTime: 0,
    refetchInterval: SPLIT_REFETCH_MS,
    refetchOnWindowFocus: true,
  });

  const activeSplit = splitQuery.data ?? null;

  if (activeSplit && !hadActive) {
    setHadActive(true);
  }

  const stale = !creating && splitQuery.isSuccess && !activeSplit && hadActive;
  const showActive = !creating && Boolean(activeSplit);
  const showNoActive = !creating && splitQuery.isSuccess && !activeSplit && !hadActive;

  const goCreate = (next?: SheetMode) => {
    if (next) {
      setMode(next);
    }
    setCreating(true);
  };

  return (
    <BottomSheet onClose={onClose} labelledBy="qr-split-title">
      <div className="flex items-start gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <SplitSquareHorizontal className="size-5" />
        </div>
        <div className="min-w-0 pr-8">
          <h2
            id="qr-split-title"
            className="font-heading text-2xl font-bold text-foreground"
          >
            {showActive ? t("split_active_title") : t("split_sheet_title")}
          </h2>
          {!showActive ? (
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {t("split_sheet_description")}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-5">
        {creating || showNoActive ? (
          <CreateView
            qrToken={qrToken}
            mode={mode}
            onModeChange={setMode}
            remainingAmount={remainingAmount}
            onActive={() => setCreating(false)}
          />
        ) : stale ? (
          <div className="space-y-3">
            <InlineAlert tone="warning" className="space-y-1 rounded-xl">
              <p className="font-semibold">{t("split_stale_title")}</p>
              <p>{t("split_stale_description")}</p>
            </InlineAlert>
            <Button
              type="button"
              size="lg"
              className="w-full"
              onClick={() => goCreate()}
            >
              {t("split_stale_action")}
            </Button>
          </div>
        ) : showActive && activeSplit ? (
          <ActiveView
            qrToken={qrToken}
            split={activeSplit}
            onCancelled={onClose}
          />
        ) : splitQuery.isError ? (
          <InlineAlert className="space-y-2">
            <p>{t("split_loadError")}</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={splitQuery.isFetching}
              onClick={() => void splitQuery.refetch()}
            >
              {t("error_retry")}
            </Button>
          </InlineAlert>
        ) : (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full rounded-2xl" />
            <Skeleton className="h-16 w-full rounded-2xl" />
          </div>
        )}
      </div>
    </BottomSheet>
  );
}

function useInvalidateQrBill(qrToken: string) {
  const queryClient = useQueryClient();

  return () => {
    void queryClient.invalidateQueries({ queryKey: ["qr-bill", qrToken] });
    void queryClient.invalidateQueries({ queryKey: ["qr-split", qrToken] });
    void queryClient.invalidateQueries({ queryKey: ["qr-orders", qrToken] });
  };
}

function equalShareRange(total: number, people: number) {
  const base = Math.floor(total / people);
  const hasExtra = total - base * people > 0;

  return { min: base, max: hasExtra ? base + 1 : base };
}

type CreateViewProps = {
  qrToken: string;
  mode: SheetMode;
  onModeChange: (mode: SheetMode) => void;
  remainingAmount: number;
  onActive: () => void;
};

function CreateView({
  qrToken,
  mode,
  onModeChange,
  remainingAmount,
  onActive,
}: CreateViewProps) {
  const t = useTranslations("QrPage");
  const router = useRouter();
  const queryClient = useQueryClient();
  const invalidate = useInvalidateQrBill(qrToken);
  const getKey = useIdempotencyAttempt();
  const { confirm, dialog: confirmDialog } = useConfirm();
  const [people, setPeople] = useState(MIN_PEOPLE);
  const [selection, setSelection] = useState<Record<string, number>>({});

  const itemsQuery = useQuery({
    queryKey: ["qr-bill-items", qrToken],
    queryFn: () => qrSplitApi.getBillItems(qrToken),
    enabled: mode === "items",
    staleTime: 0,
    retry: 1,
  });

  const createMutation = useMutation({
    mutationFn: ({
      payload,
    }: {
      payload: CreateDinerBillSplitRequest;
    }) => qrSplitApi.createBillSplit(qrToken, payload, getKey(payload)),
    onSuccess: (split, { payload }) => {
      getKey.reset();
      queryClient.setQueryData(["qr-split", qrToken], split);
      invalidate();

      if (payload.mode === "ITEMS") {
        const token = split.participants.find(
          (participant) => participant.participantToken
        )?.participantToken;

        if (token) {
          router.push(`/split?token=${encodeURIComponent(token)}`);
          return;
        }
      }

      onActive();
    },
  });

  const submit = async (payload: CreateDinerBillSplitRequest) => {
    try {
      await createMutation.mutateAsync({ payload });
    } catch (error) {
      const code = getApiErrorCode(error);
      const canReplace =
        error instanceof ApiError &&
        typeof error.details === "object" &&
        error.details !== null &&
        (error.details as { canReplace?: unknown }).canReplace === true;

      if (code === "SPLIT_ALREADY_ACTIVE" && canReplace) {
        const accepted = await confirm({
          title: t("split_replace_confirmTitle"),
          description: t("split_replace_confirmDescription"),
          confirmLabel: t("split_replace_confirm"),
          tone: "destructive",
        });

        if (accepted !== false) {
          void submit({ ...payload, replaceActive: true });
        }
        return;
      }

      if (code === "SPLIT_ALREADY_ACTIVE") {
        toast.error(apiErrorMessage(error, t("split_createError")));
        invalidate();
        onActive();
        return;
      }

      if (
        code === "SPLIT_ITEM_UNAVAILABLE" ||
        code === "SPLIT_SELECTION_EXCEEDS_BALANCE"
      ) {
        setSelection({});
        void itemsQuery.refetch();
      }

      toast.error(apiErrorMessage(error, t("split_createError")));
    }
  };

  return (
    <div className="space-y-5">
      <TabBar
        variant="segmented"
        label={t("split_mode_label")}
        idPrefix="qr-split-mode"
        panelId="qr-split-panel"
        value={mode}
        onChange={onModeChange}
        tabs={[
          { id: "equal", label: t("split_mode_equal") },
          { id: "items", label: t("split_mode_items") },
        ]}
      />

      <div
        id="qr-split-panel"
        role="tabpanel"
        aria-labelledby={`qr-split-mode-tab-${mode}`}
      >
        {mode === "equal" ? (
          <EqualPanel
            remainingAmount={remainingAmount}
            people={people}
            onPeopleChange={setPeople}
            pending={createMutation.isPending}
            onSubmit={() => void submit({ mode: "EQUAL", people })}
          />
        ) : (
          <ItemsPanel
            query={itemsQuery}
            selection={selection}
            onSelectionChange={setSelection}
            pending={createMutation.isPending}
            onSubmit={(items) => void submit({ mode: "ITEMS", items })}
          />
        )}
      </div>
      {confirmDialog}
    </div>
  );
}

function EqualPanel({
  remainingAmount,
  people,
  onPeopleChange,
  pending,
  onSubmit,
}: {
  remainingAmount: number;
  people: number;
  onPeopleChange: (people: number) => void;
  pending: boolean;
  onSubmit: () => void;
}) {
  const t = useTranslations("QrPage");
  const { min, max } = equalShareRange(remainingAmount, people);
  const tooSmall = min < MIN_SHARE;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p id="qr-split-people-label" className="text-sm font-medium text-foreground">
          {t("split_equal_peopleLabel")}
        </p>
        <NumberStepper
          value={people}
          min={MIN_PEOPLE}
          max={MAX_PEOPLE}
          labelledBy="qr-split-people-label"
          decrementLabel={t("split_equal_decrease")}
          incrementLabel={t("split_equal_increase")}
          onChange={onPeopleChange}
        />
      </div>

      <div className="rounded-2xl border border-border/70 bg-background/60 px-4 py-3">
        <p className="text-sm text-muted-foreground">
          {t("split_equal_balance", {
            amount: formatMoney(remainingAmount, "CLP"),
          })}
        </p>
        <p
          role="status"
          className="mt-1 font-heading text-lg font-bold text-foreground"
        >
          {min === max
            ? t("split_equal_perPerson", { amount: formatMoney(min, "CLP") })
            : t("split_equal_perPersonRange", {
                min: formatMoney(min, "CLP"),
                max: formatMoney(max, "CLP"),
              })}
        </p>
      </div>

      {tooSmall ? (
        <InlineAlert tone="warning" className="rounded-xl px-3.5 py-3">
          {t("split_minShareHint", { amount: formatMoney(MIN_SHARE, "CLP") })}
        </InlineAlert>
      ) : null}

      <Button
        type="button"
        size="lg"
        className="w-full"
        disabled={tooSmall || pending}
        onClick={onSubmit}
      >
        {pending ? <Spinner /> : null}
        {pending ? t("split_creating") : t("split_equal_submit")}
      </Button>
    </div>
  );
}

function ItemsPanel({
  query,
  selection,
  onSelectionChange,
  pending,
  onSubmit,
}: {
  query: {
    data: QrBillItems | undefined;
    isPending: boolean;
    isError: boolean;
    isFetching: boolean;
    refetch: () => unknown;
  };
  selection: Record<string, number>;
  onSelectionChange: (selection: Record<string, number>) => void;
  pending: boolean;
  onSubmit: (items: { billItemId: string; quantity: number }[]) => void;
}) {
  const t = useTranslations("QrPage");
  const data = query.data;

  const summary = useMemo(() => {
    if (!data) {
      return null;
    }

    const balance = Number(data.billRemainingAmount);
    let total = 0;
    const chosen: { billItemId: string; quantity: number }[] = [];

    for (const item of data.items) {
      const quantity = Math.min(
        selection[item.billItemId] ?? 0,
        item.availableQuantity
      );

      if (quantity > 0) {
        total += Number(item.amountByQuantity[quantity - 1] ?? 0);
        chosen.push({ billItemId: item.billItemId, quantity });
      }
    }

    return { balance, total, chosen, rest: balance - total };
  }, [data, selection]);

  if (query.isPending) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-14 w-full rounded-2xl" />
        <Skeleton className="h-14 w-full rounded-2xl" />
        <Skeleton className="h-14 w-full rounded-2xl" />
      </div>
    );
  }

  if (query.isError || !data || !summary) {
    return (
      <InlineAlert className="space-y-2">
        <p>{t("split_loadError")}</p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          {t("error_retry")}
        </Button>
      </InlineAlert>
    );
  }

  if (data.items.length === 0) {
    return <EmptyState title={t("split_items_empty")} />;
  }

  const { total, chosen, rest, balance } = summary;
  const over = total > balance;
  const restTooSmall = !over && rest > 0 && rest < MIN_SHARE;
  const shareTooSmall = total > 0 && total < MIN_SHARE;
  const blocked =
    chosen.length === 0 || over || restTooSmall || shareTooSmall || pending;

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-medium text-foreground">{t("split_items_title")}</p>
        <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
          {t("split_items_hint")}
        </p>
      </div>

      <ul className="space-y-2">
        {data.items.map((item) => {
          const quantity = Math.min(
            selection[item.billItemId] ?? 0,
            item.availableQuantity
          );
          const labelId = `qr-split-item-${item.billItemId}`;

          return (
            <li
              key={item.billItemId}
              className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-background/60 px-3 py-2.5"
            >
              <div className="min-w-0">
                <p
                  id={labelId}
                  className="break-words text-sm font-medium text-foreground"
                >
                  {item.description}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("split_items_available", { count: item.availableQuantity })}
                  {" · "}
                  <span className="tabular-nums">
                    {formatMoney(
                      Number(item.amountByQuantity[Math.max(quantity, 1) - 1] ?? 0),
                      "CLP"
                    )}
                  </span>
                </p>
              </div>
              <NumberStepper
                value={quantity}
                min={0}
                max={item.availableQuantity}
                labelledBy={labelId}
                decrementLabel={t("split_items_decrease", { name: item.description })}
                incrementLabel={t("split_items_increase", { name: item.description })}
                onChange={(next) =>
                  onSelectionChange({ ...selection, [item.billItemId]: next })
                }
              />
            </li>
          );
        })}
      </ul>

      <div className="rounded-2xl border border-border/70 bg-background/60 px-4 py-3 text-sm">
        <p role="status" className="font-heading text-lg font-bold text-foreground">
          {chosen.length === 0
            ? t("split_items_none")
            : t("split_items_selected", { amount: formatMoney(total, "CLP") })}
        </p>
        {chosen.length > 0 && !over && rest > 0 ? (
          <p className="mt-0.5 text-muted-foreground">
            {t("split_items_rest", { amount: formatMoney(rest, "CLP") })}
          </p>
        ) : null}
      </div>

      {over ? (
        <InlineAlert className="rounded-xl px-3.5 py-3">
          {t("split_items_overBalance")}
        </InlineAlert>
      ) : null}
      {shareTooSmall ? (
        <InlineAlert tone="warning" className="rounded-xl px-3.5 py-3">
          {t("split_minShareHint", { amount: formatMoney(MIN_SHARE, "CLP") })}
        </InlineAlert>
      ) : null}
      {restTooSmall ? (
        <InlineAlert tone="warning" className="rounded-xl px-3.5 py-3">
          {t("split_items_restTooSmall", { amount: formatMoney(MIN_SHARE, "CLP") })}
        </InlineAlert>
      ) : null}

      <Button
        type="button"
        size="lg"
        className="w-full"
        disabled={blocked}
        onClick={() => onSubmit(chosen)}
      >
        {pending ? <Spinner /> : null}
        {pending ? t("split_creating") : t("split_items_submit")}
      </Button>
    </div>
  );
}

function ActiveView({
  qrToken,
  split,
  onCancelled,
}: {
  qrToken: string;
  split: DinerBillSplit;
  onCancelled: () => void;
}) {
  const t = useTranslations("QrPage");
  const tStatus = useTranslations("Shared.billSplitParticipantStatus");
  const locale = useLocale();
  const invalidate = useInvalidateQrBill(qrToken);
  const { confirm, dialog: confirmDialog } = useConfirm();
  const [qrParticipantId, setQrParticipantId] = useState<string | null>(null);

  const canShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";
  const paidCount = split.participants.filter((p) => p.status === "PAID").length;
  const staffOwned = split.createdBySource === "STAFF";

  const cancelMutation = useMutation({
    mutationFn: () => qrSplitApi.cancelBillSplit(qrToken),
    onSettled: (_data, error) => {
      if (error && getApiErrorCode(error) !== "NO_ACTIVE_SPLIT") {
        toast.error(apiErrorMessage(error, t("split_createError")));
        return;
      }

      toast.success(t("split_cancel_success"));
      invalidate();
      onCancelled();
    },
  });

  const requestCancel = async () => {
    const accepted = await confirm({
      title: t("split_cancel_confirmTitle"),
      description: t("split_cancel_confirmDescription"),
      confirmLabel: t("split_cancel_confirm"),
      tone: "destructive",
    });

    if (accepted !== false) {
      cancelMutation.mutate();
    }
  };

  const participantName = (
    participant: DinerBillSplit["participants"][number],
    index: number
  ) => {
    if (participant.displayName) {
      return participant.displayName;
    }

    if (split.splitMode === "BY_ITEM" && index === 0) {
      return t("split_participant_items");
    }

    if (split.splitMode === "BY_ITEM" && index === 1) {
      return t("split_participant_rest");
    }

    return t("split_participant_fallback", { index: index + 1 });
  };

  const copyLink = async (token: string) => {
    try {
      await navigator.clipboard.writeText(buildParticipantUrl(locale, token));
      toast.success(t("split_link_copied"));
    } catch {
      toast.error(t("split_link_copyError"));
    }
  };

  const shareLink = async (token: string, name: string) => {
    try {
      await navigator.share({
        title: name,
        url: buildParticipantUrl(locale, token),
      });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        void copyLink(token);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div
        role="status"
        className="rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-medium text-foreground"
      >
        {t("split_active_progress", {
          paid: paidCount,
          total: split.participants.length,
        })}
      </div>
      <p className="text-sm leading-6 text-muted-foreground">
        {t("split_active_hint")}
      </p>
      {staffOwned ? (
        <InlineAlert tone="info" className="rounded-xl px-3.5 py-3">
          {t("split_staffOwned")}
        </InlineAlert>
      ) : null}

      <ul className="space-y-2">
        {split.participants.map((participant, index) => {
          const name = participantName(participant, index);
          const token = participant.participantToken;
          const payable =
            Boolean(token) && PAYABLE_STATUSES.includes(participant.status);
          const qrOpen = qrParticipantId === participant.participantId;

          return (
            <li
              key={participant.participantId}
              className="rounded-2xl border border-border/70 bg-background/60 p-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words text-sm font-medium text-foreground">
                    {name}
                  </p>
                  <p className="text-xs tabular-nums text-muted-foreground">
                    {formatMoney(participant.allocatedAmount, "CLP")}
                  </p>
                </div>
                <Badge variant={statusTone(participant.status)}>
                  {tStatus(participant.status)}
                </Badge>
              </div>

              {participant.items.length > 0 ? (
                <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
                  {participant.items.map((item) => (
                    <li key={item.billItemId} className="break-words">
                      {item.quantity}× {item.description}
                    </li>
                  ))}
                </ul>
              ) : null}

              {payable && token ? (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Link
                    href={`/split?token=${encodeURIComponent(token)}`}
                    prefetch={false}
                    className={cn(
                      buttonVariants({ size: "lg" }),
                      "min-h-11 basis-full"
                    )}
                  >
                    {t("split_participant_pay")}
                  </Link>
                  <Button
                    type="button"
                    size="icon-lg"
                    variant="outline"
                    className="size-11"
                    aria-label={t("split_participant_showQr", { name })}
                    aria-pressed={qrOpen}
                    onClick={() =>
                      setQrParticipantId(qrOpen ? null : participant.participantId)
                    }
                  >
                    <QrCode className="size-4" />
                  </Button>
                  {canShare ? (
                    <Button
                      type="button"
                      size="icon-lg"
                      variant="outline"
                      className="size-11"
                      aria-label={t("split_participant_share", { name })}
                      onClick={() => void shareLink(token, name)}
                    >
                      <Share2 className="size-4" />
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    size="icon-lg"
                    variant="outline"
                    className="size-11"
                    aria-label={t("split_participant_copy", { name })}
                    onClick={() => void copyLink(token)}
                  >
                    <Copy className="size-4" />
                  </Button>
                </div>
              ) : null}

              {qrOpen && token ? (
                <div className="mt-3 flex flex-col items-center gap-1.5">
                  <ParticipantQr
                    url={buildParticipantUrl(locale, token)}
                    alt={t("split_qr_alt", { name })}
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("split_qr_hint")}
                  </p>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      {!staffOwned ? (
        <Button
          type="button"
          size="lg"
          variant="outline"
          className="w-full text-destructive hover:text-destructive"
          disabled={cancelMutation.isPending}
          onClick={() => void requestCancel()}
        >
          {cancelMutation.isPending ? (
            <Spinner />
          ) : (
            <Ban className="size-4" />
          )}
          {t("split_cancel")}
        </Button>
      ) : null}
      {confirmDialog}
    </div>
  );
}
