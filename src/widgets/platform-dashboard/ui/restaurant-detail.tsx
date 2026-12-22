"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Copy, MapPin, Power, RefreshCw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { adminApi } from "@/shared/api/admin-api";
import { isValidRut } from "@/shared/lib/chilean-rut";
import {
  CONTACT_PHONE_MAX_LENGTH,
  isValidContactPhone,
} from "@/shared/lib/contact-phone";
import { countryConfig } from "@/shared/lib/countries";
import { displayPhone, withDialCode } from "@/shared/lib/input-masks";
import { CountrySelect } from "@/shared/ui/country-select";
import { PhoneInput, TaxIdInput } from "@/shared/ui/masked-inputs";
import { ApiError } from "@/shared/api/http-client";
import type { UpdateRestaurantRequest } from "@/shared/types/analytics";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import {
  FieldGroup,
  FieldHint,
  FieldLabel,
  SelectInput,
  TextInput,
} from "@/shared/ui/form-controls";
import { Link } from "@/i18n/navigation";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { ViewAsButton } from "@/features/view-as/ui/view-as-button";
import { EmptyState } from "@/shared/ui/empty-state";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { formatAppDateTime } from "@/shared/lib/format";
import { Card } from "@/components/ui/card";
import { restaurantAccessBlockers } from "../lib/access-blockers";
import {
  PlatformFeeField,
  RestaurantActivityCard,
  RestaurantAttentionCard,
  RestaurantFeeCard,
} from "./lazy-restaurant-cards";
import { RestaurantContactCard } from "./restaurant-contact-card";
import { RestaurantMemberCard } from "./restaurant-member-card";

const CURRENCY_OPTIONS = ["CLP", "USD", "EUR", "MXN", "COP", "PEN", "ARS", "UYU"] as const;

const TIMEZONE_OPTIONS = [
  "America/Santiago",
  "America/Mexico_City",
  "America/Bogota",
  "America/Lima",
  "America/Argentina/Buenos_Aires",
  "America/Montevideo",
  "America/New_York",
  "Europe/Madrid",
] as const;

type EditFormValues = {
  name: string;
  legalName: string;
  country: string;
  taxId: string;
  contactPhone: string;
  businessActivity: string;
  legalAddress: string;
  legalCommune: string;
  legalCity: string;
  economicActivityCode: string;
  slug: string;
  branchQuota: number;
  defaultLanguage: string;
  timezone: string;
  currency: string;
};

type RestaurantDetailProps = {
  restaurantId: string;
};

