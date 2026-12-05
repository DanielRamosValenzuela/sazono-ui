import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";

const publicOnly = [
  "HomePage",
  "ContactSection",
  "Footer",
  "TermsPage",
  "PrivacyPage",
  "FindRestaurantScreen",
  "SplitPayment",
  "PaymentReturn",
  "RestaurantLoginScreen",
  "PinLogin",
  "PinLockout",
  "PasswordRecovery",
];

const adminOnly = [
  "AdminBilling",
  "AdminBootstrap",
  "AdminBranch",
  "AdminConsole",
  "AdminLeads",
  "AdminPayments",
  "AdminPrinting",
  "AdminStaff",
  "Consolidated",
  "PlatformOverview",
  "RestaurantDetail",
  "RestaurantOverview",
  "RestaurantsDirectory",
  "Refunds",
];

const staffOnly = [
  "MenuStudio",
  "MenuStudioPage",
  "FloorConsole",
  "CounterBoard",
  "CashRegister",
  "PrintClient",
  "StaffPage",
  "QrPage",
];

const areas = {
  base: { include: ["AppError", "Shared", "ApiErrors", "NotFound"] },
  public: {
    include: [
      "AppError",
      "Shared",
      "HomePage",
      "ContactSection",
      "Footer",
      "TermsPage",
      "PrivacyPage",
      "FindRestaurantScreen",
      "PasswordRecovery",
    ],
  },
  login: {
    include: [
      "AppError",
      "Shared",
      "AdminShell",
      "RestaurantLoginScreen",
      "PinLogin",
      "PinLockout",
    ],
  },
  diner: {
    include: [
      "AppError",
      "Shared",
      "Confirm",
      "ConfirmActions",
      "QrPage",
      "QrReceipt",
      "DietaryTags",
      "Connectivity",
      "SplitPayment",
      "PaymentReturn",
    ],
  },
  staff: { omit: [...publicOnly, ...adminOnly] },
  admin: { omit: [...publicOnly, ...staffOnly] },
} as const;

type AreaIntlProviderProps = {
  area: keyof typeof areas;
  children: ReactNode;
};

export async function AreaIntlProvider({
  area,
  children,
}: AreaIntlProviderProps) {
  const config = areas[area];
  const all = (await getMessages()) as Record<string, unknown>;
  const messages = Object.fromEntries(
    Object.entries(all).filter(([namespace]) =>
      "include" in config
        ? (config.include as readonly string[]).includes(namespace)
        : !(config.omit as readonly string[]).includes(namespace)
    )
  );

  return (
    <NextIntlClientProvider messages={messages}>
      {children}
    </NextIntlClientProvider>
  );
}
