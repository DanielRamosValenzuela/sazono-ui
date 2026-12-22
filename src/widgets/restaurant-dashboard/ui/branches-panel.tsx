"use client";

import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin, Pencil, Sparkles, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { adminApi } from "@/shared/api/admin-api";
import {
  DEFAULT_TIP_PRESETS,
  isValidTipPercent,
  parseTipPresets,
} from "@/shared/lib/tip-config";
import type {
  BranchSummary,
  CreateBranchRequest,
  OpeningWindow,
  StaffUser,
  UpdateBranchRequest,
} from "@/shared/types/admin";
import type { BranchRole } from "@/shared/types/auth";
import {
  CheckboxRow,
  FieldGroup,
  FieldHint,
  FieldLabel,
  SelectInput,
  TextInput,
} from "@/shared/ui/form-controls";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { LazyInfoTip } from "@/shared/ui/lazy-info-tip";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { isRefundLimitLoosened } from "@/shared/lib/refund-limit";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";
import {
  OpeningHoursEditor,
  openingHoursIssue,
  openingHoursKey,
} from "./opening-hours-editor";

const QR_PAYMENT_MODES = ["prepaid_order"] as const;
const DEFAULT_BUSINESS_DAY_START = 4;
const MAX_REFUND_LIMIT = 9_999_999_999;
const REFUND_LIMIT_PATTERN = /^\d{1,10}$/;

type BranchFormValues = {
  name: string;
  address: string;
  qrOrderingEnabled: boolean;
  splitBillEnabled: boolean;
  partialDeliveryEnabled: boolean;
  requireOpenCashSession: boolean;
};

type BranchFormProps = {
  isPending: boolean;
  onSubmit: (values: CreateBranchRequest) => Promise<boolean>;
  variant?: "first" | "additional";
};

function OptionWithTip({
  option,
  className,
  children,
}: {
  option:
    | "qrOrdering"
    | "splitBill"
    | "partialDelivery"
    | "requireOpenCashSession";
  className?: string;
  children: ReactNode;
}) {
  const t = useTranslations("AdminBranch");

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {children}
      <LazyInfoTip label={t("optionTipLabel", { option: t(option) })}>
        {t(`${option}Tip`)}
      </LazyInfoTip>
    </div>
  );
}

function BranchForm({
  isPending,
  onSubmit,
  variant = "first",
}: BranchFormProps) {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("AdminBranch");
  const form = useForm<BranchFormValues>({
    defaultValues: {
      name: "",
      address: "",
      qrOrderingEnabled: true,
      splitBillEnabled: true,
      partialDeliveryEnabled: true,
      requireOpenCashSession: true,
    },
  });

  return (
    <form
      onSubmit={form.handleSubmit(async (values) => {
        const name = values.name.trim();
        if (!name) {
          toast.error(t("nameRequired"));
          return;
        }
        const created = await onSubmit({
          name,
          address: values.address.trim() || undefined,
          settings: {
            qrOrderingEnabled: values.qrOrderingEnabled,
            qrPaymentMode: QR_PAYMENT_MODES[0],
            splitBillEnabled: values.splitBillEnabled,
            partialDeliveryEnabled: values.partialDeliveryEnabled,
            ...(values.requireOpenCashSession
              ? {}
              : { requireOpenCashSession: false }),
          },
        });
        if (created) {
          form.reset();
        }
      })}
      className="rounded-3xl border border-border/70 bg-card p-6 shadow-sm sm:p-8"
    >
      <div className="flex items-center gap-1">
        <h2 className="text-xl font-semibold">
          {variant === "first" ? t("title") : t("additionalTitle")}
        </h2>
        {variant === "additional" ? (
          <LazyInfoTip label={t("quotaTipLabel")}>{t("quotaTip")}</LazyInfoTip>
        ) : null}
      </div>
      <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
        {variant === "first" ? t("description") : t("additionalDescription")}
      </p>

      <div className="mt-6 grid gap-4">
        <div className="grid gap-4 md:grid-cols-2">
          <FieldGroup>
            <FieldLabel htmlFor="branch-name">{t("name")}</FieldLabel>
            <TextInput
              id="branch-name"
              required
              maxLength={120}
              {...form.register("name")}
            />
          </FieldGroup>

          <FieldGroup>
            <FieldLabel htmlFor="branch-address">{t("address")}</FieldLabel>
            <TextInput
              id="branch-address"
              maxLength={250}
              {...form.register("address")}
            />
          </FieldGroup>
        </div>

        <FieldHint>{t("paymentHint")}</FieldHint>

        <div className="grid gap-3 md:grid-cols-2">
          <OptionWithTip
            option="qrOrdering"
          >
            <CheckboxRow className="flex-1">
              <input
                type="checkbox"
                className="cursor-pointer"
                {...form.register("qrOrderingEnabled")}
              />
              <span>{t("qrOrdering")}</span>
            </CheckboxRow>
          </OptionWithTip>

          <OptionWithTip
            option="splitBill"
          >
            <CheckboxRow className="flex-1">
              <input
                type="checkbox"
                className="cursor-pointer"
                {...form.register("splitBillEnabled")}
              />
              <span>{t("splitBill")}</span>
            </CheckboxRow>
          </OptionWithTip>

          <OptionWithTip
            option="partialDelivery"
            className="md:col-span-2"
          >
            <CheckboxRow className="flex-1">
              <input
                type="checkbox"
                className="cursor-pointer"
                {...form.register("partialDeliveryEnabled")}
              />
              <span>{t("partialDelivery")}</span>
            </CheckboxRow>
          </OptionWithTip>

          <OptionWithTip
            option="requireOpenCashSession"
            className="md:col-span-2"
          >
            <CheckboxRow className="flex-1">
              <input
                type="checkbox"
                className="cursor-pointer"
                {...form.register("requireOpenCashSession")}
              />
              <span>{t("requireOpenCashSession")}</span>
            </CheckboxRow>
          </OptionWithTip>
          <FieldHint className="md:col-span-2">
            {t("requireOpenCashSessionHint")}
          </FieldHint>
        </div>
      </div>

      <Button
        type="submit"
        size="lg"
        className="mt-7 w-full sm:w-auto"
        title={viewAsLock.title}
        disabled={isPending || viewAsLock.locked}
      >
        {isPending ? (
          <>
            <Spinner />
            {t("submitting")}
          </>
        ) : (
          variant === "first" ? t("submit") : t("submitAdditional")
        )}
      </Button>
    </form>
  );
}

