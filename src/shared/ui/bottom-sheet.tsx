"use client";

import {
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
  type ReactNode,
} from "react";
import { XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

type BottomSheetProps = PropsWithChildren<{
  onClose: () => void;
  labelledBy: string;
  showCloseButton?: boolean;
  footer?: ReactNode;
}>;

export function BottomSheet({
  onClose,
  labelledBy,
  showCloseButton = true,
  footer,
  children,
}: BottomSheetProps) {
  const t = useTranslations("Shared");
  const [visible, setVisible] = useState(false);
  const onCloseRef = useRef(onClose);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setVisible(true));
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const previouslyFocused = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as Element | null;
      const dialog = dialogRef.current;

      if (event.key === "Tab" && dialog && target && dialog.contains(target)) {
        const items = Array.from(
          dialog.querySelectorAll<HTMLElement>(FOCUSABLE)
        ).filter((el) => el.offsetParent !== null && !el.matches(":disabled"));

        if (items.length === 0) {
          event.preventDefault();
          dialog.focus();
        } else {
          const first = items[0];
          const last = items[items.length - 1];

          if (event.shiftKey && (target === first || target === dialog)) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && target === last) {
            event.preventDefault();
            first.focus();
          }
        }
      }

      if (
        event.key === "Escape" &&
        !target?.closest?.('[data-slot="dialog-content"]')
      ) {
        onCloseRef.current();
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);

    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown, true);

      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50">
      <div
        aria-hidden
        className={cn(
          "absolute inset-0 bg-background/70 backdrop-blur-sm transition-opacity duration-300",
          visible ? "opacity-100" : "opacity-0"
        )}
      />
      <div
        onClick={onClose}
        className="absolute inset-0 flex items-end justify-center sm:items-center sm:p-4"
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          tabIndex={-1}
          aria-labelledby={labelledBy}
          onClick={(event) => event.stopPropagation()}
          className={cn(
            "relative flex max-h-[80dvh] w-full max-w-md flex-col rounded-t-3xl border border-b-0 border-border/80 bg-card shadow-2xl shadow-primary/10 outline-none transition-all duration-300 ease-out sm:max-h-[85vh] sm:rounded-3xl sm:border-b",
            visible
              ? "translate-y-0 opacity-100 sm:scale-100"
              : "translate-y-full opacity-0 sm:translate-y-0 sm:scale-95"
          )}
        >
          <div aria-hidden className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-border sm:hidden" />
          {showCloseButton ? (
            <button
              type="button"
              onClick={onClose}
              className="absolute top-2 right-2 flex size-11 cursor-pointer items-center justify-center rounded-lg text-muted-foreground opacity-70 transition-opacity outline-none hover:bg-muted hover:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <XIcon className="size-4" />
              <span className="sr-only">{t("close")}</span>
            </button>
          ) : null}
          <div
            className={cn(
              "min-h-0 flex-1 overflow-y-auto px-5 pt-4",
              footer
                ? "pb-4"
                : "pb-[max(2rem,var(--safe-bottom))] sm:pb-5"
            )}
          >
            {children}
          </div>
          {footer ? (
            <div className="shrink-0 border-t border-border/70 bg-card px-5 pt-3 pb-[max(1rem,var(--safe-bottom))]">
              {footer}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
