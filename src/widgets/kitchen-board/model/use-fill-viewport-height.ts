"use client";

import { useEffect, type RefObject } from "react";

const DESKTOP_QUERY = "(min-width: 1024px)";
const MIN_HEIGHT_PX = 320;

export function useFillViewportHeight(
  ref: RefObject<HTMLElement | null>,
  bottomPaddingPx: number,
  fixedContainer: boolean
) {
  useEffect(() => {
    const apply = () => {
      const element = ref.current;

      if (!element) {
        return;
      }

      if (!window.matchMedia(DESKTOP_QUERY).matches) {
        element.style.height = "";
        return;
      }

      const top =
        element.getBoundingClientRect().top + (fixedContainer ? 0 : window.scrollY);
      const height = Math.max(MIN_HEIGHT_PX, window.innerHeight - top - bottomPaddingPx);

      element.style.height = `${Math.round(height)}px`;
    };

    apply();
    window.addEventListener("resize", apply);

    return () => window.removeEventListener("resize", apply);
  });
}
