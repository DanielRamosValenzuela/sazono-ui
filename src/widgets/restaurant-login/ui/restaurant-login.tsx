"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Capacitor } from "@capacitor/core";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authApi } from "@/shared/api/auth-api";
import { ApiError } from "@/shared/api/http-client";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LocaleSwitcher } from "@/shared/ui/locale-switcher";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import type {
  AuthenticatedProfile,
  AuthResponse,
  LoginRequest,
  RestaurantBySlug,
} from "@/shared/types/auth";
import { cn } from "@/lib/utils";
import { Link, useRouter } from "@/i18n/navigation";
import { rememberRestaurantSlug } from "@/features/admin-session/model/last-restaurant";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { RestaurantLoginScreen } from "@/widgets/admin-shell/ui/restaurant-login-screen";
import {
  getPinLoginCandidate,
  savePinLoginCandidate,
  type PinLoginCandidate,
} from "@/features/pin-login/model/pin-login-preferences";
import { PinPadScreen } from "@/features/pin-login/ui/pin-pad-screen";
import { SetupPinScreen } from "@/features/pin-login/ui/setup-pin-screen";

type RestaurantLoginProps = {
  slug: string;
  initialRestaurant?: RestaurantBySlug;
};

const DEFAULT_PIN_LOCK_SECONDS = 15 * 60;

type LoginMode = "password" | "pin-login" | "setup-pin";

function postLoginPath(user: AuthenticatedProfile) {
  return user.profileType === "staff" && user.branchRoles.length === 0
    ? "/admin"
    : "/staff";
}

