"use client";

import {
  Suspense,
  useEffect,
  useState,
  type PropsWithChildren,
  type ReactNode,
} from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  BarChart3,
  BookOpenText,
  ChefHat,
  CreditCard,
  Flame,
  Inbox,
  Layers,
  LayoutDashboard,
  LogOut,
  MapPin,
  ClipboardList,
  Menu,
  FileText,
  Hash,
  KeyRound,
  Printer,
  SlidersHorizontal,
  Smartphone,
  TriangleAlert,
  Receipt,
  ScrollText,
  ShieldCheck,
  X,
  Store,
  UtensilsCrossed,
  Users,
  Wallet,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { CheckboxRow } from "@/shared/ui/form-controls";
import { authApi } from "@/shared/api/auth-api";
import { LocaleSwitcher } from "@/shared/ui/locale-switcher";
import { OnlineStatusBanner } from "@/shared/ui/online-status-banner";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import type { LoginRequest } from "@/shared/types/auth";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { useAndroidBackButton } from "@/features/android-back/model/use-android-back-button";
import {
  getLastRestaurantSlug,
  restaurantLoginHref,
} from "@/features/admin-session/model/last-restaurant";
import { ChangePasswordDialog } from "@/features/admin-session/ui/change-password-dialog";
import { ChangePinDialog } from "@/features/admin-session/ui/change-pin-dialog";
import { useBranchAttention } from "@/features/branch-attention/model/use-branch-attention";
import {
  ATTENTION_PANEL_ID,
  OPEN_ATTENTION_EVENT,
} from "@/features/branch-attention/model/attention-panel-target";
import { useRememberedBranch } from "@/shared/lib/use-remembered-branch";
import { useSessionExpiryWatcher } from "@/features/admin-session/model/use-session-expiry-watcher";
import { usePushRegistration } from "@/features/push-notifications/model/use-push-registration";
import { useBranchPulse } from "@/features/staff-alerts/model/use-branch-pulse";
import { AlertsBell } from "@/features/staff-alerts/ui/alerts-bell";
import { HelpLauncher } from "@/features/help/ui/help-launcher";
import { useViewAsMeta } from "@/shared/lib/use-view-as";
import { viewAsInfoFromMeta } from "@/shared/lib/view-as";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useRoleLabel } from "@/shared/lib/role-label";
import { isProfilePending } from "../lib/is-profile-pending";
import { platformNavFor } from "../lib/platform-nav";
import { AdminShellLoading } from "./admin-shell-loading";
import { ViewAsBanner, ViewAsEndGate } from "./lazy-view-as";
import { PlatformLoginScreen } from "./platform-login-screen";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { SupportHelp } from "./support-help";
import { AppUpdateRequired } from "@/features/app-update/ui/app-update-required";
import { useAppUpdateGate } from "@/features/app-update/model/use-app-update-gate";

type NavItem = {
  href: string;
  labelKey: string;
  icon: ReactNode;
  exact?: boolean;
  attentionCount?: number;
};

const PLATFORM_NAV_ICONS: Record<string, ReactNode> = {
  navOverview: <LayoutDashboard className="size-4" />,
  navRestaurants: <Store className="size-4" />,
  navLeads: <Inbox className="size-4" />,
  navBilling: <Receipt className="size-4" />,
  navSettings: <SlidersHorizontal className="size-4" />,
  navSystem: <Activity className="size-4" />,
  navPlatformTeam: <ShieldCheck className="size-4" />,
};

type AdminShellProps = PropsWithChildren<{
  area: "platform" | "staff";
}>;

