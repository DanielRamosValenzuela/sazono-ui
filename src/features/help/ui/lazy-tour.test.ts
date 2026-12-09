import { afterEach, describe, expect, it, vi } from "vitest";
import { readTourOutcome } from "../model/help-state";
import { getTourById, getTourForRoute, registerTour, unregisterTour } from "../model/tour-registry";
import { buildDriverSteps, escapeHtml, tourSelector } from "../model/tour-steps";
import type { HelpTour, HelpTourEntry, TourLabels } from "../model/tour-types";
import { startTour } from "./lazy-tour";

const driverMock = vi.hoisted(() => ({
  configs: [] as Record<string, unknown>[],
  instances: [] as { drive: () => void; destroy: () => void }[],
}));

vi.mock("driver.js", () => ({
  driver: (config: Record<string, unknown>) => {
    const instance = {
      drive: vi.fn(),
      destroy: vi.fn(() => {
        const onDestroyed = config.onDestroyed as (
          element: undefined,
          step: undefined,
          opts: { reason: string },
        ) => void;

        onDestroyed(undefined, undefined, { reason: "api" });
      }),
    };

    driverMock.configs.push(config);
    driverMock.instances.push(instance);

    return instance;
  },
}));

vi.mock("driver.js/dist/driver.css", () => ({ default: {} }));
vi.mock("./tour.css", () => ({ default: {} }));

const SAMPLE_TOUR: HelpTour = {
  id: "sample-tour",
  audience: "admin",
  route: "/ejemplo/pantalla",
  steps: [
    { target: "menu-add", title: "Agregar un plato", description: "Pulsa aquí <b>primero</b>." },
    { target: "menu-publish", title: "Publicar", description: "Cuando termines, publica." },
    { target: "missing-anchor", title: "No existe", description: "Se omite." },
    { target: "bad selector]", title: "Inválido", description: "Se omite." },
  ],
};

const ENTRY: HelpTourEntry = {
  id: SAMPLE_TOUR.id,
  audience: SAMPLE_TOUR.audience,
  route: SAMPLE_TOUR.route,
  load: () => Promise.resolve(SAMPLE_TOUR),
};

const LABELS: TourLabels = {
  next: "Siguiente",
  previous: "Anterior",
  done: "Listo",
  close: "Cerrar recorrido",
  skip: "Omitir recorrido",
  progress: "{{current}} de {{total}}",
};

function stubDocument(present: string[]) {
  vi.stubGlobal("document", {
    querySelector: (selector: string) =>
      present.some((target) => selector === `[data-tour="${target}"]`) ? {} : null,
    createElement: () => ({
      type: "",
      className: "",
      textContent: "",
      addEventListener: vi.fn(),
    }),
  });
}

function stubMotion(reduced: boolean) {
  vi.stubGlobal("matchMedia", () => ({ matches: reduced }));
}

afterEach(() => {
  unregisterTour(SAMPLE_TOUR.id);
  driverMock.configs.length = 0;
  driverMock.instances.length = 0;
});

describe("tour registry", () => {
  it("starts empty and finds tours by id and by route and audience", () => {
    expect(getTourById(SAMPLE_TOUR.id)).toBeNull();
    expect(getTourForRoute("/ejemplo/pantalla", ["admin"])).toBeNull();

    registerTour(ENTRY);

    expect(getTourById(SAMPLE_TOUR.id)).toBe(ENTRY);
    expect(getTourForRoute("/ejemplo/pantalla", ["admin"])).toBe(ENTRY);
    expect(getTourForRoute("/es/ejemplo/pantalla", ["supervisor", "admin"])).toBe(ENTRY);
    expect(getTourForRoute("/ejemplo/pantalla", ["waiter"])).toBeNull();
    expect(getTourForRoute("/ejemplo/otra", ["admin"])).toBeNull();
  });

  it("replaces an entry registered twice and can unregister", () => {
    registerTour(ENTRY);
    registerTour({ ...ENTRY, route: "/ejemplo/otra" });

    expect(getTourForRoute("/ejemplo/pantalla", ["admin"])).toBeNull();
    expect(getTourForRoute("/ejemplo/otra", ["admin"])).not.toBeNull();

    unregisterTour(SAMPLE_TOUR.id);

    expect(getTourById(SAMPLE_TOUR.id)).toBeNull();
  });
});

describe("tour steps", () => {
  it("only accepts simple data-tour values as selectors", () => {
    expect(tourSelector("menu-add")).toBe('[data-tour="menu-add"]');
    expect(tourSelector('x"] , body')).toBeNull();
    expect(tourSelector("")).toBeNull();
  });

  it("drops steps whose anchor is not on the screen and escapes the text", () => {
    const steps = buildDriverSteps(SAMPLE_TOUR, (selector) =>
      ['[data-tour="menu-add"]', '[data-tour="menu-publish"]'].includes(selector),
    );

    expect(steps).toHaveLength(2);
    expect(steps[0].element).toBe('[data-tour="menu-add"]');
    expect(steps[0].popover?.description).toBe("Pulsa aquí &lt;b&gt;primero&lt;/b&gt;.");
    expect(escapeHtml('a & "b"')).toBe("a &amp; &quot;b&quot;");
  });
});

