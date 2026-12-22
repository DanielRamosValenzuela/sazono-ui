"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useRoleLabel } from "@/shared/lib/role-label";
import type {
  ProposeTipAgreementRequest,
  TipAgreement,
  TipCandidate,
  TipScope,
  TipSplitMethod,
} from "@/shared/types/tips";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { CheckboxRow, TextInput } from "@/shared/ui/form-controls";
import { percentTotal, proposalIssue, toNumberText } from "../lib/tip-math";

const SCOPES: TipScope[] = ["UNASSIGNED", "ALL"];
const SPLITS: TipSplitMethod[] = ["EQUAL", "PERCENT"];

export function AgreementForm({
  candidates,
  base,
  replacesPending,
  isPending,
  onPropose,
}: {
  candidates: TipCandidate[];
  base: TipAgreement | null;
  replacesPending: boolean;
  isPending: boolean;
  onPropose: (body: ProposeTipAgreementRequest) => void;
}) {
  const t = useTranslations("TipsAdmin.agreement");
  const tTips = useTranslations("Tips");
  const roleLabels = useRoleLabel();
  const [scope, setScope] = useState<TipScope>(base?.scope ?? "UNASSIGNED");
  const [splitMethod, setSplitMethod] = useState<TipSplitMethod>(
    base?.splitMethod ?? "EQUAL",
  );
  const [percents, setPercents] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      (base?.members ?? []).map((member) => [
        member.staffUserId,
        member.percent ? String(Number(member.percent)) : "",
      ]),
    ),
  );
  const [selected, setSelected] = useState<string[]>(
    () => base?.members.map((member) => member.staffUserId) ?? [],
  );
  const [confirming, setConfirming] = useState(false);
  const members = candidates
    .filter((candidate) => selected.includes(candidate.staffUserId))
    .map((candidate) => ({
      ...candidate,
      percent: percents[candidate.staffUserId] ?? "",
    }));
  const issue = proposalIssue(splitMethod, members);

  const propose = () => {
    setConfirming(false);
    onPropose({
      scope,
      splitMethod,
      members: members.map((member) => ({
        staffUserId: member.staffUserId,
        ...(splitMethod === "PERCENT"
          ? { percent: Number(toNumberText(member.percent)) }
          : {}),
      })),
    });
  };

  return (
    <div className="space-y-5">
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{tTips("scopeLabel")}</legend>
        {SCOPES.map((option) => (
          <CheckboxRow key={option} className="items-start">
            <input
              type="radio"
              name="tip-scope"
              className="mt-0.5 size-5 shrink-0"
              checked={scope === option}
              onChange={() => setScope(option)}
            />
            <span className="min-w-0">
              {tTips(`scope.${option}`)}
              <span className="block text-xs text-muted-foreground">
                {tTips(`scopeHelp.${option}`)}
              </span>
            </span>
          </CheckboxRow>
        ))}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{tTips("splitLabel")}</legend>
        {SPLITS.map((option) => (
          <CheckboxRow key={option} className="items-start">
            <input
              type="radio"
              name="tip-split"
              className="mt-0.5 size-5 shrink-0"
              checked={splitMethod === option}
              onChange={() => setSplitMethod(option)}
            />
            <span className="min-w-0">
              {tTips(`split.${option}`)}
              <span className="block text-xs text-muted-foreground">
                {tTips(`splitHelp.${option}`)}
              </span>
            </span>
          </CheckboxRow>
        ))}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("members")}</legend>
        <p className="text-xs text-muted-foreground">{t("membersHint")}</p>
        {candidates.map((candidate) => {
          const name = candidate.name ?? tTips("noName");
          const checked = selected.includes(candidate.staffUserId);

          return (
            <div key={candidate.staffUserId} className="flex gap-2">
              <CheckboxRow className="min-w-0 flex-1">
                <input
                  type="checkbox"
                  className="size-5 shrink-0"
                  checked={checked}
                  onChange={(event) =>
                    setSelected((current) =>
                      event.target.checked
                        ? [...current, candidate.staffUserId]
                        : current.filter((id) => id !== candidate.staffUserId),
                    )
                  }
                />
                <span className="min-w-0 break-words">
                  {name}
                  <span className="block text-xs text-muted-foreground">
                    {roleLabels.labels(candidate.roles)}
                  </span>
                </span>
              </CheckboxRow>
              {splitMethod === "PERCENT" && checked ? (
                <TextInput
                  className="h-auto w-24 shrink-0 text-right"
                  inputMode="decimal"
                  maxLength={6}
                  placeholder="%"
                  aria-label={t("percentOf", { name })}
                  value={percents[candidate.staffUserId] ?? ""}
                  onChange={(event) =>
                    setPercents((current) => ({
                      ...current,
                      [candidate.staffUserId]: event.target.value,
                    }))
                  }
                />
              ) : null}
            </div>
          );
        })}
        {splitMethod === "PERCENT" ? (
          <p className="text-sm tabular-nums" aria-live="polite">
            {t("percentTotal", {
              total: percentTotal(
                members.map((member) => toNumberText(member.percent)),
              ),
            })}
          </p>
        ) : null}
      </fieldset>

      {issue ? (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {t(`issue.${issue}`)}
        </p>
      ) : null}

      <Button
        type="button"
        className="h-11"
        disabled={issue !== null || isPending}
        onClick={() => setConfirming(true)}
      >
        {t("propose")}
      </Button>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t("proposeTitle")}
        description={t("proposeDescription", { count: members.length })}
        impact={replacesPending ? <p>{t("proposeReplaces")}</p> : undefined}
        confirmLabel={t("propose")}
        onConfirm={propose}
      />
    </div>
  );
}