export function RestaurantLogin({
  slug,
  initialRestaurant,
}: RestaurantLoginProps) {
  const t = useTranslations("RestaurantLoginScreen");
  const tShell = useTranslations("AdminShell");
  const tPin = useTranslations("PinLogin");
  const router = useRouter();
  const session = useAdminSession();

  const [mode, setMode] = useState<LoginMode>("password");
  const [candidate, setCandidate] = useState<PinLoginCandidate | null>(null);
  const [pinLoginError, setPinLoginError] = useState<string | null>(null);
  const [pinLockedUntil, setPinLockedUntil] = useState<number | null>(null);
  const [pendingAuthResponse, setPendingAuthResponse] =
    useState<AuthResponse | null>(null);

  const restaurantQuery = useQuery({
    queryKey: ["restaurant-by-slug", slug],
    queryFn: () => authApi.getRestaurantBySlug(slug),
    initialData: initialRestaurant,
    retry: (failureCount, error) =>
      !(error instanceof ApiError && error.status === 404) && failureCount < 1,
  });

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    let cancelled = false;

    void getPinLoginCandidate().then((stored) => {
      if (cancelled || !stored) {
        return;
      }

      if (stored.restaurantSlug === slug && stored.hasPin) {
        setCandidate(stored);
        setMode("pin-login");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const loginMutation = useMutation({
    mutationFn: (values: LoginRequest) => authApi.login(values),
    onSuccess: async (response) => {
      rememberRestaurantSlug(slug);
      if (!Capacitor.isNativePlatform()) {
        session.setSession(response);
        toast.success(tShell("loginSuccess"));
        router.push(postLoginPath(response.user));
        return;
      }

      const stored = await getPinLoginCandidate();
      const nextCandidate: PinLoginCandidate = {
        staffUserId: response.user.profileId,
        restaurantSlug: slug,
        firstName: response.user.firstName,
        hasPin:
          stored?.staffUserId === response.user.profileId
            ? stored.hasPin
            : false,
      };

      await savePinLoginCandidate(nextCandidate);
      session.setSession(response);

      if (nextCandidate.hasPin) {
        toast.success(tShell("loginSuccess"));
        router.push(postLoginPath(response.user));
        return;
      }

      setCandidate(nextCandidate);
      setPendingAuthResponse(response);
      setMode("setup-pin");
    },
  });

  const pinLoginMutation = useMutation({
    mutationFn: (pin: string) => {
      if (!candidate) {
        return Promise.reject(new Error("No hay un staffUserId recordado."));
      }

      return authApi.pinLogin(candidate.staffUserId, pin);
    },
    onSuccess: (response) => {
      setPinLoginError(null);
      setPinLockedUntil(null);
      rememberRestaurantSlug(slug);
      session.setSession(response);
      toast.success(tShell("loginSuccess"));
      router.push(postLoginPath(response.user));
    },
    onError: (error) => {
      const details =
        error instanceof ApiError &&
        typeof error.details === "object" &&
        error.details !== null
          ? (error.details as {
              attemptsRemaining?: unknown;
              retryAfterSeconds?: unknown;
            })
          : null;

      if (
        error instanceof ApiError &&
        (error.code === "PIN_LOCKED" ||
          error.status === 429 ||
          (!error.code && /bloqueado/i.test(error.message)))
      ) {
        const seconds =
          typeof details?.retryAfterSeconds === "number"
            ? details.retryAfterSeconds
            : (error.retryAfter ?? DEFAULT_PIN_LOCK_SECONDS);

        setPinLoginError(null);
        setPinLockedUntil(Date.now() + seconds * 1000);
        return;
      }

      if (error instanceof ApiError && error.code === "PIN_INVALID") {
        setPinLoginError(
          typeof details?.attemptsRemaining === "number"
            ? tPin("invalidAttempts", { count: details.attemptsRemaining })
            : tPin("invalid")
        );
        return;
      }

      setPinLoginError(
        apiErrorMessage(error, tPin("invalid"), { credentials: true })
      );
    },
  });

  const setPinMutation = useMutation({
    mutationFn: (pin: string) => {
      if (!pendingAuthResponse) {
        return Promise.reject(new Error("No hay una sesion pendiente."));
      }

      return authApi.setPin(pin, pendingAuthResponse.accessToken);
    },
    onSuccess: async () => {
      if (candidate) {
        await savePinLoginCandidate({ ...candidate, hasPin: true });
      }

      toast.success(t("pinSetupSuccess"));
      router.push(
        pendingAuthResponse ? postLoginPath(pendingAuthResponse.user) : "/staff"
      );
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, tShell("loginError")));
    },
  });

  useEffect(() => {
    if (
      session.accessToken &&
      session.user?.profileType === "staff" &&
      mode !== "setup-pin"
    ) {
      router.replace(postLoginPath(session.user));
    }
  }, [router, session.accessToken, session.user, mode]);

  if (restaurantQuery.isLoading) {
    return (
      <main id="main-content" tabIndex={-1} className="flex min-h-screen items-center justify-center px-6">
        <div className="w-full max-w-md space-y-4">
          <Skeleton className="mx-auto h-14 w-14 rounded-2xl" />
          <Skeleton className="mx-auto h-8 w-64" />
          <Skeleton className="h-64 w-full rounded-3xl" />
        </div>
      </main>
    );
  }

  if (
    restaurantQuery.isError ||
    !restaurantQuery.data ||
    !restaurantQuery.data.isActive
  ) {
    const notFound =
      restaurantQuery.error instanceof ApiError &&
      restaurantQuery.error.status === 404;
    const loadFailed = restaurantQuery.isError && !notFound;

    return (
      <main id="main-content" tabIndex={-1} className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <div className="flex items-center justify-end gap-2 self-end px-6">
          <LocaleSwitcher />
          <ThemeToggle />
        </div>
        <div role={loadFailed ? "alert" : undefined}>
          <h1 className="mt-4 font-heading text-2xl font-bold">
            {loadFailed
              ? t("loadErrorTitle")
              : notFound
                ? t("notFoundTitle")
                : t("inactiveTitle")}
          </h1>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            {loadFailed
              ? t("loadErrorDescription")
              : notFound
                ? t("notFoundDescription")
                : t("inactiveDescription")}
          </p>
        </div>
        {loadFailed ? (
          <Button
            className="mt-6 h-11 rounded-full px-6"
            disabled={restaurantQuery.isFetching}
            onClick={() => void restaurantQuery.refetch()}
          >
            {t("retry")}
          </Button>
        ) : null}
        {notFound ? (
          <Link
            href="/ingresar"
            className={cn(buttonVariants({ size: "lg" }), "mt-6 h-11 rounded-full")}
          >
            {t("findRestaurant")}
          </Link>
        ) : null}
      </main>
    );
  }

  if (mode === "pin-login" && candidate) {
    return (
      <PinPadScreen
        firstName={candidate.firstName}
        isPending={pinLoginMutation.isPending}
        errorMessage={pinLoginError}
        lockedUntil={pinLockedUntil}
        onClearError={() => setPinLoginError(null)}
        onSubmit={(pin) => pinLoginMutation.mutate(pin)}
        onUsePassword={() => {
          setPinLoginError(null);
          setMode("password");
        }}
      />
    );
  }

  if (mode === "setup-pin" && candidate) {
    return (
      <SetupPinScreen
        firstName={candidate.firstName}
        isPending={setPinMutation.isPending}
        onSubmit={(pin) => setPinMutation.mutate(pin)}
        onSkip={() =>
          router.push(
            pendingAuthResponse ? postLoginPath(pendingAuthResponse.user) : "/staff"
          )
        }
      />
    );
  }

  return (
    <RestaurantLoginScreen
      restaurantName={restaurantQuery.data.name}
      restaurantSlug={slug}
      isPending={loginMutation.isPending}
      errorMessage={
        loginMutation.isError
          ? apiErrorMessage(loginMutation.error, tShell("loginError"), { credentials: true })
          : null
      }
      onSubmit={(values) => loginMutation.mutate(values)}
    />
  );
}
