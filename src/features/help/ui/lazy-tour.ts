import type { Driver } from "driver.js";
import type { HelpLocale } from "../model/content-loader";
import { markTourOutcome } from "../model/help-state";
import { getTourById } from "../model/tour-registry";
import { buildDriverSteps, escapeHtml, prefersReducedMotion } from "../model/tour-steps";
import type { TourLabels } from "../model/tour-types";

export type StartTourResult = "started" | "unavailable";

export type StartTourOptions = {
  locale: HelpLocale;
  userId: string | null | undefined;
  labels: TourLabels;
};

let activeTour: Driver | null = null;

export async function startTour(
  id: string,
  options: StartTourOptions,
): Promise<StartTourResult> {
  const entry = getTourById(id);

  if (!entry) {
    return "unavailable";
  }

  const { labels, userId } = options;
  const [tour, library] = await Promise.all([
    entry.load(options.locale),
    import("driver.js"),
    import("driver.js/dist/driver.css"),
    import("./tour.css"),
  ]);

  const steps = buildDriverSteps(
    tour,
    (selector) => document.querySelector(selector) !== null,
  );

  if (steps.length === 0) {
    return "unavailable";
  }

  activeTour?.destroy();

  const reducedMotion = prefersReducedMotion();
  const instance: Driver = library.driver({
    steps,
    animate: !reducedMotion,
    smoothScroll: !reducedMotion,
    showProgress: true,
    progressText: escapeHtml(labels.progress),
    nextBtnText: escapeHtml(labels.next),
    prevBtnText: escapeHtml(labels.previous),
    doneBtnText: escapeHtml(labels.done),
    closeBtnLabel: labels.close,
    popoverClass: "sazono-tour",
    allowClose: true,
    allowKeyboardControl: true,
    stagePadding: 6,
    onPopoverRender: (popover) => {
      if (popover.wrapper.querySelector(".sazono-tour-skip")) {
        return;
      }

      const skip = document.createElement("button");

      skip.type = "button";
      skip.className = "driver-popover-footer-btn sazono-tour-skip";
      skip.textContent = labels.skip;
      skip.addEventListener("click", () => instance.destroy());
      popover.wrapper.appendChild(skip);
    },
    onDestroyed: (_element, _step, { reason }) => {
      markTourOutcome(userId, id, reason === "done" ? "completed" : "skipped");

      if (activeTour === instance) {
        activeTour = null;
      }
    },
  });

  activeTour = instance;
  instance.drive();

  return "started";
}
