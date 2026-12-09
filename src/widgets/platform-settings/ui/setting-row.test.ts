import { type ComponentProps, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import type { SettingItem } from "@/shared/types/platform-settings";
import { renderWithIntl } from "@/test/render-intl";
import { SettingRow } from "./setting-row";

const item: SettingItem = {
  key: "staffApp.minVersionCode",
  group: "staffApp",
  type: "integer",
  labelEs: "Versión mínima",
  labelEn: "Minimum version",
  descriptionEs: "Versión mínima de la app del personal",
  descriptionEn: "Minimum staff app version",
  value: 12,
  source: "db",
  dbValue: 12,
  envValue: null,
  defaultValue: 1,
  version: 3,
  updatedAt: "2026-12-09T12:00:00.000Z",
  updatedBy: { platformAdminId: "a1", name: "Dueño" },
  public: true,
  sensitivity: "high",
  requiresReason: true,
  constraints: {},
  invalidInDb: false,
};

function render(readOnly: boolean) {
  const props: ComponentProps<typeof SettingRow> = {
    item,
    locale: "es",
    labels: { empty: "Sin valor", on: "Activado", off: "Desactivado" },
    disabled: false,
    readOnly,
    onEdit: vi.fn(),
    onReset: vi.fn(),
    onHistory: vi.fn(),
  };

  return renderWithIntl(createElement("ul", null, createElement(SettingRow, props)));
}

describe("platform setting row", () => {
  it("gives an owner edit, reset and history", () => {
    const html = render(false);

    expect(html).toContain("Editar");
    expect(html).toContain("Restaurar por defecto");
    expect(html).toContain("Historial");
  });

  it("shows support the value and the history but no edit or reset", () => {
    const html = render(true);

    expect(html).not.toContain("Editar");
    expect(html).not.toContain("Restaurar por defecto");
    expect(html).toContain("Historial");
    expect(html).toContain("12");
  });
});
