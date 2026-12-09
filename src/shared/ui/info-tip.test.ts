import { readFileSync } from "node:fs";
import { type ComponentProps, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { InfoTip } from "./info-tip";

const source = readFileSync(new URL("./info-tip.tsx", import.meta.url), "utf8");

function render(label = "Qué es la propina", children = "Se reparte entre el equipo.") {
  const props: ComponentProps<typeof InfoTip> = { label, children };
  return renderToStaticMarkup(createElement(InfoTip, props));
}

describe("InfoTip", () => {
  it("renders a real button with the label supplied by the caller", () => {
    const html = render("Qué es la propina");

    expect(html).toContain("<button");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Qué es la propina"');
  });

  it("starts closed and does not render the tip text until it is opened", () => {
    const html = render();

    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain("Se reparte entre el equipo.");
  });

  it("announces a dialog popup and hides the decorative icon from assistive tech", () => {
    const html = render();

    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-hidden="true"');
  });

  it("keeps a 44px touch target on coarse pointers and a visible focus ring", () => {
    const html = render();

    expect(html).toContain("pointer-coarse:size-11");
    expect(html).toContain("focus-visible:ring-3");
  });

  it("is a click or keyboard toggle, never hover only", () => {
    expect(source).not.toMatch(/openOnHover/);
    expect(source).not.toMatch(/onMouseEnter|onPointerEnter/);
  });

  it("takes its text from props so it never leaks a translation namespace", () => {
    expect(source).not.toMatch(/useTranslations|next-intl/);
  });

  it("only uses theme tokens so dark mode follows the palette", () => {
    expect(source).toContain("bg-popover");
    expect(source).toContain("text-popover-foreground");
    expect(source).toContain("border-border");
    expect(source).not.toMatch(/bg-white|bg-black|text-black|text-white|#[0-9a-fA-F]{3,6}\b/);
  });
});
