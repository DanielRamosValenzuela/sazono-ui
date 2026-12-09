import type { DriveStep } from "driver.js";
import type { HelpTour } from "./tour-types";

const TARGET_PATTERN = /^[a-z0-9][a-z0-9_-]*$/i;

export function tourSelector(target: string): string | null {
  return TARGET_PATTERN.test(target) ? `[data-tour="${target}"]` : null;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildDriverSteps(
  tour: HelpTour,
  exists: (selector: string) => boolean,
): DriveStep[] {
  const steps: DriveStep[] = [];

  for (const step of tour.steps) {
    const selector = tourSelector(step.target);

    if (selector && exists(selector)) {
      steps.push({
        element: selector,
        popover: {
          title: escapeHtml(step.title),
          description: escapeHtml(step.description),
        },
      });
    }
  }

  return steps;
}

export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}
