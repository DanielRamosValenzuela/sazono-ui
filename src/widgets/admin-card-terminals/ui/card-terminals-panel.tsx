"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CreditCard, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/shared/lib/status-tone";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { cardTerminalsApi } from "@/shared/api/card-terminals-api";
import {
  getBranchAccessList,
  hasBranchPermission,
} from "@/shared/lib/branch-access";
import { useRememberedBranch } from "@/shared/lib/use-remembered-branch";
import type {
  CardTerminal,
  CardTerminalAdapter,
} from "@/shared/types/card-terminals";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import {
  FieldGroup,
  FieldHint,
  FieldLabel,
  SelectInput,
  TextInput,
} from "@/shared/ui/form-controls";
import { SectionCard } from "@/widgets/admin-printing/ui/printing-shared";
import { EmptyState } from "@/shared/ui/empty-state";
import { apiErrorMessage } from "@/shared/lib/api-error-message";

export function CardTerminalsPanel() {
  const t = useTranslations("CardTerminals.admin");
  const session = useAdminSession();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [delay, setDelay] = useState("4");
  const [adapter, setAdapter] = useState<CardTerminalAdapter>("SIMULATED");
  const [externalId, setExternalId] = useState("");
  const [testMode, setTestMode] = useState(true);
  const [deleting, setDeleting] = useState<CardTerminal | null>(null);
  const token = session.accessToken;
  const branches =
    session.user?.profileType === "staff"
      ? getBranchAccessList(session.user).filter((branch) =>
          hasBranchPermission(branch, ["ADMIN"]),
        )
      : [];
  const [selected, setSelected] = useRememberedBranch(
    branches.map((entry) => entry.branchId)
  );
  const branch =
    branches.find((entry) => entry.branchId === selected) ?? branches[0];
  const branchId = branch?.branchId ?? "";

  const listQuery = useQuery({
    queryKey: ["card-terminals", "all", branchId],
    enabled: Boolean(token && branchId),
    queryFn: () => cardTerminalsApi.list(token!, branchId),
  });
  const terminals = listQuery.data ?? [];

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["card-terminals"] });
  };
  const describe = (error: unknown, fallback: string) =>
    apiErrorMessage(error, fallback);

  const createMutation = useMutation({
    mutationFn: () =>
      cardTerminalsApi.create(token!, branchId, {
        name: name.trim(),
        adapter,
        ...(adapter === "MERCADO_PAGO_POINT"
          ? { externalId: externalId.trim(), config: { testMode } }
          : { config: { delayMs: Math.max(0, Number(delay) || 0) * 1000 } }),
      }),
    onSuccess: () => {
      setName("");
      toast.success(t("created"));
      refresh();
    },
    onError: (error) => toast.error(describe(error, t("createError"))),
  });

  const toggleMutation = useMutation({
    mutationFn: (terminal: CardTerminal) =>
      cardTerminalsApi.update(token!, branchId, terminal.id, {
        active: !terminal.active,
      }),
    onSuccess: refresh,
    onError: (error) => toast.error(describe(error, t("updateError"))),
  });

  const deleteMutation = useMutation({
    mutationFn: (terminal: CardTerminal) =>
      cardTerminalsApi.remove(token!, branchId, terminal.id),
    onSuccess: () => {
      setDeleting(null);
      toast.success(t("deleted"));
      refresh();
    },
    onError: (error) => {
      setDeleting(null);
      toast.error(describe(error, t("deleteError")));
    },
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          {t("pageTitle")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {t("pageDescription")}
        </p>
      </header>

      {!branch ? (
        <p className="text-sm text-muted-foreground">{t("noBranch")}</p>
      ) : (
        <>
          {branches.length > 1 ? (
            <div className="w-full sm:w-64">
              <label htmlFor="terminals-branch" className="sr-only">
                {t("branch")}
              </label>
              <SelectInput
                id="terminals-branch"
                value={branch.branchId}
                onChange={(event) => setSelected(event.target.value)}
              >
                {branches.map((entry) => (
                  <option key={entry.branchId} value={entry.branchId}>
                    {entry.branchName}
                  </option>
                ))}
              </SelectInput>
            </div>
          ) : null}

          <SectionCard
            title={t("listTitle")}
            description={t("listDescription")}
          >
            {listQuery.isLoading ? (
              <div className="grid gap-3">
                <Skeleton className="h-[5.25rem] w-full rounded-2xl" />
                <Skeleton className="h-[5.25rem] w-full rounded-2xl" />
              </div>
            ) : listQuery.isError ? (
              <p role="alert" className="text-sm text-destructive">
                {t("listError")}
              </p>
            ) : terminals.length === 0 ? (
              <EmptyState icon={<CreditCard />} description={t("empty")} />
            ) : (
              <ul className="grid gap-3">
                {terminals.map((terminal) => (
                  <li
                    key={terminal.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 p-4"
                  >
                    <div className="min-w-0">
                      <p className="font-medium">{terminal.name}</p>
                      <div className="mt-1 flex flex-wrap gap-2">
                        <Badge variant="secondary">
                          {t(`adapter.${terminal.adapter}`)}
                        </Badge>
                        <Badge
                          variant={statusTone(terminal.active ? "ACTIVE" : "INACTIVE")}
                        >
                          {terminal.active ? t("active") : t("inactive")}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        className="h-11"
                        disabled={toggleMutation.isPending}
                        aria-label={
                          terminal.active
                            ? t("deactivateNamed", { name: terminal.name })
                            : t("activateNamed", { name: terminal.name })
                        }
                        onClick={() => toggleMutation.mutate(terminal)}
                      >
                        {toggleMutation.isPending &&
                        toggleMutation.variables?.id === terminal.id ? (
                          <Spinner />
                        ) : null}
                        {terminal.active ? t("deactivate") : t("activate")}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-11"
                        aria-label={t("deleteNamed", { name: terminal.name })}
                        onClick={() => setDeleting(terminal)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          {listQuery.isLoading ? null : (
            <>
              <SectionCard
                title={t("addTitle")}
                description={t("addDescription")}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <FieldGroup>
                    <FieldLabel htmlFor="terminal-name">{t("name")}</FieldLabel>
                    <TextInput
                      id="terminal-name"
                      value={name}
                      maxLength={60}
                      placeholder={t("namePlaceholder")}
                      onChange={(event) => setName(event.target.value)}
                    />
                  </FieldGroup>
                  <FieldGroup>
                    <FieldLabel htmlFor="terminal-adapter">
                      {t("adapterLabel")}
                    </FieldLabel>
                    <SelectInput
                      id="terminal-adapter"
                      value={adapter}
                      onChange={(event) =>
                        setAdapter(event.target.value as CardTerminalAdapter)
                      }
                    >
                      <option value="SIMULATED">
                        {t("adapter.SIMULATED")}
                      </option>
                      <option value="MERCADO_PAGO_POINT">
                        {t("adapter.MERCADO_PAGO_POINT")}
                      </option>
                    </SelectInput>
                  </FieldGroup>
                  {adapter === "SIMULATED" ? (
                    <FieldGroup>
                      <FieldLabel htmlFor="terminal-delay">
                        {t("delay")}
                      </FieldLabel>
                      <TextInput
                        id="terminal-delay"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        value={delay}
                        onChange={(event) => setDelay(event.target.value)}
                      />
                      <FieldHint>{t("delayHint")}</FieldHint>
                    </FieldGroup>
                  ) : (
                    <>
                      <FieldGroup>
                        <FieldLabel htmlFor="terminal-external">
                          {t("externalId")}
                        </FieldLabel>
                        <TextInput
                          id="terminal-external"
                          value={externalId}
                          maxLength={120}
                          placeholder="NEWLAND_N950__SBX0000001"
                          onChange={(event) =>
                            setExternalId(event.target.value)
                          }
                        />
                        <FieldHint>{t("externalIdHint")}</FieldHint>
                      </FieldGroup>
                      <label className="flex items-start gap-2 text-sm sm:col-span-2">
                        <input
                          type="checkbox"
                          className="mt-1"
                          checked={testMode}
                          onChange={(event) =>
                            setTestMode(event.target.checked)
                          }
                        />
                        <span>
                          {t("testMode")}
                          <span className="block text-xs text-muted-foreground">
                            {t("testModeHint")}
                          </span>
                        </span>
                      </label>
                    </>
                  )}
                </div>
                <Button
                  type="button"
                  className="h-11"
                  disabled={
                    !name.trim() ||
                    (adapter === "MERCADO_PAGO_POINT" && !externalId.trim()) ||
                    createMutation.isPending
                  }
                  onClick={() => createMutation.mutate()}
                >
                  {createMutation.isPending ? <Spinner /> : <Plus />}
                  {t("add")}
                </Button>
              </SectionCard>

              <SectionCard title={t("simTitle")}>
                <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  <li>{t("simApproved")}</li>
                  <li>{t("simDeclined")}</li>
                  <li>{t("simUnreachable")}</li>
                  <li>{t("simNeverPaid")}</li>
                  <li>{t("simNotCancellable")}</li>
                </ul>
              </SectionCard>
            </>
          )}
        </>
      )}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t("deleteTitle", { name: deleting?.name ?? "" })}
        description={t("deleteDescription")}
        confirmLabel={t("delete")}
        tone="destructive"
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          if (deleting) {
            deleteMutation.mutate(deleting);
          }
        }}
      />
    </div>
  );
}
