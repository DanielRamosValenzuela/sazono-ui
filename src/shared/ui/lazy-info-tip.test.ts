import { readFileSync } from "node:fs";
import { type ComponentProps, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { InfoTip } from "./info-tip";
import { LazyInfoTip } from "./lazy-info-tip";

const source = readFileSync(new URL("./lazy-info-tip.tsx", import.meta.url), "utf8");

function render(Component: typeof InfoTip | typeof LazyInfoTip, label = "Qué es la propina") {
  const props: ComponentProps<typeof InfoTip> = {
    label,
    className: "normal-case",
    children: "Se reparte entre el equipo.",
  };

  return renderToStaticMarkup(createElement(Component, props));
}

describe("LazyInfoTip", () => {
  it("renders the button immediately and looks like the real InfoTip trigger", () => {
    const lazy = render(LazyInfoTip);
    const real = render(InfoTip);
    const classOf = (html: string) => /class="([^"]*)"/.exec(html)?.[1];

    expect(classOf(lazy)).toBe(classOf(real));
    expect(lazy).toContain("<svg");
    expect(lazy).toContain('aria-label="Qué es la propina"');
    expect(lazy).toContain('aria-expanded="false"');
    expect(lazy).toContain('aria-haspopup="dialog"');
  });

  it("does not render the tip text before the first interaction", () => {
    expect(render(LazyInfoTip)).not.toContain("Se reparte entre el equipo.");
  });

  it("loads the popover only through a dynamic import so it stays out of the route chunk", () => {
    expect(source).toMatch(/import\("\.\/info-tip"\)/);
    expect(source).not.toMatch(/^import\s+(?!type\b)[^;]*from\s+"\.\/info-tip";/m);
    expect(source).not.toMatch(/@base-ui\/react/);
  });

  it("opens the popover right after loading, so one click is enough", () => {
    expect(source).toMatch(/defaultOpen/);
  });

  it("never opens on hover and never calls useTranslations", () => {
    expect(source).not.toMatch(/useTranslations|next-intl/);
    expect(source).toMatch(/onPointerEnter=\{prefetch\}/);
    expect(source).not.toMatch(/setLoaded[^;]*onPointerEnter|onPointerEnter=\{\(\) => set/);
  });
});