export function AdminShell({ children, area }: AdminShellProps) {
  const t = useTranslations("AdminShell");
  const roleLabels = useRoleLabel();
  const tShared = useTranslations("Shared");
  const tStaffLoginRequired = useTranslations("StaffLoginRequired");
  const tViewAs = useTranslations("ViewAs.banner");
  const session = useAdminSession();
  const viewAsMeta = useViewAsMeta();
  const queryClient = useQueryClient();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [logoutEverywhere, setLogoutEverywhere] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [changePinOpen, setChangePinOpen] = useState(false);
  const tLogout = useTranslations("ConfirmActions.staff.staff-logout");
  const router = useRouter();
  const pathname = usePathname();
  const attentionBranchIds = Array.from(
    new Map(
      session.supervisorBranches.map((branch) => [branch.branchId, branch])
    ).values()
  )
    .sort((left, right) => left.branchName.localeCompare(right.branchName))
    .map((branch) => branch.branchId);
  const [attentionBranchId] = useRememberedBranch(attentionBranchIds);
  const { total: attentionTotal } = useBranchAttention({
    token: session.accessToken ?? null,
    branchId: attentionBranchId || null,
    enabled:
      session.isClientReady &&
      !session.isPlatformAdmin &&
      session.canViewFullReports,
  });
  usePushRegistration();
  useBranchPulse({
    enabled:
      area === "staff" &&
      (pathname === "/staff" || pathname === "/staff/kitchen"),
  });
  useAndroidBackButton();
  useSessionExpiryWatcher();
  const updateGate = useAppUpdateGate();

  useEffect(() => {
    if (area !== "staff") {
      return;
    }
    const root = document.documentElement;
    root.style.overscrollBehaviorY = "contain";
    return () => {
      root.style.overscrollBehaviorY = "";
    };
  }, [area]);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setMenuOpen(false);
      }
    };
    query.addEventListener("change", closeOnDesktop);
    return () => query.removeEventListener("change", closeOnDesktop);
  }, []);

  const loginMutation = useMutation({
    mutationFn: (values: LoginRequest) => authApi.login(values),
    onSuccess: (response) => {
      session.setSession(response);
      toast.success(t("loginSuccess"));
    },
  });

  const redirectToFirstBranch =
    area === "staff" && session.isClientReady && session.hasNoBranchRoles;

  useEffect(() => {
    if (redirectToFirstBranch) {
      router.replace("/admin");
    }
  }, [redirectToFirstBranch, router]);

  if (updateGate.required && updateGate.version) {
    return (
      <AppUpdateRequired
        version={updateGate.version}
        config={updateGate.config}
        isRechecking={updateGate.isRechecking}
        rechecked={updateGate.rechecked}
        onRecheck={updateGate.recheck}
      />
    );
  }

  if (!session.isClientReady || redirectToFirstBranch || isProfilePending(session)) {
    return <AdminShellLoading />;
  }

  if (viewAsMeta?.endedAt) {
    return (
      <Suspense fallback={<AdminShellLoading />}>
        <ViewAsEndGate meta={viewAsMeta} />
      </Suspense>
    );
  }

  if (!session.accessToken || !session.user) {
    if (area === "platform") {
      return (
        <PlatformLoginScreen
          isPending={loginMutation.isPending}
          errorMessage={
            loginMutation.isError
              ? apiErrorMessage(loginMutation.error, t("loginError"), { credentials: true })
              : null
          }
          onSubmit={(values) => loginMutation.mutate(values)}
        />
      );
    }

    return (
      <main id="main-content" tabIndex={-1} className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <ChefHat className="size-10 text-muted-foreground" />
        <h1 className="mt-4 font-heading text-2xl font-bold">
          {tStaffLoginRequired("title")}
        </h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          {tStaffLoginRequired("description")}
        </p>
        <Link
          href={restaurantLoginHref(getLastRestaurantSlug())}
          className={cn(buttonVariants({ size: "lg" }), "mt-6 rounded-full")}
        >
          {tStaffLoginRequired("cta")}
        </Link>
      </main>
    );
  }

  const user = session.user;
  const viewAs = user.viewAs ?? viewAsInfoFromMeta(viewAsMeta);
  const logoutLabel = viewAs ? tViewAs("exit") : t("logout");
  const openUnlessViewAs = (open: () => void) =>
    viewAs ? toast.info(t("viewAsReadOnly")) : open();
  const requestLogout = () =>
    viewAs
      ? void import("@/features/view-as/model/exit-view-as").then((module) =>
          module.exitViewAs(queryClient)
        )
      : setLogoutOpen(true);

  const adminNav: NavItem[] = session.isPlatformAdmin
    ? platformNavFor(session.isPlatformOwner).map((entry) => ({
        href: entry.href,
        labelKey: entry.labelKey,
        exact: entry.exact,
        icon: PLATFORM_NAV_ICONS[entry.labelKey],
      }))
    : session.isRestaurantAdmin
      ? [
          {
            href: "/admin",
            labelKey: "navOverview",
            icon: <LayoutDashboard className="size-4" />,
            exact: true,
            attentionCount: attentionTotal,
          },
          ...(session.selectableAdminBranches.length >= 2
            ? [
                {
                  href: "/admin/consolidated",
                  labelKey: "navConsolidated",
                  icon: <Layers className="size-4" />,
                },
              ]
            : []),
          {
            href: "/admin/team",
            labelKey: "navTeam",
            icon: <Users className="size-4" />,
          },
          {
            href: "/admin/branches",
            labelKey: "navBranches",
            icon: <MapPin className="size-4" />,
          },
          {
            href: "/admin/payments",
            labelKey: "navPayments",
            icon: <CreditCard className="size-4" />,
          },
          {
            href: "/admin/invoicing",
            labelKey: "navInvoicing",
            icon: <FileText className="size-4" />,
          },
          {
            href: "/admin/impresion",
            labelKey: "navPrinting",
            icon: <Printer className="size-4" />,
          },
          {
            href: "/admin/terminales",
            labelKey: "navTerminals",
            icon: <Smartphone className="size-4" />,
          },
          {
            href: "/admin/actividad",
            labelKey: "navActivity",
            icon: <ScrollText className="size-4" />,
          },
        ]
      : session.canViewFullReports
        ? [
            {
              href: "/admin",
              labelKey: "navOverview",
              icon: <LayoutDashboard className="size-4" />,
              exact: true,
              attentionCount: attentionTotal,
            },
          ]
        : [];

  const operationsNav: NavItem[] =
    user.profileType === "staff"
      ? [
          ...(session.canAccessFloor
            ? [
                {
                  href: "/staff",
                  labelKey: "navTables",
                  icon: <UtensilsCrossed className="size-4" />,
                  exact: true,
                },
              ]
            : []),
          ...(session.canAccessMenuStudio
            ? [
                {
                  href: "/staff/menu",
                  labelKey: "navMenu",
                  icon: <BookOpenText className="size-4" />,
                },
              ]
            : []),
          ...(session.canAccessKitchen
            ? [
                {
                  href: "/staff/kitchen",
                  labelKey: "navKitchen",
                  icon: <Flame className="size-4" />,
                },
              ]
            : []),
          ...(session.canAccessReports
            ? [
                {
                  href: "/staff/caja",
                  labelKey: "navCash",
                  icon: <Wallet className="size-4" />,
                },
              ]
            : []),
          ...(session.canAccessReports
            ? [
                {
                  href: "/admin/reports",
                  labelKey: session.canViewFullReports ? "navReports" : "navCashbox",
                  icon: session.canViewFullReports ? (
                    <BarChart3 className="size-4" />
                  ) : (
                    <ClipboardList className="size-4" />
                  ),
                },
              ]
            : []),
        ]
      : [];

  const collapseToHeader = adminNav.length === 0 && operationsNav.length <= 1;

  const openAttention = () => {
    if (pathname === "/admin") {
      window.dispatchEvent(new Event(OPEN_ATTENTION_EVENT));
      return;
    }
    router.push(`/admin#${ATTENTION_PANEL_ID}`);
  };

  const handleLogout = async () => {
    const wasStaff = user.profileType === "staff";
    if (logoutEverywhere) {
      try {
        await session.logoutEverywhere();
      } catch (error) {
        toast.error(apiErrorMessage(error, t("logoutEverywhereError")));
        return;
      }
    } else {
      session.logout();
    }
    setLogoutOpen(false);
    setLogoutEverywhere(false);
    toast.success(t("logoutSuccess"));
    if (wasStaff) {
      router.replace(restaurantLoginHref(getLastRestaurantSlug()));
    }
  };

  const primaryRole = session.isPlatformAdmin
    ? roleLabels.label(session.isPlatformSupport ? "PLATFORM_SUPPORT" : "PLATFORM_ADMIN")
    : user.branchRoles.length > 0
      ? roleLabels.labels(user.branchRoles.map((branchRole) => branchRole.role))
      : t("noRoleYet");

  return (
    <div
      className={`${
        collapseToHeader
          ? "min-h-screen"
          : "min-h-screen lg:grid lg:grid-cols-[264px_minmax(0,1fr)]"
      }${
        area === "staff"
          ? " select-none [-webkit-touch-callout:none] [&_input]:select-text [&_textarea]:select-text"
          : ""
      }`}
    >
      {!collapseToHeader ? (
        <aside className="sticky top-0 hidden h-screen flex-col border-r border-sidebar-border bg-sidebar pt-[var(--safe-top)] lg:flex">
          <div className="flex items-center gap-3 px-6 pt-7 pb-6">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <ChefHat className="size-5" />
            </div>
            <div>
              <p className="font-heading text-lg leading-none font-bold">Sazono</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {session.isPlatformAdmin ? t("platformSubtitle") : t("restaurantSubtitle")}
              </p>
            </div>
          </div>

          <nav aria-label={tShared("navMain")} className="flex flex-1 flex-col gap-6 overflow-y-auto px-4 pb-4">
            {adminNav.length > 0 ? (
              <NavSection title={t("sectionAdmin")} items={adminNav} t={t} />
            ) : null}
            {operationsNav.length > 0 ? (
              <NavSection
                title={t("sectionOperations")}
                items={operationsNav}
                t={t}
              />
            ) : null}
          </nav>

          <div className="border-t border-sidebar-border p-4">
            <SupportHelp className="mb-2" />
            <div className="flex items-center gap-3 rounded-2xl px-2 py-2">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground uppercase">
                {user.firstName.charAt(0)}
                {user.lastName.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {user.firstName} {user.lastName}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {primaryRole}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("changePassword")}
                onClick={() => openUnlessViewAs(() => setChangePasswordOpen(true))}
              >
                <KeyRound className="size-4" />
              </Button>
              {user.profileType === "staff" ? (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("changePin")}
                  onClick={() => openUnlessViewAs(() => setChangePinOpen(true))}
                >
                  <Hash className="size-4" />
                </Button>
              ) : null}
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={logoutLabel}
                onClick={requestLogout}
              >
                <LogOut className="size-4" />
              </Button>
            </div>
          </div>
        </aside>
      ) : null}

      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 pt-[var(--safe-top)] backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pr-[max(1rem,var(--safe-right))] pl-[max(1rem,var(--safe-left))] py-3 sm:px-6">
            <div
              className={
                collapseToHeader ? "flex items-center gap-3" : "flex items-center gap-3 lg:hidden"
              }
            >
              <Button
                variant="ghost"
                size="icon"
                className="size-11 lg:hidden"
                aria-label={t("openMenu")}
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(true)}
              >
                <Menu className="size-5" />
              </Button>
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <ChefHat className="size-4" />
              </div>
              <div>
                <p className="font-heading text-base font-bold">Sazono</p>
                {collapseToHeader ? (
                  <p className="hidden text-xs text-muted-foreground lg:block">
                    {session.isPlatformAdmin ? t("platformSubtitle") : t("restaurantSubtitle")}
                  </p>
                ) : null}
              </div>
            </div>
            {!collapseToHeader ? <div className="hidden lg:block" /> : null}
            <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {attentionTotal > 0 ? (
              <Button
                variant="outline"
                className="h-11 gap-1.5 rounded-full border-warning/40 bg-warning/10 px-3 lg:hidden"
                aria-label={t("attentionSummary", { count: attentionTotal })}
                onClick={openAttention}
              >
                <TriangleAlert className="size-4 text-warning" aria-hidden="true" />
                <span className="text-sm font-semibold tabular-nums">
                  {attentionTotal}
                </span>
              </Button>
            ) : null}
            <AlertsBell />
            <HelpLauncher user={user} />
            <div
              className={
                "hidden flex-wrap items-center justify-end gap-2 lg:flex"
              }
            >
              <LocaleSwitcher />
              <ThemeToggle />
              {collapseToHeader ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openUnlessViewAs(() => setChangePasswordOpen(true))}
                >
                  <KeyRound className="size-4" />
                  {t("changePassword")}
                </Button>
              ) : null}
              {collapseToHeader && user.profileType === "staff" ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openUnlessViewAs(() => setChangePinOpen(true))}
                >
                  <Hash className="size-4" />
                  {t("changePin")}
                </Button>
              ) : null}
              {collapseToHeader ? (
                <Button variant="outline" size="sm" onClick={requestLogout}>
                  <LogOut className="size-4" />
                  {logoutLabel}
                </Button>
              ) : null}
            </div>
            </div>
          </div>
          <OnlineStatusBanner />
          {viewAs ? (
            <Suspense fallback={null}>
              <ViewAsBanner viewAs={viewAs} />
            </Suspense>
          ) : null}
        </header>

        <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
            <DialogContent
              showCloseButton={false}
              className="top-0 left-0 flex h-dvh max-h-none w-[min(20rem,85vw)] max-w-none translate-x-0 translate-y-0 flex-col gap-6 rounded-none rounded-r-2xl p-4 pt-[max(1rem,var(--safe-top))] pb-[max(1rem,var(--safe-bottom))] pl-[max(1rem,var(--safe-left))] data-[ending-style]:-translate-x-full data-[ending-style]:scale-100 data-[starting-style]:-translate-x-full data-[starting-style]:scale-100 lg:hidden"
            >
              <div className="flex items-center justify-between gap-2">
                <DialogTitle className="text-lg">{t("menuTitle")}</DialogTitle>
                <DialogClose
                  aria-label={t("closeMenu")}
                  className={buttonVariants({
                    variant: "ghost",
                    size: "icon",
                    className: "size-11",
                  })}
                >
                  <X className="size-5" />
                </DialogClose>
              </div>
              <nav aria-label={tShared("navMain")} className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto">
                {adminNav.length > 0 ? (
                  <NavSection
                    title={t("sectionAdmin")}
                    items={adminNav}
                    t={t}
                    onNavigate={() => setMenuOpen(false)}
                  />
                ) : null}
                {operationsNav.length > 0 ? (
                  <NavSection
                    title={t("sectionOperations")}
                    items={operationsNav}
                    t={t}
                    onNavigate={() => setMenuOpen(false)}
                  />
                ) : null}
              </nav>
              <SupportHelp className="-mt-3" />
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <LocaleSwitcher />
                <ThemeToggle className="size-11" />
              </div>
              <Button
                variant="outline"
                className="h-11"
                onClick={() => {
                  setMenuOpen(false);
                  openUnlessViewAs(() => setChangePasswordOpen(true));
                }}
              >
                <KeyRound className="size-4" />
                {t("changePassword")}
              </Button>
              {user.profileType === "staff" ? (
                <Button
                  variant="outline"
                  className="h-11"
                  onClick={() => {
                    setMenuOpen(false);
                    openUnlessViewAs(() => setChangePinOpen(true));
                  }}
                >
                  <Hash className="size-4" />
                  {t("changePin")}
                </Button>
              ) : null}
              <div className="flex shrink-0 items-center gap-3 border-t border-border pt-4">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground uppercase">
                  {user.firstName.charAt(0)}
                  {user.lastName.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{primaryRole}</p>
                </div>
                <Button
                  variant="outline"
                  className="h-11"
                  onClick={() => {
                    setMenuOpen(false);
                    requestLogout();
                  }}
                >
                  <LogOut className="size-4" />
                  {logoutLabel}
                </Button>
              </div>
            </DialogContent>
        </Dialog>

        <main id="main-content" tabIndex={-1} className="mx-auto w-full min-w-0 max-w-6xl flex-1 overflow-x-clip pr-[max(1rem,var(--safe-right))] pl-[max(1rem,var(--safe-left))] py-8 pb-[max(2rem,var(--safe-bottom))] sm:px-6 lg:px-10">
          {session.userError ? (
            <InlineAlert className="mb-6 rounded-2xl px-4 py-3 text-sm">
              {t("refreshError")}
            </InlineAlert>
          ) : null}
          {children}
        </main>
      </div>
      <ChangePasswordDialog
        open={changePasswordOpen}
        onOpenChange={setChangePasswordOpen}
        accessToken={session.accessToken}
      />
      <ChangePinDialog
        open={changePinOpen}
        onOpenChange={setChangePinOpen}
        accessToken={session.accessToken}
        profileId={user.profileId}
      />
      <ConfirmDialog
        open={logoutOpen}
        onOpenChange={(open) => {
          setLogoutOpen(open);
          if (!open) {
            setLogoutEverywhere(false);
          }
        }}
        title={tLogout("title")}
        description={tLogout("description")}
        confirmLabel={tLogout("confirm")}
        tone="warning"
        impact={
          <div className="space-y-3">
            <p>
              {tLogout("impact", {
                name: `${user.firstName} ${user.lastName}`,
              })}
            </p>
            <CheckboxRow className="min-h-12 min-w-0 items-start">
              <input
                type="checkbox"
                className="mt-0.5 size-5 shrink-0"
                checked={logoutEverywhere}
                onChange={(event) => setLogoutEverywhere(event.target.checked)}
                aria-describedby="logout-everywhere-hint"
              />
              <span className="min-w-0 break-words">{t("logoutEverywhereLabel")}</span>
            </CheckboxRow>
            <p
              id="logout-everywhere-hint"
              className="text-xs text-muted-foreground"
            >
              {t("logoutEverywhereHint")}
            </p>
          </div>
        }
        onConfirm={handleLogout}
      />
    </div>
  );
}