describe("startTour", () => {
  it("does nothing for an unknown tour", async () => {
    await expect(
      startTour("nope", { locale: "es", userId: "user-1", labels: LABELS }),
    ).resolves.toBe("unavailable");
    expect(driverMock.configs).toHaveLength(0);
  });

  it("reports unavailable when no anchor is on the screen", async () => {
    registerTour(ENTRY);
    stubDocument([]);
    stubMotion(false);

    await expect(
      startTour(SAMPLE_TOUR.id, { locale: "es", userId: "user-1", labels: LABELS }),
    ).resolves.toBe("unavailable");
    expect(driverMock.configs).toHaveLength(0);
  });

  it("starts only on demand with localized controls and progress", async () => {
    registerTour(ENTRY);
    stubDocument(["menu-add", "menu-publish"]);
    stubMotion(false);

    expect(driverMock.configs).toHaveLength(0);

    await expect(
      startTour(SAMPLE_TOUR.id, { locale: "es", userId: "user-1", labels: LABELS }),
    ).resolves.toBe("started");

    const config = driverMock.configs[0];

    expect(driverMock.instances[0].drive).toHaveBeenCalledTimes(1);
    expect(config.steps).toHaveLength(2);
    expect(config.showProgress).toBe(true);
    expect(config.progressText).toBe("{{current}} de {{total}}");
    expect(config.nextBtnText).toBe("Siguiente");
    expect(config.prevBtnText).toBe("Anterior");
    expect(config.doneBtnText).toBe("Listo");
    expect(config.closeBtnLabel).toBe("Cerrar recorrido");
    expect(config.allowClose).toBe(true);
    expect(config.animate).toBe(true);
  });

  it("turns animation off when the user prefers reduced motion", async () => {
    registerTour(ENTRY);
    stubDocument(["menu-add"]);
    stubMotion(true);

    await startTour(SAMPLE_TOUR.id, { locale: "es", userId: "user-1", labels: LABELS });

    expect(driverMock.configs[0].animate).toBe(false);
    expect(driverMock.configs[0].smoothScroll).toBe(false);
  });

  it("marks the tour completed only when the last step is finished", async () => {
    registerTour(ENTRY);
    stubDocument(["menu-add"]);
    stubMotion(false);

    await startTour(SAMPLE_TOUR.id, { locale: "es", userId: "user-done", labels: LABELS });

    const onDestroyed = driverMock.configs[0].onDestroyed as (
      element: undefined,
      step: undefined,
      opts: { reason: string },
    ) => void;

    expect(readTourOutcome("user-done", SAMPLE_TOUR.id)).toBeNull();

    onDestroyed(undefined, undefined, { reason: "done" });

    expect(readTourOutcome("user-done", SAMPLE_TOUR.id)).toBe("completed");
  });

  it("marks the tour skipped when it is closed early, per user", async () => {
    registerTour(ENTRY);
    stubDocument(["menu-add"]);
    stubMotion(false);

    await startTour(SAMPLE_TOUR.id, { locale: "es", userId: "user-skip", labels: LABELS });

    const onDestroyed = driverMock.configs[0].onDestroyed as (
      element: undefined,
      step: undefined,
      opts: { reason: string },
    ) => void;

    onDestroyed(undefined, undefined, { reason: "escape" });

    expect(readTourOutcome("user-skip", SAMPLE_TOUR.id)).toBe("skipped");
    expect(readTourOutcome("someone-else", SAMPLE_TOUR.id)).toBeNull();
  });

  it("adds a single localized skip button that closes the tour", async () => {
    registerTour(ENTRY);
    stubDocument(["menu-add"]);
    stubMotion(false);

    await startTour(SAMPLE_TOUR.id, { locale: "es", userId: "user-btn", labels: LABELS });

    const onRender = driverMock.configs[0].onPopoverRender as (popover: {
      wrapper: { querySelector: () => unknown; appendChild: (node: unknown) => void };
    }) => void;
    const appended: { textContent: string; addEventListener: ReturnType<typeof vi.fn> }[] = [];
    const wrapper = {
      querySelector: () => (appended.length > 0 ? appended[0] : null),
      appendChild: (node: unknown) => appended.push(node as (typeof appended)[number]),
    };

    onRender({ wrapper });
    onRender({ wrapper });

    expect(appended).toHaveLength(1);
    expect(appended[0].textContent).toBe("Omitir recorrido");

    const click = appended[0].addEventListener.mock.calls[0][1] as () => void;

    click();

    expect(driverMock.instances[0].destroy).toHaveBeenCalledTimes(1);
    expect(readTourOutcome("user-btn", SAMPLE_TOUR.id)).toBe("skipped");
  });
});