function useCreateBranchMutation() {
  const t = useTranslations("AdminConsole");
  const queryClient = useQueryClient();
  const session = useAdminSession();

  return useMutation({
    mutationFn: (values: CreateBranchRequest) =>
      adminApi.createBranch(session.accessToken!, values),
    onSuccess: async (response) => {
      await session.refreshUser();
      await queryClient.invalidateQueries({ queryKey: ["admin", "branches"] });
      toast.success(t("branchSuccess", { name: response.name }));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("branchError")));
    },
  });
}

export function FirstBranchWelcome() {
  const t = useTranslations("AdminBranch");
  const createBranchMutation = useCreateBranchMutation();

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4 rounded-3xl border border-primary/20 bg-primary/6 p-6">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <Sparkles className="size-5" />
        </span>
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            {t("welcomeTitle")}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted-foreground">
            {t("welcomeDescription")}
          </p>
        </div>
      </div>

      <BranchForm
        variant="first"
        isPending={createBranchMutation.isPending}
        onSubmit={(values) =>
          createBranchMutation.mutateAsync(values).then(
            () => true,
            () => false
          )
        }
      />
    </div>
  );
}

export function BranchesPanel() {
  const t = useTranslations("AdminBranch");
  const queryClient = useQueryClient();
  const session = useAdminSession();
  const createBranchMutation = useCreateBranchMutation();

  const branchesQuery = useQuery({
    queryKey: ["admin", "branches"],
    enabled: session.isClientReady && Boolean(session.accessToken),
    queryFn: () => adminApi.listBranches(session.accessToken!),
  });

  const staffQuery = useQuery({
    queryKey: ["admin", "staff", session.user?.restaurantId],
    enabled:
      session.isClientReady &&
      Boolean(session.accessToken) &&
      session.isRestaurantAdmin,
    retry: false,
    queryFn: () => adminApi.listStaff(session.accessToken!),
  });

  const updateBranchMutation = useMutation({
    mutationFn: ({
      branchId,
      payload,
    }: {
      branchId: string;
      payload: UpdateBranchRequest;
    }) => adminApi.updateBranch(session.accessToken!, branchId, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "branches"] });
      await session.refreshUser();
      toast.success(t("updateSuccess"));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("updateError")));
    },
  });

  const adminBranchIds = new Set(
    session.adminBranches.map((branch) => branch.branchId)
  );
  const branches = branchesQuery.data ?? [];
  const staffUsers = staffQuery.data ?? [];
  const isListLoading = branchesQuery.isLoading || staffQuery.isLoading;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          {t("pageTitle")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {t("pageDescription")}
        </p>
      </header>

      {branchesQuery.isError ? (
        <InlineAlert className="rounded-2xl px-4 py-3 text-sm">
          {t("listError")}
        </InlineAlert>
      ) : null}

      <section aria-label={t("currentTitle")} className="space-y-4">
        <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
          {t("currentTitle")}
        </h2>

        {isListLoading ? (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Skeleton className="h-64 w-full rounded-3xl" />
            <Skeleton className="h-64 w-full rounded-3xl" />
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {branches.map((branch) => (
              <BranchCard
                key={branch.branchId}
                branch={branch}
                canEdit={adminBranchIds.has(branch.branchId)}
                membersState={
                  staffQuery.isLoading
                    ? "loading"
                    : staffQuery.isError
                      ? "error"
                      : "ready"
                }
                onRetryMembers={() => staffQuery.refetch()}
                members={staffUsers.filter((staffUser) =>
                  staffUser.branchRoles.some(
                    (branchRole) => branchRole.branchId === branch.branchId
                  )
                )}
                isSaving={
                  updateBranchMutation.isPending &&
                  updateBranchMutation.variables?.branchId === branch.branchId
                }
                onSave={(payload) =>
                  updateBranchMutation
                    .mutateAsync({ branchId: branch.branchId, payload })
                    .then(
                      () => true,
                      () => false
                    )
                }
              />
            ))}
          </ul>
        )}
      </section>

      {isListLoading ? null : !session.isRestaurantOwner ? (
        <InlineAlert tone="warning" className="rounded-2xl px-4 py-3 text-sm">
          {t("ownerOnlyNotice")}
        </InlineAlert>
      ) : (
        <BranchForm
          variant="additional"
          isPending={createBranchMutation.isPending}
          onSubmit={(values) =>
            createBranchMutation.mutateAsync(values).then(
              () => true,
              () => false
            )
          }
        />
      )}
    </div>
  );
}