type NavSectionProps = {
  title: string;
  items: NavItem[];
  t: (key: string) => string;
  onNavigate?: () => void;
};

function NavSection({ title, items, t, onNavigate }: NavSectionProps) {
  const pathname = usePathname();
  const router = useRouter();
  const tShell = useTranslations("AdminShell");
  const hrefs = items.map((item) => item.href).join("|");

  useEffect(() => {
    const prefetchAll = () => {
      for (const href of hrefs.split("|")) {
        router.prefetch(href);
      }
    };

    if (typeof window.requestIdleCallback === "function") {
      const idleId = window.requestIdleCallback(prefetchAll, { timeout: 4000 });
      return () => window.cancelIdleCallback(idleId);
    }

    const timeoutId = window.setTimeout(prefetchAll, 1500);
    return () => window.clearTimeout(timeoutId);
  }, [hrefs, router]);

  return (
    <div>
      <p className="px-3 pb-2 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        {title}
      </p>
      <ul className="space-y-1">
        {items.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                onClick={onNavigate}
                className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
                }`}
              >
                {item.icon}
                {t(item.labelKey)}
                {item.attentionCount ? (
                  <span
                    role="img"
                    aria-label={tShell("attentionSummary", {
                      count: item.attentionCount,
                    })}
                    className="ml-auto size-2.5 shrink-0 rounded-full bg-destructive ring-2 ring-sidebar"
                  />
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
