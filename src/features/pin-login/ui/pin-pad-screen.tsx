"use client";

import { useEffect, useState } from "react";
import { ChefHat } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { LocaleSwitcher } from "@/shared/ui/locale-switcher";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import { PinDots } from "./pin-dots";
import { PinPad } from "./pin-pad";

const PIN_LENGTH = 4;

type PinPadScreenProps = {
  firstName: string;
  isPending: boolean;
  errorMessage?: string | null;
  lockedUntil?: number | null;
  onClearError?: () => void;
  onSubmit: (pin: string) => void;
  onUsePassword: () => void;
};

export function PinPadScreen({
  firstName,
  isPending,
  errorMessage,
  lockedUntil,
  onClearError,
  onSubmit,
  onUsePassword,
}: PinPadScreenProps) {
  const t = useTranslations("PinLogin");
  const tLock = useTranslations("PinLockout");
  const [pin, setPin] = useState("");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!lockedUntil) {
      return;
    }

    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 1000);

    return () => window.clearInterval(id);
  }, [lockedUntil]);

  const remainingSeconds = lockedUntil
    ? Math.max(0, Math.ceil((lockedUntil - now) / 1000))
    : 0;
  const isLocked = remainingSeconds > 0;
  const countdown = `${Math.floor(remainingSeconds / 60)}:${String(
    remainingSeconds % 60
  ).padStart(2, "0")}`;
  const message = isLocked ? tLock("lockedMessage") : errorMessage;

  const handlePinChange = (nextPin: string) => {
    if (isLocked) {
      return;
    }

    if (nextPin.length > pin.length && errorMessage) {
      onClearError?.();
    }

    setPin(nextPin);

    if (nextPin.length === PIN_LENGTH && !isPending) {
      onSubmit(nextPin);
      setPin("");
    }
  };

  return (
    <main id="main-content" tabIndex={-1} className="flex min-h-screen flex-col pt-[var(--safe-top)] pb-[var(--safe-bottom)]">
      <div className="flex items-center justify-end gap-2 px-6 pt-6">
        <LocaleSwitcher />
        <ThemeToggle />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-6 pb-16 [@media(max-height:520px)]:flex-row [@media(max-height:520px)]:gap-12 [@media(max-height:520px)]:pb-4">
        <div className="flex flex-col items-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25">
            <ChefHat className="size-7" />
          </div>
          <h1 className="mt-5 text-center font-heading text-2xl font-bold tracking-tight">
            {t("greeting", { firstName })}
          </h1>
          <p className="mt-2 max-w-sm text-center text-sm text-muted-foreground">
            {t("loginSubtitle")}
          </p>

          <div className="mt-8">
            <PinDots
              length={PIN_LENGTH}
              filled={pin.length}
              hasError={Boolean(message)}
            />
          </div>

          <p
            role="alert"
            className="mt-3 min-h-10 max-w-xs text-center text-sm text-destructive"
          >
            {message ?? ""}
          </p>
          {isLocked ? (
            <p
              role="timer"
              aria-live="off"
              className="mt-1 text-center text-sm font-semibold tabular-nums text-destructive"
            >
              {tLock("lockedCountdown", { time: countdown })}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col items-center">
          <div className="mt-4 [@media(max-height:520px)]:mt-0">
            <PinPad
              value={pin}
              maxLength={PIN_LENGTH}
              disabled={isPending || isLocked}
              onChange={handlePinChange}
            />
          </div>

          <Button
            type="button"
            variant={isLocked ? "default" : "ghost"}
            className="mt-8 [@media(max-height:520px)]:mt-2"
            onClick={onUsePassword}
          >
            {t("usePassword")}
          </Button>
        </div>
      </div>
    </main>
  );
}