type BranchCardProps = {
  branch: BranchSummary;
  canEdit: boolean;
  members: StaffUser[];
  membersState: "loading" | "error" | "ready";
  onRetryMembers: () => void;
  isSaving: boolean;
  onSave: (payload: UpdateBranchRequest) => Promise<boolean>;
};

function BranchCard({
  branch,
  canEdit,
  members,
  membersState,
  onRetryMembers,
  isSaving,
  onSave,
}: BranchCardProps) {
  const t = useTranslations("AdminBranch");
  const tRoles = useTranslations("Shared.roles");
  const tStaffStatus = useTranslations("Shared.staffStatus");
  const [isEditing, setIsEditing] = useState(false);
  const isActive = branch.status === "ACTIVE";

  return (
    <li
      className={cn(
        "rounded-3xl border border-border/70 bg-card p-5 shadow-sm",
        isEditing && canEdit && "xl:col-span-2"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <MapPin className="size-5" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-lg font-semibold">{branch.name}</h3>
            <p className="truncate text-sm text-muted-foreground">
              {branch.address ?? t("noAddress")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={isActive ? "success" : "neutral"}>
            {isActive ? t("statusActive") : t("statusInactive")}
          </Badge>
          {canEdit ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label={isEditing ? t("closeEdit") : t("editBranch")}
              aria-expanded={isEditing}
              onClick={() => setIsEditing((open) => !open)}
            >
              {isEditing ? (
                <X className="size-4" />
              ) : (
                <Pencil className="size-4" />
              )}
            </Button>
          ) : null}
        </div>
      </div>

      {branch.settings ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge variant="secondary">{t(`paymentModes.${QR_PAYMENT_MODES[0]}`)}</Badge>
          {branch.settings.qrOrderingEnabled ? (
            <Badge variant="outline">{t("qrOrdering")}</Badge>
          ) : null}
          {branch.settings.splitBillEnabled ? (
            <Badge variant="outline">{t("splitBill")}</Badge>
          ) : null}
          {branch.settings.openingHours ? (
            <Badge variant="outline">{t("openingHoursBadge")}</Badge>
          ) : null}
        </div>
      ) : null}

      {isEditing && canEdit ? (
        <BranchEditor branch={branch} isSaving={isSaving} onSave={onSave} />
      ) : null}

      <div className="mt-5 border-t border-border/60 pt-4">
        <p className="text-sm font-semibold">
          {t("membersTitle")}{" "}
          {membersState === "ready" ? (
            <span className="font-normal text-muted-foreground">
              · {t("membersCount", { count: members.length })}
            </span>
          ) : null}
        </p>
        {membersState === "loading" ? (
          <Skeleton className="mt-3 h-11 w-full rounded-xl" />
        ) : membersState === "error" ? (
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span role="alert">{t("membersError")}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={onRetryMembers}
            >
              {t("membersRetry")}
            </Button>
          </div>
        ) : members.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            {t("membersEmpty")}
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {members.map((member) => {
              const rolesHere = member.branchRoles
                .filter((branchRole) => branchRole.branchId === branch.branchId)
                .map((branchRole) => tRoles(branchRole.role as BranchRole));

              return (
                <li
                  key={member.staffUserId}
                  className="flex items-center gap-3 rounded-xl bg-background/60 px-3 py-2"
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground uppercase">
                    {member.firstName.charAt(0)}
                    {member.lastName.charAt(0)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {member.firstName} {member.lastName}
                  </span>
                  {member.status === "DISABLED" ? (
                    <Badge variant="neutral" className="shrink-0">
                      {tStaffStatus("DISABLED")}
                    </Badge>
                  ) : null}
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {rolesHere.join(" · ")}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </li>
  );
}

type EditorSectionProps = {
  title: string;
  children: React.ReactNode;
};

function EditorSection({ title, children }: EditorSectionProps) {
  return (
    <section className="space-y-3 border-t border-border/60 pt-4 first:border-t-0 first:pt-0">
      <h4 className="text-sm font-semibold">{title}</h4>
      {children}
    </section>
  );
}

type BranchEditorProps = {
  branch: BranchSummary;
  isSaving: boolean;
  onSave: (payload: UpdateBranchRequest) => Promise<boolean>;
};

function BranchEditor({ branch, isSaving, onSave }: BranchEditorProps) {
  const t = useTranslations("AdminBranch");
  const tConfirm = useTranslations("ConfirmActions.admin");
  const tGeneral = useTranslations("BranchGeneral");
  const [confirmPayload, setConfirmPayload] =
    useState<UpdateBranchRequest | null>(null);
  const [name, setName] = useState(branch.name);
  const [address, setAddress] = useState(branch.address ?? "");
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE">(branch.status);
  const [businessDayStartHour, setBusinessDayStartHour] = useState(
    branch.settings?.businessDayStartHour ?? DEFAULT_BUSINESS_DAY_START
  );
  const [qrOrderingEnabled, setQrOrderingEnabled] = useState(
    branch.settings?.qrOrderingEnabled ?? true
  );
  const [splitBillEnabled, setSplitBillEnabled] = useState(
    branch.settings?.splitBillEnabled ?? true
  );
  const [partialDeliveryEnabled, setPartialDeliveryEnabled] = useState(
    branch.settings?.partialDeliveryEnabled ?? true
  );
  const [autoDeliverEnabled, setAutoDeliverEnabled] = useState(
    (branch.settings?.autoDeliverAfterMinutes ?? null) !== null
  );
  const [autoDeliverMinutes, setAutoDeliverMinutes] = useState(
    String(branch.settings?.autoDeliverAfterMinutes ?? 5)
  );
  const autoDeliverMinutesValid =
    !autoDeliverEnabled ||
    (/^\d{1,4}$/.test(autoDeliverMinutes) && Number(autoDeliverMinutes) >= 1);
  const [tableAssignmentEnabled, setTableAssignmentEnabled] = useState(
    branch.settings?.tableAssignmentEnabled ?? false
  );
  const [refundLimitEnabled, setRefundLimitEnabled] = useState(
    (branch.settings?.cashierRefundLimit ?? null) !== null
  );
  const [refundLimit, setRefundLimit] = useState(
    branch.settings?.cashierRefundLimit ?? ""
  );
  const [refundTipDefault, setRefundTipDefault] = useState(
    branch.settings?.refundTipDefault ?? false
  );
  const [requireOpenCashSession, setRequireOpenCashSession] = useState(
    branch.settings?.requireOpenCashSession ?? false
  );
  const supportsOpeningHours =
    branch.settings !== null &&
    branch.settings !== undefined &&
    "openingHours" in branch.settings;
  const initialOpeningHours = branch.settings?.openingHours ?? null;
  const [openingHours, setOpeningHours] = useState<OpeningWindow[] | null>(
    initialOpeningHours
  );
  const openingHoursChanged =
    supportsOpeningHours &&
    openingHoursKey(openingHours) !== openingHoursKey(initialOpeningHours);
  const openingHoursValid =
    !supportsOpeningHours || openingHoursIssue(openingHours) === null;
  const supportsTipConfig = branch.settings?.tipPresets !== undefined;
  const [tipDefaultPercent, setTipDefaultPercent] = useState(
    String(branch.settings?.tipDefaultPercent ?? 0)
  );
  const [tipPresetsText, setTipPresetsText] = useState(
    (branch.settings?.tipPresets ?? DEFAULT_TIP_PRESETS).join(", ")
  );
  const tipPresets = parseTipPresets(tipPresetsText);
  const tipDefaultNumber = Number(tipDefaultPercent);
  const tipConfigValid =
    !supportsTipConfig ||
    (tipPresets !== null &&
      tipDefaultPercent !== "" &&
      isValidTipPercent(tipDefaultNumber));
  const [discountPercent, setDiscountPercent] = useState(
    branch.settings
      ? (branch.settings.discountApprovalPercent ?? "")
      : "10"
  );
  const [discountAmount, setDiscountAmount] = useState(
    branch.settings?.discountApprovalAmount ?? ""
  );
  const discountPercentValid =
    discountPercent === "" ||
    (/^\d{1,3}(\.\d{1,2})?$/.test(discountPercent) &&
      Number(discountPercent) <= 100);
  const discountAmountValid =
    discountAmount === "" ||
    (REFUND_LIMIT_PATTERN.test(discountAmount) &&
      Number(discountAmount) <= MAX_REFUND_LIMIT);
  const refundLimitValid =
    !refundLimitEnabled ||
    (REFUND_LIMIT_PATTERN.test(refundLimit) &&
      Number(refundLimit) <= MAX_REFUND_LIMIT);

  const buildPayload = (): UpdateBranchRequest => ({
    name: name.trim(),
    address: address.trim() || null,
    status,
    settings: {
      businessDayStartHour,
      qrOrderingEnabled,
      qrPaymentMode: QR_PAYMENT_MODES[0],
      splitBillEnabled,
      partialDeliveryEnabled,
      autoDeliverAfterMinutes: autoDeliverEnabled
        ? Number(autoDeliverMinutes)
        : null,
      tableAssignmentEnabled,
      cashierRefundLimit: refundLimitEnabled ? Number(refundLimit) : null,
      refundTipDefault,
      requireOpenCashSession,
      ...(openingHoursChanged ? { openingHours } : {}),
      ...(supportsTipConfig && tipPresets
        ? { tipDefaultPercent: tipDefaultNumber, tipPresets }
        : {}),
      discountApprovalPercent:
        discountPercent === "" ? null : Number(discountPercent),
      discountApprovalAmount:
        discountAmount === "" ? null : Number(discountAmount),
    },
  });

  const riskyChanges = (payload: UpdateBranchRequest): string[] => {
    const before = branch.settings;
    const after = payload.settings;
    const lines: string[] = [];
    const onOff = (value: boolean) => tConfirm(value ? "branch-save-risky.on" : "branch-save-risky.off");
    const num = (value: number | string | null | undefined) =>
      value === null || value === undefined || value === ""
        ? null
        : Number(value);
    const show = (value: number | null) =>
      value === null ? tConfirm("branch-save-risky.none") : String(value);
    const loosened = (from: number | null, to: number | null) =>
      from !== null && (to === null || to > from);
    const statusName = (value: string) =>
      value === "ACTIVE" ? t("statusActive") : t("statusInactive");
    if (branch.status === "ACTIVE" && payload.status === "INACTIVE") {
      lines.push(
        tConfirm("branch-save-risky.status", {
          from: statusName(branch.status),
          to: statusName(payload.status),
        })
      );
    }
    if (!after) {
      return lines;
    }
    const qrBefore = before?.qrOrderingEnabled ?? true;
    if (qrBefore && !after.qrOrderingEnabled) {
      lines.push(
        tConfirm("branch-save-risky.qr", {
          from: onOff(qrBefore),
          to: onOff(Boolean(after.qrOrderingEnabled)),
        })
      );
    }
    if (after.openingHours) {
      lines.push(t("openingHoursRiskyConfirm"));
    }
    const cashBefore = before?.requireOpenCashSession ?? false;
    if (!cashBefore && after.requireOpenCashSession) {
      lines.push(
        tConfirm("branch-save-risky.cash", {
          from: onOff(cashBefore),
          to: onOff(Boolean(after.requireOpenCashSession)),
        })
      );
    }
    const refundBefore = num(before?.cashierRefundLimit);
    const refundAfter = num(after.cashierRefundLimit);
    if (isRefundLimitLoosened(refundBefore, refundAfter)) {
      const showRefund = (value: number | null) =>
        value === null ? tConfirm("branch-save-risky.refundNone") : String(value);
      lines.push(
        tConfirm("branch-save-risky.refund", {
          from: showRefund(refundBefore),
          to: showRefund(refundAfter),
        })
      );
    }
    const percentBefore = before ? num(before.discountApprovalPercent) : 10;
    const percentAfter = num(after.discountApprovalPercent);
    if (loosened(percentBefore, percentAfter)) {
      lines.push(
        tConfirm("branch-save-risky.discountPercent", {
          from: show(percentBefore),
          to: show(percentAfter),
        })
      );
    }
    const amountBefore = num(before?.discountApprovalAmount);
    const amountAfter = num(after.discountApprovalAmount);
    if (loosened(amountBefore, amountAfter)) {
      lines.push(
        tConfirm("branch-save-risky.discountAmount", {
          from: show(amountBefore),
          to: show(amountAfter),
        })
      );
    }
    return lines;
  };

  const [riskLines, setRiskLines] = useState<string[]>([]);

  const handleSave = () => {
    const payload = buildPayload();
    const lines = riskyChanges(payload);
    if (lines.length === 0) {
      void onSave(payload);
      return;
    }
    setRiskLines(lines);
    setConfirmPayload(payload);
  };

  return (
    <div className="mt-4 space-y-4 rounded-xl border border-border/70 bg-background/60 p-4">
      <ConfirmDialog
        open={confirmPayload !== null}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmPayload(null);
          }
        }}
        tone="warning"
        title={tConfirm("branch-save-risky.title")}
        description={tConfirm("branch-save-risky.description")}
        confirmLabel={tConfirm("branch-save-risky.confirm")}
        isPending={isSaving}
        impact={
          <ul className="list-disc space-y-1 pl-4">
            {riskLines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        }
        onConfirm={async () => {
          if (!confirmPayload) {
            return;
          }
          if (await onSave(confirmPayload)) {
            setConfirmPayload(null);
          }
        }}
      />
      <EditorSection title={t("sectionGeneral")}>
      <div className="grid gap-3 sm:grid-cols-2">
        <FieldGroup>
          <FieldLabel htmlFor={`branch-edit-name-${branch.branchId}`}>
            {t("name")}
          </FieldLabel>
          <TextInput
            id={`branch-edit-name-${branch.branchId}`}
            value={name}
            maxLength={120}
            onChange={(event) => setName(event.target.value)}
          />
        </FieldGroup>
        <FieldGroup>
          <FieldLabel htmlFor={`branch-edit-address-${branch.branchId}`}>
            {t("address")}
          </FieldLabel>
          <TextInput
            id={`branch-edit-address-${branch.branchId}`}
            value={address}
            maxLength={250}
            onChange={(event) => setAddress(event.target.value)}
          />
        </FieldGroup>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <FieldGroup>
          <FieldLabel htmlFor={`branch-edit-status-${branch.branchId}`}>
            {t("statusLabel")}
          </FieldLabel>
          <SelectInput
            id={`branch-edit-status-${branch.branchId}`}
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as "ACTIVE" | "INACTIVE")
            }
          >
            <option value="ACTIVE">{t("statusActive")}</option>
            <option value="INACTIVE">{t("statusInactive")}</option>
          </SelectInput>
        </FieldGroup>
        <FieldGroup>
          <FieldLabel htmlFor={`branch-edit-business-day-${branch.branchId}`}>
            {t("businessDayLabel")}
          </FieldLabel>
          <SelectInput
            id={`branch-edit-business-day-${branch.branchId}`}
            value={businessDayStartHour}
            onChange={(event) =>
              setBusinessDayStartHour(Number(event.target.value))
            }
          >
            {Array.from({ length: 24 }, (_, hour) => (
              <option key={hour} value={hour}>
                {`${String(hour).padStart(2, "0")}:00`}
              </option>
            ))}
          </SelectInput>
        </FieldGroup>
        <FieldHint className="sm:col-span-2">{t("businessDayHint")}</FieldHint>
        {branch.settings?.timeZone ? (
          <FieldGroup className="sm:col-span-2">
            <FieldLabel htmlFor={`branch-edit-time-zone-${branch.branchId}`}>
              {tGeneral("timeZoneLabel")}
            </FieldLabel>
            <TextInput
              id={`branch-edit-time-zone-${branch.branchId}`}
              value={branch.settings.timeZone}
              readOnly
              aria-readonly="true"
              aria-describedby={`branch-edit-time-zone-hint-${branch.branchId}`}
              className="sm:max-w-sm"
            />
            <FieldHint id={`branch-edit-time-zone-hint-${branch.branchId}`}>
              {tGeneral("timeZoneHint")}
            </FieldHint>
          </FieldGroup>
        ) : null}
      </div>
      </EditorSection>

      <EditorSection title={t("sectionQr")}>
      <div className="grid gap-3 sm:grid-cols-2">
        <OptionWithTip
          option="qrOrdering"
        >
          <CheckboxRow className="flex-1">
            <input
              type="checkbox"
              className="cursor-pointer"
              checked={qrOrderingEnabled}
              onChange={(event) => setQrOrderingEnabled(event.target.checked)}
            />
            <span>{t("qrOrdering")}</span>
          </CheckboxRow>
        </OptionWithTip>
        <OptionWithTip
          option="splitBill"
        >
          <CheckboxRow className="flex-1">
            <input
              type="checkbox"
              className="cursor-pointer"
              checked={splitBillEnabled}
              onChange={(event) => setSplitBillEnabled(event.target.checked)}
            />
            <span>{t("splitBill")}</span>
          </CheckboxRow>
        </OptionWithTip>
      </div>
      {supportsOpeningHours ? (
        <OpeningHoursEditor
          value={openingHours}
          onChange={setOpeningHours}
          businessDayStartHour={businessDayStartHour}
          idPrefix={`branch-edit-hours-${branch.branchId}`}
        />
      ) : null}
      </EditorSection>

      <EditorSection title={t("sectionService")}>
      <div className="grid gap-3 sm:grid-cols-2">
        <OptionWithTip
          option="partialDelivery"
          className="sm:col-span-2"
        >
          <CheckboxRow className="flex-1">
            <input
              type="checkbox"
              className="cursor-pointer"
              checked={partialDeliveryEnabled}
              onChange={(event) => setPartialDeliveryEnabled(event.target.checked)}
            />
            <span>{t("partialDelivery")}</span>
          </CheckboxRow>
        </OptionWithTip>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <CheckboxRow>
          <input
            type="checkbox"
            className="cursor-pointer"
            checked={autoDeliverEnabled}
            onChange={(event) => setAutoDeliverEnabled(event.target.checked)}
          />
          <span>{t("autoDeliverEnabled")}</span>
        </CheckboxRow>
        {autoDeliverEnabled ? (
          <FieldGroup>
            <FieldLabel htmlFor={`branch-edit-auto-deliver-${branch.branchId}`}>
              {t("autoDeliverMinutes")}
            </FieldLabel>
            <TextInput
              id={`branch-edit-auto-deliver-${branch.branchId}`}
              inputMode="numeric"
              value={autoDeliverMinutes}
              aria-invalid={!autoDeliverMinutesValid}
              onChange={(event) =>
                setAutoDeliverMinutes(
                  event.target.value.replace(/\D/g, "").slice(0, 4)
                )
              }
            />
          </FieldGroup>
        ) : (
          <FieldHint className="self-center">{t("autoDeliverHint")}</FieldHint>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <CheckboxRow className="sm:col-span-2">
          <input
            type="checkbox"
            className="cursor-pointer"
            checked={tableAssignmentEnabled}
            onChange={(event) => setTableAssignmentEnabled(event.target.checked)}
          />
          <span>{t("tableAssignmentEnabled")}</span>
        </CheckboxRow>
        <FieldHint className="sm:col-span-2">
          {t("tableAssignmentHint")}
        </FieldHint>
      </div>
      </EditorSection>

      <EditorSection title={t("sectionCash")}>
      <div className="grid gap-3 sm:grid-cols-2">
        <OptionWithTip
          option="requireOpenCashSession"
          className="sm:col-span-2"
        >
          <CheckboxRow className="flex-1">
            <input
              type="checkbox"
              className="cursor-pointer"
              checked={requireOpenCashSession}
              onChange={(event) => setRequireOpenCashSession(event.target.checked)}
            />
            <span>{t("requireOpenCashSession")}</span>
          </CheckboxRow>
        </OptionWithTip>
        <FieldHint className="sm:col-span-2">{t("requireOpenCashSessionHint")}</FieldHint>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <CheckboxRow>
          <input
            type="checkbox"
            className="cursor-pointer"
            checked={refundLimitEnabled}
            onChange={(event) => setRefundLimitEnabled(event.target.checked)}
          />
          <span>{t("refundLimitEnabled")}</span>
        </CheckboxRow>
        {refundLimitEnabled ? (
          <FieldGroup>
            <FieldLabel htmlFor={`branch-edit-refund-limit-${branch.branchId}`}>
              {t("refundLimitAmount")}
            </FieldLabel>
            <TextInput
              id={`branch-edit-refund-limit-${branch.branchId}`}
              inputMode="numeric"
              value={refundLimit}
              aria-invalid={!refundLimitValid}
              aria-describedby={`branch-edit-refund-limit-hint-${branch.branchId}`}
              onChange={(event) =>
                setRefundLimit(event.target.value.replace(/\D/g, "").slice(0, 10))
              }
            />
          </FieldGroup>
        ) : (
          <FieldHint className="self-center">{t("refundLimitOff")}</FieldHint>
        )}
        <FieldHint
          id={`branch-edit-refund-limit-hint-${branch.branchId}`}
          className={
            refundLimitValid ? "sm:col-span-2" : "text-destructive sm:col-span-2"
          }
        >
          {refundLimitValid ? t("refundLimitHint") : t("refundLimitInvalid")}
        </FieldHint>
        <CheckboxRow className="sm:col-span-2">
          <input
            type="checkbox"
            className="cursor-pointer"
            checked={refundTipDefault}
            onChange={(event) => setRefundTipDefault(event.target.checked)}
          />
          <span>{t("refundTipDefault")}</span>
        </CheckboxRow>
        <FieldHint className="sm:col-span-2">{t("refundTipDefaultHint")}</FieldHint>
      </div>
      </EditorSection>

      <EditorSection title={t("sectionDiscounts")}>
      <div className="grid gap-3 sm:grid-cols-2">
        <FieldGroup>
          <FieldLabel htmlFor={`branch-edit-discount-percent-${branch.branchId}`}>
            {t("discountPercentLabel")}
          </FieldLabel>
          <TextInput
            id={`branch-edit-discount-percent-${branch.branchId}`}
            inputMode="decimal"
            value={discountPercent}
            aria-invalid={!discountPercentValid}
            onChange={(event) =>
              setDiscountPercent(event.target.value.replace(/[^\d.]/g, "").slice(0, 6))
            }
          />
        </FieldGroup>
        <FieldGroup>
          <FieldLabel htmlFor={`branch-edit-discount-amount-${branch.branchId}`}>
            {t("discountAmountLabel")}
          </FieldLabel>
          <TextInput
            id={`branch-edit-discount-amount-${branch.branchId}`}
            inputMode="numeric"
            value={discountAmount}
            aria-invalid={!discountAmountValid}
            onChange={(event) =>
              setDiscountAmount(event.target.value.replace(/\D/g, "").slice(0, 10))
            }
          />
        </FieldGroup>
        <FieldHint
          className={
            discountPercentValid && discountAmountValid
              ? "sm:col-span-2"
              : "text-destructive sm:col-span-2"
          }
        >
          {discountPercentValid && discountAmountValid
            ? t("discountApprovalHint")
            : t("discountApprovalInvalid")}
        </FieldHint>
      </div>
      </EditorSection>

      {supportsTipConfig ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <FieldGroup>
            <FieldLabel htmlFor={`branch-edit-tip-presets-${branch.branchId}`}>
              {t("tipPresetsLabel")}
            </FieldLabel>
            <TextInput
              id={`branch-edit-tip-presets-${branch.branchId}`}
              inputMode="numeric"
              value={tipPresetsText}
              aria-invalid={tipPresets === null}
              onChange={(event) =>
                setTipPresetsText(event.target.value.replace(/[^\d,\s]/g, "").slice(0, 24))
              }
            />
          </FieldGroup>
          <FieldGroup>
            <FieldLabel htmlFor={`branch-edit-tip-default-${branch.branchId}`}>
              {t("tipDefaultLabel")}
            </FieldLabel>
            <TextInput
              id={`branch-edit-tip-default-${branch.branchId}`}
              inputMode="numeric"
              value={tipDefaultPercent}
              aria-invalid={!tipConfigValid}
              onChange={(event) =>
                setTipDefaultPercent(event.target.value.replace(/\D/g, "").slice(0, 2))
              }
            />
          </FieldGroup>
          <FieldHint className={tipConfigValid ? "sm:col-span-2" : "text-destructive sm:col-span-2"}>
            {tipConfigValid ? t("tipConfigHint") : t("tipConfigInvalid")}
          </FieldHint>
        </div>
      ) : null}

      <Button
        type="button"
        className="sticky bottom-3 z-10 w-full shadow-lg sm:static sm:w-auto sm:shadow-none"
        disabled={
          isSaving ||
          !name.trim() ||
          !refundLimitValid ||
          !autoDeliverMinutesValid ||
          !tipConfigValid ||
          !openingHoursValid ||
          !discountPercentValid ||
          !discountAmountValid
        }
        onClick={handleSave}
      >
        {isSaving ? (
          <>
            <Spinner />
            {t("saving")}
          </>
        ) : (
          t("saveChanges")
        )}
      </Button>
    </div>
  );
}