export function RestaurantDetail({ restaurantId }: RestaurantDetailProps) {
  const t = useTranslations("RestaurantDetail");
  const tBootstrap = useTranslations("AdminBootstrap");
  const tDirectory = useTranslations("RestaurantsDirectory");
  const tTax = useTranslations("TaxInvoicing.emitter");
  const tConfirm = useTranslations("ConfirmActions.admin");
  const [confirmPayload, setConfirmPayload] =
    useState<UpdateRestaurantRequest | null>(null);
  const [riskLines, setRiskLines] = useState<string[]>([]);
  const [statusConfirmOpen, setStatusConfirmOpen] = useState(false);
  const [quotaError, setQuotaError] = useState<string | null>(null);
  const locale = useLocale();
  const queryClient = useQueryClient();
  const session = useAdminSession();
  const isReadOnly = session.isPlatformSupport;

  const detailQuery = useQuery({
    queryKey: ["admin", "restaurants", "detail", restaurantId],
    enabled: session.isClientReady && Boolean(session.accessToken),
    retry: false,
    queryFn: () =>
      adminApi.getRestaurantDetail(session.accessToken!, restaurantId),
  });

  const restaurant = detailQuery.data;

  const form = useForm<EditFormValues>({
    defaultValues: {
      name: "",
      legalName: "",
      country: "CL",
      taxId: "",
      contactPhone: "",
      businessActivity: "",
      legalAddress: "",
      legalCommune: "",
      legalCity: "",
      economicActivityCode: "",
      slug: "",
      branchQuota: 1,
      defaultLanguage: "es",
      timezone: "America/Santiago",
      currency: "CLP",
    },
  });
  const { reset } = form;
  const taxIdValue = useWatch({ control: form.control, name: "taxId" });
  const contactPhoneValue = useWatch({ control: form.control, name: "contactPhone" });
  const contactPhoneInvalid = !isValidContactPhone(contactPhoneValue);
  const actecoValue = useWatch({ control: form.control, name: "economicActivityCode" });
  const actecoInvalid =
    actecoValue.trim() !== "" && !/^[1-9][0-9]{0,5}$/.test(actecoValue.trim());
  const quotaValue = useWatch({ control: form.control, name: "branchQuota" });
  const branchesUsed =
    restaurant?.branchCount ?? restaurant?.branches.length ?? 0;
  const quotaBelowBranches =
    Number.isFinite(Number(quotaValue)) && Number(quotaValue) < branchesUsed;
  const country = useWatch({ control: form.control, name: "country" });
  const rutInvalid =
    country === "CL" &&
    taxIdValue.trim() !== "" &&
    (taxIdValue.trim() !== (restaurant?.taxId ?? "").trim() ||
      country !== restaurant?.country) &&
    !isValidRut(taxIdValue);

  useEffect(() => {
    if (restaurant) {
      const values = {
        name: restaurant.name,
        legalName: restaurant.legalName ?? "",
        country: restaurant.country,
        taxId: restaurant.taxId ?? "",
        contactPhone: displayPhone(restaurant.contactPhone),
        businessActivity: restaurant.businessActivity ?? "",
        legalAddress: restaurant.legalAddress ?? "",
        legalCommune: restaurant.legalCommune ?? "",
        legalCity: restaurant.legalCity ?? "",
        economicActivityCode: restaurant.economicActivityCode?.toString() ?? "",
        slug: restaurant.slug,
        branchQuota: restaurant.branchQuota,
        defaultLanguage: restaurant.defaultLanguage,
        timezone: restaurant.timezone,
        currency: restaurant.currency,
      };

      reset(values, { keepDirtyValues: true });
    }
  }, [restaurant, reset]);

  const adminEmails = (restaurant?.staff ?? [])
    .filter(
      (member) =>
        member.isRestaurantOwner ||
        member.branchRoles.length === 0 ||
        member.branchRoles.some((entry) => entry.role === "ADMIN")
    )
    .flatMap((member) => (member.email ? [member.email] : []));

  const loginUrl =
    typeof window !== "undefined" && restaurant
      ? `${window.location.origin}/${locale}/r/${restaurant.slug}/login`
      : "";

  const copyLoginUrl = async () => {
    if (!loginUrl) {
      return;
    }

    await navigator.clipboard.writeText(loginUrl);
    toast.success(t("loginUrlCopied"));
  };

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "restaurants"] });
    await queryClient.invalidateQueries({
      queryKey: ["admin", "platform-metrics"],
    });
  };

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateRestaurantRequest) =>
      adminApi.updateRestaurant(session.accessToken!, restaurantId, payload),
    onMutate: () => setQuotaError(null),
    onSuccess: async () => {
      form.reset(form.getValues());
      await invalidate();
      toast.success(t("updateSuccess"));
    },
    onError: (error, payload) => {
      if (
        error instanceof ApiError &&
        error.status === 400 &&
        payload.branchQuota !== undefined &&
        payload.branchQuota !== restaurant?.branchQuota
      ) {
        setQuotaError(
          apiErrorMessage(
            error,
            t("branchQuotaBelowBranches", { used: branchesUsed })
          )
        );
      }
      toast.error(apiErrorMessage(error, t("updateError")));
    },
  });

  const buildRiskLines = (payload: UpdateRestaurantRequest): string[] => {
    if (!restaurant) {
      return [];
    }
    const empty = tConfirm("platform-restaurant-edit.empty");
    const lines: string[] = [];
    const check = (
      key: string,
      before: string | number | null | undefined,
      after: string | number | null | undefined
    ) => {
      const a = before === null || before === undefined ? "" : String(before).trim();
      const b = after === null || after === undefined ? "" : String(after).trim();
      if (a !== b) {
        lines.push(
          tConfirm(`platform-restaurant-edit.${key}`, {
            from: a || empty,
            to: b || empty,
          })
        );
      }
    };
    check("slug", restaurant.slug, payload.slug);
    check("country", restaurant.country, payload.country);
    check("currency", restaurant.currency, payload.currency);
    check("timezone", restaurant.timezone, payload.timezone);
    check("taxId", restaurant.taxId, payload.taxId);
    return lines;
  };

  const handleSave = (payload: UpdateRestaurantRequest) => {
    const lines = buildRiskLines(payload);
    if (lines.length === 0) {
      updateMutation.mutate(payload);
      return;
    }
    setRiskLines(lines);
    setConfirmPayload(payload);
  };

  const statusMutation = useMutation({
    mutationFn: (status: "ACTIVE" | "INACTIVE") =>
      adminApi.updateRestaurant(session.accessToken!, restaurantId, { status }),
    onSuccess: async () => {
      await invalidate();
      toast.success(t("statusUpdateSuccess"));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("updateError")));
    },
  });

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-12 w-72" />
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
          <Skeleton className="h-96 w-full rounded-3xl" />
          <Skeleton className="h-64 w-full rounded-3xl" />
        </div>
      </div>
    );
  }

  if (detailQuery.isError || !restaurant) {
    const isNotFound =
      detailQuery.error instanceof ApiError && detailQuery.error.status === 404;

    return (
      <Card variant="plain" className="flex flex-col items-center gap-4 px-6 py-14 text-center">
        <p className="font-medium">
          {isNotFound ? t("notFound") : t("loadError")}
        </p>
        <BackLink label={t("backToList")} />
      </Card>
    );
  }

  const isActive = restaurant.status === "ACTIVE";
  const restaurantBlockers = restaurantAccessBlockers(
    restaurant.status,
    restaurant.branches
  );
  const createdAt = formatAppDateTime(restaurant.createdAt, locale, {
    dateStyle: "long",
  });

  return (
    <div className="space-y-8">
      <ConfirmDialog
        open={confirmPayload !== null}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmPayload(null);
          }
        }}
        tone="warning"
        title={tConfirm("platform-restaurant-edit.title")}
        description={tConfirm("platform-restaurant-edit.description")}
        confirmLabel={tConfirm("platform-restaurant-edit.confirm")}
        isPending={updateMutation.isPending}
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
          try {
            await updateMutation.mutateAsync(confirmPayload);
            setConfirmPayload(null);
          } catch {
            return;
          }
        }}
      />
      <ConfirmDialog
        open={statusConfirmOpen}
        onOpenChange={setStatusConfirmOpen}
        tone={isActive ? "warning" : "primary"}
        title={
          isActive ? t("deactivateConfirmTitle") : t("activateConfirmTitle")
        }
        description={
          isActive
            ? t("deactivateConfirmDescription", { name: restaurant.name })
            : t("activateConfirmDescription", { name: restaurant.name })
        }
        confirmLabel={isActive ? t("deactivate") : t("activate")}
        isPending={statusMutation.isPending}
        impact={
          isActive ? (
            <ul className="list-disc space-y-1 pl-4">
              <li>{t("deactivateImpactStaff")}</li>
              <li>{t("deactivateImpactQr")}</li>
              <li>{t("deactivateImpactBilling")}</li>
            </ul>
          ) : undefined
        }
        onConfirm={async () => {
          try {
            await statusMutation.mutateAsync(isActive ? "INACTIVE" : "ACTIVE");
            setStatusConfirmOpen(false);
          } catch {
            return;
          }
        }}
      />
      <div>
        <BackLink label={t("backToList")} />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-3xl font-bold tracking-tight">
            {restaurant.name}
          </h1>
          <Badge variant={isActive ? "success" : "neutral"}>
            {isActive ? tDirectory("statusActive") : tDirectory("statusInactive")}
          </Badge>
          <ViewAsButton restaurantId={restaurantId} restaurantName={restaurant.name} />
        </div>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {tDirectory("since", { date: createdAt })}
        </p>
        <RestaurantContactCard
          phone={restaurant.contactPhone}
          canEdit={!isReadOnly}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <form
          onSubmit={form.handleSubmit((values) =>
            handleSave({
              name: values.name,
              legalName: values.legalName || null,
              country: values.country,
              taxId: values.taxId.trim() || null,
              contactPhone:
                withDialCode(values.contactPhone, values.country).trim() || null,
              businessActivity: values.businessActivity.trim() || null,
              legalAddress: values.legalAddress.trim() || null,
              legalCommune: values.legalCommune.trim() || null,
              legalCity: values.legalCity.trim() || null,
              economicActivityCode: values.economicActivityCode.trim()
                ? Number(values.economicActivityCode)
                : null,
              slug: values.slug,
              branchQuota: Number(values.branchQuota),
              defaultLanguage: values.defaultLanguage,
              timezone: values.timezone,
              currency: values.currency,
            })
          )}
          className="self-start rounded-3xl border border-border/70 bg-card p-6 shadow-sm sm:p-8"
        >
          <h2 className="text-xl font-semibold">{t("editTitle")}</h2>
          <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
            {t("editDescription")}
          </p>

          <fieldset
            disabled={isReadOnly}
            className="mt-6 grid min-w-0 gap-4 border-0 p-0 md:grid-cols-2"
          >
            <FieldGroup>
              <FieldLabel htmlFor="detail-name">{tBootstrap("name")}</FieldLabel>
              <TextInput id="detail-name" required {...form.register("name")} />
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="detail-legal-name">
                {tBootstrap("legalName")}
              </FieldLabel>
              <TextInput id="detail-legal-name" {...form.register("legalName")} />
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="detail-country">
                {tBootstrap("country")}
              </FieldLabel>
              <CountrySelect id="detail-country" {...form.register("country")} />
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="detail-contact-phone">
                {tBootstrap("contactPhone")}
              </FieldLabel>
              <PhoneInput
                id="detail-contact-phone"
                country={country}
                autoComplete="off"
                maxLength={CONTACT_PHONE_MAX_LENGTH}
                aria-invalid={contactPhoneInvalid}
                {...form.register("contactPhone")}
              />
              {contactPhoneInvalid ? (
                <p role="alert" className="text-xs text-destructive">
                  {tBootstrap("contactPhoneInvalid")}
                </p>
              ) : (
                <FieldHint>{t("contactPhoneHint")}</FieldHint>
              )}
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="detail-tax-id">
                {countryConfig(country).taxIdLabel ?? tBootstrap("taxId")}
              </FieldLabel>
              <TaxIdInput
                id="detail-tax-id"
                country={country}
                aria-invalid={rutInvalid}
                {...form.register("taxId")}
              />
              {rutInvalid ? (
                <p role="alert" className="text-xs text-destructive">
                  {tTax("rutInvalid")}
                </p>
              ) : null}
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="detail-business-activity">
                {t("businessActivity")}
              </FieldLabel>
              <TextInput
                id="detail-business-activity"
                {...form.register("businessActivity")}
              />
            </FieldGroup>

            <FieldGroup className="md:col-span-2">
              <FieldLabel htmlFor="detail-legal-address">
                {t("legalAddress")}
              </FieldLabel>
              <TextInput
                id="detail-legal-address"
                {...form.register("legalAddress")}
              />
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="detail-legal-commune">
                {tTax("legalCommune")}
              </FieldLabel>
              <TextInput
                id="detail-legal-commune"
                {...form.register("legalCommune")}
              />
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="detail-legal-city">
                {tTax("legalCity")}
              </FieldLabel>
              <TextInput id="detail-legal-city" {...form.register("legalCity")} />
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="detail-acteco">
                {tTax("economicActivityCode")}
              </FieldLabel>
              <TextInput
                id="detail-acteco"
                inputMode="numeric"
                placeholder="561000"
                aria-invalid={actecoInvalid}
                {...form.register("economicActivityCode")}
              />
              {actecoInvalid ? (
                <p role="alert" className="text-xs text-destructive">
                  {tTax("economicActivityCodeInvalid")}
                </p>
              ) : null}
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="detail-slug">{t("slug")}</FieldLabel>
              <TextInput id="detail-slug" required {...form.register("slug")} />
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="detail-branch-quota">
                {t("branchQuota")}
              </FieldLabel>
              <TextInput
                id="detail-branch-quota"
                type="number"
                min={1}
                required
                aria-invalid={quotaBelowBranches || quotaError !== null}
                {...form.register("branchQuota", {
                  valueAsNumber: true,
                  onChange: () => setQuotaError(null),
                })}
              />
              {quotaBelowBranches || quotaError ? (
                <p role="alert" className="text-xs text-destructive">
                  {quotaBelowBranches
                    ? t("branchQuotaBelowBranches", { used: branchesUsed })
                    : quotaError}
                </p>
              ) : (
                <FieldHint
                  className={
                    branchesUsed >= restaurant.branchQuota
                      ? "font-medium text-destructive"
                      : undefined
                  }
                >
                  {t(
                    branchesUsed >= restaurant.branchQuota
                      ? "branchQuotaFull"
                      : "branchQuotaUsage",
                    { used: branchesUsed, quota: restaurant.branchQuota }
                  )}
                </FieldHint>
              )}
            </FieldGroup>

            {typeof restaurant.platformFeeBps === "number" &&
            restaurant.platformFeeNextMonth ? (
              <PlatformFeeField
                accessToken={session.accessToken ?? ""}
                restaurantId={restaurantId}
                feeBps={restaurant.platformFeeBps}
                nextMonth={restaurant.platformFeeNextMonth}
                scheduledBps={restaurant.platformFeeScheduledBps ?? null}
                readOnly={isReadOnly}
                onSaved={() =>
                  void queryClient.invalidateQueries({
                    queryKey: ["admin", "restaurants"],
                  })
                }
              />
            ) : null}

            <FieldGroup>
              <FieldLabel htmlFor="detail-language">
                {tBootstrap("language")}
              </FieldLabel>
              <SelectInput
                id="detail-language"
                {...form.register("defaultLanguage")}
              >
                <option value="es">{tBootstrap("languageEs")}</option>
                <option value="en">{tBootstrap("languageEn")}</option>
              </SelectInput>
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="detail-currency">
                {tBootstrap("currency")}
              </FieldLabel>
              <SelectInput id="detail-currency" {...form.register("currency")}>
                {CURRENCY_OPTIONS.map((code) => (
                  <option key={code} value={code}>
                    {code} · {tBootstrap(`currencies.${code}`)}
                  </option>
                ))}
              </SelectInput>
            </FieldGroup>

            <FieldGroup className="md:col-span-2">
              <FieldLabel htmlFor="detail-timezone">
                {tBootstrap("timezone")}
              </FieldLabel>
              <SelectInput id="detail-timezone" {...form.register("timezone")}>
                {TIMEZONE_OPTIONS.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone.replaceAll("_", " ")}
                  </option>
                ))}
              </SelectInput>
            </FieldGroup>
          </fieldset>

          {isReadOnly ? (
            <InlineAlert tone="info" className="mt-7">
              {t("supportReadOnly")}
            </InlineAlert>
          ) : (
            <Button
              type="submit"
              size="lg"
              className="mt-7 w-full sm:w-auto"
              disabled={
                updateMutation.isPending ||
                !form.formState.isDirty ||
                rutInvalid ||
                contactPhoneInvalid ||
                actecoInvalid ||
                quotaBelowBranches
              }
            >
              {updateMutation.isPending ? (
                <>
                  <Spinner />
                  {t("saving")}
                </>
              ) : (
                t("save")
              )}
            </Button>
          )}
        </form>

        <div className="space-y-6">
          <Card variant="plain" as="section" className="p-6">
            <h2 className="text-lg font-semibold">{t("loginUrlTitle")}</h2>
            <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
              {t("loginUrlDescription")}
            </p>
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-border/70 bg-background/60 px-4 py-3">
              <p className="min-w-0 flex-1 truncate text-sm">{loginUrl}</p>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                className="size-11 pointer-fine:sm:size-8"
                aria-label={t("copyLoginUrl")}
                onClick={copyLoginUrl}
              >
                <Copy className="size-4" />
              </Button>
            </div>
            {adminEmails.length > 0 ? (
              <dl className="mt-4 text-sm">
                <dt className="text-muted-foreground">{t("adminAccounts")}</dt>
                {adminEmails.map((email) => (
                  <dd key={email} className="font-medium break-all">
                    {email}
                  </dd>
                ))}
              </dl>
            ) : null}
          </Card>

          <Card variant="plain" as="section" className="p-6">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <Power className="size-5" />
              </span>
              <h2 className="text-lg font-semibold">{t("statusCardTitle")}</h2>
            </div>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {isActive
                ? t("statusActiveDescription")
                : t("statusInactiveDescription")}
            </p>
            {isReadOnly ? null : (
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="mt-5 w-full rounded-full"
                disabled={statusMutation.isPending}
                onClick={() => setStatusConfirmOpen(true)}
              >
                {statusMutation.isPending ? (
                  <Spinner />
                ) : isActive ? (
                  t("deactivate")
                ) : (
                  t("activate")
                )}
              </Button>
            )}
          </Card>

          <Card variant="plain" as="section" className="p-6">
            <h2 className="text-lg font-semibold">{t("branchesTitle")}</h2>
            {restaurant.branches.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                {t("branchesEmpty")}
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {restaurant.branches.map((branch) => (
                  <li
                    key={branch.branchId}
                    className="flex items-center gap-3 rounded-2xl border border-border/70 bg-background/60 px-4 py-3"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                      <MapPin className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{branch.name}</p>
                      {branch.address ? (
                        <p className="truncate text-xs text-muted-foreground">
                          {branch.address}
                        </p>
                      ) : null}
                    </div>
                    <Badge variant={branch.status === "ACTIVE" ? "success" : "neutral"}>
                      {branch.status === "ACTIVE"
                        ? tDirectory("statusActive")
                        : tDirectory("statusInactive")}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <RestaurantAttentionCard
          accessToken={session.accessToken ?? ""}
          restaurantId={restaurantId}
        />
        <RestaurantActivityCard
          accessToken={session.accessToken ?? ""}
          restaurantId={restaurantId}
        />
        <RestaurantFeeCard
          accessToken={session.accessToken ?? ""}
          restaurantId={restaurantId}
          currency={restaurant.currency}
        />
      </div>

      <Card variant="plain" as="section" className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-semibold">{t("membersTitle")}</h2>
            <Badge variant="secondary">
              {t("membersCount", { count: restaurant.staff.length })}
            </Badge>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={t("refreshAria")}
            disabled={detailQuery.isFetching}
            onClick={() => void detailQuery.refetch()}
          >
            <RefreshCw
              className={detailQuery.isFetching ? "animate-spin" : undefined}
              aria-hidden="true"
            />
            {t("refresh")}
          </Button>
        </div>

        {restaurantBlockers.length > 0 ? (
          <InlineAlert tone="warning" className="mt-4">
            <p className="font-medium">{t("access.restaurantBlockedTitle")}</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              {restaurantBlockers.map((blocker) => (
                <li key={blocker}>{t(`access.restaurantBlockers.${blocker}`)}</li>
              ))}
            </ul>
          </InlineAlert>
        ) : null}

        {restaurant.staff.length === 0 ? (
          <EmptyState description={t("membersEmpty")} className="mt-4 px-4 py-8" />
        ) : (
          <ul className="mt-6 grid gap-4 lg:grid-cols-2">
            {restaurant.staff.map((member) => (
              <RestaurantMemberCard
                key={member.staffUserId}
                restaurantId={restaurantId}
                member={member}
                branches={restaurant.branches}
              />
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function BackLink({ label }: { label: string }) {
  return (
    <Link
      href="/admin/restaurants"
      className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm pointer-fine:min-h-0 font-medium text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="size-4" />
      {label}
    </Link>
  );
}
