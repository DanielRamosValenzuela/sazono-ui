"use client";

import {
  Children,
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

type CellProps = {
  align?: "left" | "right";
  className?: string;
  colSpan?: number;
  children: ReactNode;
};

export function HeadCell({ align = "left", className, children }: CellProps) {
  return (
    <th
      scope="col"
      className={cn(
        "sticky top-0 z-10 border-b border-border bg-muted px-3 py-2 text-xs font-semibold whitespace-nowrap text-muted-foreground",
        align === "right" ? "text-right" : "text-left",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function BodyCell({ align = "left", className, children }: CellProps) {
  return (
    <td
      className={cn(
        "border-b border-border/60 px-3 py-2 whitespace-nowrap",
        align === "right" ? "text-right" : "text-left",
        className,
      )}
    >
      {children}
    </td>
  );
}

export function FootCell({
  align = "left",
  className,
  colSpan,
  children,
}: CellProps) {
  return (
    <td
      colSpan={colSpan}
      className={cn(
        "sticky bottom-0 z-10 border-t border-border bg-muted px-3 py-2 font-semibold whitespace-nowrap",
        align === "right" ? "text-right" : "text-left",
        className,
      )}
    >
      {children}
    </td>
  );
}

export function SelectableRow({
  onSelect,
  children,
}: {
  onSelect: () => void;
  children: ReactNode;
}) {
  const [first, ...rest] = Children.toArray(children);

  return (
    <tr
      className="cursor-pointer hover:bg-muted/50 has-[button:focus-visible]:bg-muted/50"
      onClick={onSelect}
    >
      {isValidElement<{ children?: ReactNode }>(first)
        ? cloneElement(
            first,
            undefined,
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onSelect();
              }}
              className="cursor-pointer rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              {first.props.children}
            </button>,
          )
        : first}
      {rest}
    </tr>
  );
}

export function TableScroller({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) {return;}
    const max = el.scrollWidth - el.clientWidth;
    const left = Math.abs(el.scrollLeft);
    const next = { start: left > 1, end: max - left > 1 };
    setEdges((current) =>
      current.start === next.start && current.end === next.end ? current : next,
    );
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) {return;}
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) {observer.observe(el.firstElementChild);}
    return () => observer.disconnect();
  }, [measure]);

  return (
    <div className={cn("relative", className)}>
      <div
        ref={ref}
        onScroll={measure}
        className="max-h-[65vh] overflow-auto rounded-2xl border border-border/70 bg-card"
      >
        {children}
      </div>
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-0 left-0 z-20 w-8 rounded-l-2xl bg-gradient-to-r from-foreground/15 to-transparent transition-opacity",
          edges.start ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-0 right-0 z-20 w-8 rounded-r-2xl bg-gradient-to-l from-foreground/15 to-transparent transition-opacity",
          edges.end ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}
