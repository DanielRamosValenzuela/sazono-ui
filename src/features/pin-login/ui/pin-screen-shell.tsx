import type { ReactNode } from "react";
import { LocaleSwitcher } from "@/shared/ui/locale-switcher";
import { ThemeToggle } from "@/shared/ui/theme-toggle";

type PinScreenShellProps = {
  header: ReactNode;
  pad: ReactNode;
  action: ReactNode;
};

export function PinScreenShell({ header, pad, action }: PinScreenShellProps) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-dvh flex-col pt-[var(--safe-top)] pr-[var(--safe-right)] pb-[var(--safe-bottom)] pl-[var(--safe-left)]"
    >
      <div className="flex items-center justify-end gap-2 px-6 pt-6 [@media(orientation:landscape)_and_(max-height:820px)]:px-4 [@media(orientation:landscape)_and_(max-height:820px)]:pt-2">
        <LocaleSwitcher />
        <ThemeToggle />
      </div>

      <div className="mx-auto grid w-full max-w-4xl flex-1 content-center justify-items-center gap-y-6 px-6 pb-16 [@media(orientation:landscape)_and_(max-height:820px)]:grid-cols-[minmax(0,1fr)_auto] [@media(orientation:landscape)_and_(max-height:820px)]:items-center [@media(orientation:landscape)_and_(max-height:820px)]:gap-x-10 [@media(orientation:landscape)_and_(max-height:820px)]:gap-y-2 [@media(orientation:landscape)_and_(max-height:820px)]:pb-2">
        <div className="flex flex-col items-center [@media(orientation:landscape)_and_(max-height:820px)]:col-start-1 [@media(orientation:landscape)_and_(max-height:820px)]:row-start-1">
          {header}
        </div>
        <div className="[@media(orientation:landscape)_and_(max-height:820px)]:col-start-2 [@media(orientation:landscape)_and_(max-height:820px)]:row-span-2 [@media(orientation:landscape)_and_(max-height:820px)]:row-start-1">
          {pad}
        </div>
        <div className="[@media(orientation:landscape)_and_(max-height:820px)]:col-start-1 [@media(orientation:landscape)_and_(max-height:820px)]:row-start-2">
          {action}
        </div>
      </div>
    </main>
  );
}
