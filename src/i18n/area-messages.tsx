import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";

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
  help: { include: ["AppError", "Shared", "Help"] },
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
      (config.include as readonly string[]).includes(namespace)
    )
  );

  return (
    <NextIntlClientProvider messages={messages}>
      {children}
    </NextIntlClientProvider>
  );
}
