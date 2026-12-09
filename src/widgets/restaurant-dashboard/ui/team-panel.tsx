"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { adminApi } from "@/shared/api/admin-api";
import type {
  CreateStaffUserRequest,
  StaffUser,
  UpdateStaffUserRequest,
} from "@/shared/types/admin";
import type { BranchRole } from "@/shared/types/auth";
import {
  FieldGroup,
  FieldHint,
  FieldLabel,
  PasswordInput,
  SelectInput,
  TextInput,
} from "@/shared/ui/form-controls";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { StaffCredentialsActions } from "./staff-credentials-actions";
import { TeamLoginLink } from "./team-login-link";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { EmptyState } from "@/shared/ui/empty-state";
import { LazyInfoTip } from "@/shared/ui/lazy-info-tip";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";
import { Card } from "@/components/ui/card";

const MIN_PASSWORD_LENGTH = 8;

const ROLE_OPTIONS: BranchRole[] = [
  "ADMIN",
  "SUPERVISOR",
  "WAITER",
  "KITCHEN",
  "BAR",
  "CASHIER",
];

type StaffFormValues = {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  branchId: string;
  role: BranchRole;
};

export function TeamPanel() {
  const t = useTranslations("AdminStaff");
  const tRoles = useTranslations("Shared.roles");
  const tStaffStatus = useTranslations("Shared.staffStatus");
  const queryClient = useQueryClient();
  const session = useAdminSession();
  const viewAsLock = useViewAsLock();
  const adminBranches = session.adminBranches;
  const selectableBranches = session.selectableAdminBranches;

  const staffListQuery = useQuery({
    queryKey: ["admin", "staff", session.user?.restaurantId],
    enabled:
      session.isClientReady &&
      Boolean(session.accessToken) &&
      session.isRestaurantAdmin,
    retry: false,
    queryFn: () => adminApi.listStaff(session.accessToken!),
  });

  const updateStaffMutation = useMutation({
    mutationFn: ({
      staffUserId,
      payload,
    }: {
      staffUserId: string;
      payload: UpdateStaffUserRequest;
    }) => adminApi.updateStaff(session.accessToken!, staffUserId, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "staff"] });
      toast.success(t("updateSuccess"));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("updateError")));
    },
  });

  const createStaffMutation = useMutation({
    mutationFn: (values: CreateStaffUserRequest) =>
      adminApi.createStaff(session.accessToken!, values),
    onSuccess: async (staffUser) => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "staff"] });
      form.reset();
      toast.success(
        t("createSuccess", {
          name: `${staffUser.firstName} ${staffUser.lastName}`,
        })
      );
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("createError")));
    },
  });

  const form = useForm<StaffFormValues>({
    defaultValues: {
      email: "",
      password: "",
      firstName: "",
      lastName: "",
      branchId: selectableBranches[0]?.branchId ?? "",
      role: "WAITER",
    },
  });
  const selectedRole = form.watch("role");

  const passwordValue = useWatch({ control: form.control, name: "password" });
  const passwordTooShort =
    passwordValue !== "" && passwordValue.length < MIN_PASSWORD_LENGTH;

  const staffUsers = staffListQuery.data ?? [];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          {t("title")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {t("description")}
        </p>
      </header>

      <TeamLoginLink />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <form
          onSubmit={form.handleSubmit((values) => {
            const firstName = values.firstName.trim();
            const lastName = values.lastName.trim();
            const branchId = values.branchId || selectableBranches[0]?.branchId;

            if (!firstName || !lastName) {
              toast.error(t("nameRequired"));
              return;
            }

            if (!branchId) {
              toast.error(t("noActiveBranch"));
              return;
            }

            createStaffMutation.mutate({
              email: values.email.trim(),
              password: values.password || undefined,
              firstName,
              lastName,
              branchRoles: [{ branchId, role: values.role }],
            });
          })}
          data-tour="team-add-form"
          className="self-start rounded-3xl border border-border/70 bg-card p-6 shadow-sm sm:p-8"
        >
          <h2 className="text-xl font-semibold">{t("formTitle")}</h2>
          <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
            {t("formDescription")}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <FieldGroup className="md:col-span-2">
              <FieldLabel htmlFor="staff-email">{t("email")}</FieldLabel>
              <TextInput
                id="staff-email"
                type="email"
                required
                maxLength={254}
                {...form.register("email")}
              />
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="staff-first-name">{t("firstName")}</FieldLabel>
              <TextInput
                id="staff-first-name"
                required
                maxLength={80}
                {...form.register("firstName")}
              />
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="staff-last-name">{t("lastName")}</FieldLabel>
              <TextInput
                id="staff-last-name"
                required
                maxLength={80}
                {...form.register("lastName")}
              />
            </FieldGroup>

            <FieldGroup className="md:col-span-2">
              <FieldLabel htmlFor="staff-password">{t("password")}</FieldLabel>
              <PasswordInput
                id="staff-password"
                maxLength={72}
                autoComplete="new-password"
                aria-invalid={passwordTooShort}
                {...form.register("password")}
              />
              <FieldHint>{t("passwordHint")}</FieldHint>
              {passwordTooShort ? (
                <p role="alert" className="text-xs text-destructive">
                  {t("passwordTooShort", { min: MIN_PASSWORD_LENGTH })}
                </p>
              ) : null}
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="staff-branch">{t("branch")}</FieldLabel>
              <SelectInput id="staff-branch" {...form.register("branchId")}>
                {selectableBranches.map((branch) => (
                  <option key={branch.branchId} value={branch.branchId}>
                    {branch.branchName}
                  </option>
                ))}
              </SelectInput>
              {selectableBranches.length === 0 ? (
                <FieldHint>{t("noActiveBranch")}</FieldHint>
              ) : null}
            </FieldGroup>

            <FieldGroup>
              <div className="flex items-center gap-1">
                <FieldLabel htmlFor="staff-role">{t("role")}</FieldLabel>
                <LazyInfoTip
                  label={t("roleTipLabel")}
                  className="-my-0.5 pointer-coarse:-my-3"
                >
                  {t("roleTip")}
                </LazyInfoTip>
              </div>
              <SelectInput id="staff-role" {...form.register("role")}>
                {ROLE_OPTIONS.map((role) => (
                  <option key={role} value={role}>
                    {tRoles(role)}
                  </option>
                ))}
              </SelectInput>
              <FieldHint>{t(`roleHelp.${selectedRole}`)}</FieldHint>
            </FieldGroup>
          </div>

          <Button
            type="submit"
            size="lg"
            className="mt-7 w-full sm:w-auto"
            title={viewAsLock.title}
            disabled={
              createStaffMutation.isPending ||
              selectableBranches.length === 0 ||
              passwordTooShort ||
              viewAsLock.locked
            }
          >
            {createStaffMutation.isPending ? (
              <>
                <Spinner />
                {t("submitting")}
              </>
            ) : (
              t("submit")
            )}
          </Button>
        </form>

        <Card
          aria-label={t("currentTitle")}
          variant="plain"
          as="section"
          data-tour="team-list"
          className="p-6 sm:p-8"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">{t("currentTitle")}</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {t("currentDescription")}
              </p>
            </div>
            {!staffListQuery.isLoading ? (
              <Badge variant="secondary">
                {t("usersCount", { count: staffUsers.length })}
              </Badge>
            ) : null}
          </div>

          {staffListQuery.isError ? (
            <InlineAlert className="mt-5 rounded-2xl px-4 py-3 text-sm">
              {t("listError")}
            </InlineAlert>
          ) : null}

          <div className="mt-6 space-y-4">
            {staffListQuery.isLoading ? (
              <>
                <Skeleton className="h-24 w-full rounded-2xl" />
                <Skeleton className="h-24 w-full rounded-2xl" />
                <Skeleton className="h-24 w-full rounded-2xl" />
              </>
            ) : staffUsers.length === 0 ? (
              <EmptyState description={t("emptyList")} className="px-4 py-8" />
            ) : (
              staffUsers.map((staffUser) => (
                <StaffCard
                  key={staffUser.staffUserId}
                  staffUser={staffUser}
                  roleLabel={(role) => tRoles(role)}
                  statusLabel={(status) => tStaffStatus(status)}
                  hiddenEmailLabel={t("hiddenEmail")}
                  isSelf={staffUser.staffUserId === session.user?.profileId}
                  accessToken={session.accessToken!}
                  adminBranches={adminBranches}
                  selectableBranches={selectableBranches}
                  isSaving={
                    updateStaffMutation.isPending &&
                    updateStaffMutation.variables?.staffUserId ===
                      staffUser.staffUserId
                  }
                  onSave={(payload) =>
                    updateStaffMutation
                      .mutateAsync({
                        staffUserId: staffUser.staffUserId,
                        payload,
                      })
                      .then(
                        () => true,
                        () => false
                      )
                  }
                />
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

type AdminBranch = {
  branchId: string;
  branchName: string;
};

type StaffCardProps = {
  staffUser: StaffUser;
  roleLabel: (role: BranchRole) => string;
  statusLabel: (status: StaffUser["status"]) => string;
  hiddenEmailLabel: string;
  isSelf: boolean;
  accessToken: string;
  adminBranches: AdminBranch[];
  selectableBranches: AdminBranch[];
  isSaving: boolean;
  onSave: (payload: UpdateStaffUserRequest) => Promise<boolean>;
};

function StaffCard({
  staffUser,
  roleLabel,
  statusLabel,
  hiddenEmailLabel,
  isSelf,
  accessToken,
  adminBranches,
  selectableBranches,
  isSaving,
  onSave,
}: StaffCardProps) {
  const t = useTranslations("AdminStaff");
  const [isEditing, setIsEditing] = useState(false);

  return (
    <article className="rounded-2xl border border-border/70 bg-background/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground uppercase">
            {staffUser.firstName.charAt(0)}
            {staffUser.lastName.charAt(0)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-medium">
              {staffUser.firstName} {staffUser.lastName}
            </p>
            <p className="truncate text-sm text-muted-foreground">
              {staffUser.email ?? hiddenEmailLabel}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={staffUser.status === "ACTIVE" ? "success" : "neutral"}>
            {statusLabel(staffUser.status)}
          </Badge>
          <Button
            variant="ghost"
            size="icon"
            aria-label={isEditing ? t("closeEdit") : t("edit")}
            aria-expanded={isEditing}
            onClick={() => setIsEditing((open) => !open)}
          >
            {isEditing ? <X className="size-4" /> : <Pencil className="size-4" />}
          </Button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {staffUser.branchRoles.map((branchRole) => (
          <Badge
            key={`${staffUser.staffUserId}-${branchRole.branchId}-${branchRole.role}`}
            variant="secondary"
          >
            {branchRole.branchName} · {roleLabel(branchRole.role)}
          </Badge>
        ))}
      </div>

      {isEditing ? (
        <StaffEditor
          staffUser={staffUser}
          roleLabel={roleLabel}
          isSelf={isSelf}
          accessToken={accessToken}
          adminBranches={adminBranches}
          selectableBranches={selectableBranches}
          isSaving={isSaving}
          onSave={onSave}
        />
      ) : null}
    </article>
  );
}

type DraftRole = {
  branchId: string;
  branchName: string;
  role: BranchRole;
};

type StaffEditorProps = {
  staffUser: StaffUser;
  roleLabel: (role: BranchRole) => string;
  isSelf: boolean;
  accessToken: string;
  adminBranches: AdminBranch[];
  selectableBranches: AdminBranch[];
  isSaving: boolean;
  onSave: (payload: UpdateStaffUserRequest) => Promise<boolean>;
};

function StaffEditor({
  staffUser,
  roleLabel,
  isSelf,
  accessToken,
  adminBranches,
  selectableBranches,
  isSaving,
  onSave,
}: StaffEditorProps) {
  const t = useTranslations("AdminStaff");
  const tStaffStatus = useTranslations("Shared.staffStatus");
  const tConfirm = useTranslations("ConfirmActions.admin");
  const [confirmPayload, setConfirmPayload] =
    useState<UpdateStaffUserRequest | null>(null);
  const [riskLines, setRiskLines] = useState<string[]>([]);
  const [firstName, setFirstName] = useState(staffUser.firstName);
  const [lastName, setLastName] = useState(staffUser.lastName);
  const [status, setStatus] = useState<"ACTIVE" | "DISABLED">(
    staffUser.status === "DISABLED" ? "DISABLED" : "ACTIVE"
  );
  const [draftRoles, setDraftRoles] = useState<DraftRole[]>(
    staffUser.branchRoles.map((branchRole) => ({ ...branchRole }))
  );
  const [newBranchId, setNewBranchId] = useState(
    selectableBranches[0]?.branchId ?? ""
  );
  const [newRole, setNewRole] = useState<BranchRole>("WAITER");

  const canManageBranch = (branchId: string) =>
    adminBranches.some((branch) => branch.branchId === branchId);

  const handleAddRole = () => {
    const branch = selectableBranches.find(
      (entry) => entry.branchId === newBranchId
    );
    if (!branch) {
      return;
    }

    const isDuplicate = draftRoles.some(
      (entry) => entry.branchId === newBranchId && entry.role === newRole
    );
    if (isDuplicate) {
      toast.error(t("duplicateRole"));
      return;
    }

    setDraftRoles((roles) => [
      ...roles,
      { branchId: branch.branchId, branchName: branch.branchName, role: newRole },
    ]);
  };

  const handleRemoveRole = (branchId: string, role: BranchRole) => {
    setDraftRoles((roles) =>
      roles.filter(
        (entry) => !(entry.branchId === branchId && entry.role === role)
      )
    );
  };

  const hasForeignRoles = staffUser.branchRoles.some(
    (entry) => !canManageBranch(entry.branchId)
  );

  const buildPayload = (): UpdateStaffUserRequest => {
    const managedDraft = draftRoles
      .filter((entry) => canManageBranch(entry.branchId))
      .map((entry) => ({ branchId: entry.branchId, role: entry.role }));
    const base = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      status,
    };

    if (!hasForeignRoles) {
      return {
        ...base,
        branchRoles: draftRoles.map((entry) => ({
          branchId: entry.branchId,
          role: entry.role,
        })),
      };
    }

    const managedKey = (entry: { branchId: string; role: BranchRole }) =>
      `${entry.branchId}:${entry.role}`;
    const originalKeys = new Set(
      staffUser.branchRoles
        .filter((entry) => canManageBranch(entry.branchId))
        .map(managedKey)
    );
    const rolesChanged =
      managedDraft.length !== originalKeys.size ||
      managedDraft.some((entry) => !originalKeys.has(managedKey(entry)));

    return rolesChanged ? { ...base, branchRoles: managedDraft } : base;
  };

  const riskyChanges = (): string[] => {
    const name = `${staffUser.firstName} ${staffUser.lastName}`;
    const lines: string[] = [];
    if (staffUser.status !== "DISABLED" && status === "DISABLED") {
      lines.push(tConfirm("staff-save-risky.disable", { name }));
    }
    for (const entry of draftRoles) {
      const existed = staffUser.branchRoles.some(
        (current) =>
          current.branchId === entry.branchId && current.role === entry.role
      );
      if (entry.role === "ADMIN" && !existed) {
        lines.push(
          tConfirm("staff-save-risky.admin", {
            name,
            role: roleLabel(entry.role),
            branch: entry.branchName,
          })
        );
      }
    }
    return lines;
  };

  const handleSave = () => {
    const payload = buildPayload();
    const lines = riskyChanges();
    if (lines.length === 0) {
      void onSave(payload);
      return;
    }
    setRiskLines(lines);
    setConfirmPayload(payload);
  };

  return (
    <div className="mt-4 space-y-4 rounded-xl border border-border/70 bg-card p-4">
      <ConfirmDialog
        open={confirmPayload !== null}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmPayload(null);
          }
        }}
        tone="warning"
        title={tConfirm("staff-save-risky.title")}
        description={tConfirm("staff-save-risky.description")}
        confirmLabel={tConfirm("staff-save-risky.confirm")}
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
      <div className="grid gap-3 sm:grid-cols-2">
        <FieldGroup>
          <FieldLabel htmlFor={`edit-first-${staffUser.staffUserId}`}>
            {t("firstName")}
          </FieldLabel>
          <TextInput
            id={`edit-first-${staffUser.staffUserId}`}
            value={firstName}
            maxLength={80}
            onChange={(event) => setFirstName(event.target.value)}
          />
        </FieldGroup>
        <FieldGroup>
          <FieldLabel htmlFor={`edit-last-${staffUser.staffUserId}`}>
            {t("lastName")}
          </FieldLabel>
          <TextInput
            id={`edit-last-${staffUser.staffUserId}`}
            value={lastName}
            maxLength={80}
            onChange={(event) => setLastName(event.target.value)}
          />
        </FieldGroup>
      </div>

      <FieldGroup>
        <FieldLabel htmlFor={`edit-status-${staffUser.staffUserId}`}>
          {t("statusLabel")}
        </FieldLabel>
        <SelectInput
          id={`edit-status-${staffUser.staffUserId}`}
          value={status}
          disabled={isSelf}
          onChange={(event) =>
            setStatus(event.target.value as "ACTIVE" | "DISABLED")
          }
        >
          <option value="ACTIVE">{tStaffStatus("ACTIVE")}</option>
          <option value="DISABLED">{tStaffStatus("DISABLED")}</option>
        </SelectInput>
        {isSelf ? <FieldHint>{t("selfStatusHint")}</FieldHint> : null}
      </FieldGroup>

      <div>
        <p className="text-sm font-medium">{t("rolesTitle")}</p>
        <FieldHint className="mt-0.5">{t("rolesHint")}</FieldHint>
        {hasForeignRoles ? (
          <FieldHint className="mt-0.5">{t("otherBranchRolesHint")}</FieldHint>
        ) : null}

        {draftRoles.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">{t("noRoles")}</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {draftRoles.map((entry) => (
              <li key={`${entry.branchId}-${entry.role}`}>
                <Badge variant="secondary" className="gap-1.5 py-1 pr-1">
                  {entry.branchName} · {roleLabel(entry.role)}
                  {canManageBranch(entry.branchId) ? (
                    <button
                      type="button"
                      aria-label={t("removeRole")}
                      className="flex size-5 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-foreground/10"
                      onClick={() => handleRemoveRole(entry.branchId, entry.role)}
                    >
                      <X className="size-3" />
                    </button>
                  ) : null}
                </Badge>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="min-w-36 flex-1">
            <SelectInput
              aria-label={t("branch")}
              className="h-9 rounded-lg"
              value={newBranchId}
              onChange={(event) => setNewBranchId(event.target.value)}
            >
              {selectableBranches.map((branch) => (
                <option key={branch.branchId} value={branch.branchId}>
                  {branch.branchName}
                </option>
              ))}
            </SelectInput>
          </div>
          <div className="min-w-32 flex-1">
            <SelectInput
              aria-label={t("role")}
              className="h-9 rounded-lg"
              value={newRole}
              onChange={(event) => setNewRole(event.target.value as BranchRole)}
            >
              {ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  {roleLabel(role)}
                </option>
              ))}
            </SelectInput>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={selectableBranches.length === 0}
            onClick={handleAddRole}
          >
            <Plus className="size-3.5" />
            {t("addRole")}
          </Button>
        </div>
      </div>

      {isSelf ? null : (
        <StaffCredentialsActions
          staffUser={staffUser}
          accessToken={accessToken}
        />
      )}

      <Button
        type="button"
        className="w-full sm:w-auto"
        disabled={isSaving || !firstName.trim() || !lastName.trim()}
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
