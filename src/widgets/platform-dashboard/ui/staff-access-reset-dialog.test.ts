import { createElement, createRef } from "react";
import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthenticatedProfile } from "@/shared/types/auth";
import { renderWithIntl } from "@/test/render-intl";
import {
  AccessResultView,
  StaffAccessResetDialog,
} from "./staff-access-reset-dialog";

const session = vi.hoisted(() => ({
  state: { accessToken: null, user: null } as {
    accessToken: string | null;
    user: unknown;
  },
}));

vi.mock("@/features/admin-session/model/admin-session.store", () => ({
  useAdminSessionStore: (select: (state: typeof session.state) => unknown) =>
    select(session.state),
}));

vi.mock("@/components/ui/dialog", async () => {
  const { createElement, Fragment } = await import("react");
  const passthrough = ({ children }: { children?: unknown }) =>
    createElement(Fragment, null, children as never);

  return {
    Dialog: passthrough,
    DialogContent: passthrough,
    DialogHeader: passthrough,
    DialogFooter: passthrough,
    DialogTitle: passthrough,
    DialogDescription: passthrough,
  };
});

const member = {
  staffUserId: "7b0c0000-0000-4000-8000-000000000001",
  email: "ana@casasur.cl",
  firstName: "Ana",
  lastName: "Diaz",
};

function profile(platformRole?: "OWNER" | "SUPPORT"): AuthenticatedProfile {
  return {
    authIdentityId: "a",
    profileType: "platform_admin",
    profileId: "p",
    email: "camila@sazono.cl",
    firstName: "Camila",
    lastName: "Rojas",
    restaurantId: null,
    platformRole,
    branchRoles: [],
  };
}

function signIn(platformRole?: "OWNER" | "SUPPORT") {
  session.state = { accessToken: "token", user: profile(platformRole) };
}

function renderDialog() {
  return renderWithIntl(
    createElement(StaffAccessResetDialog, {
      restaurantId: "9a0c0000-0000-4000-8000-000000000009",
      member,
      onClose: () => undefined,
    }),
    new QueryClient(),
  );
}

describe("emergency access reset dialog", () => {
  beforeEach(() => {
    session.state = { accessToken: null, user: null };
  });

  it("warns that the caller must be verified outside the app before anything else", () => {
    signIn("OWNER");

    const html = renderDialog();

    expect(html).toContain("Restablecer el acceso de Ana Diaz");
    expect(html).toContain("comprueba quién es la persona que lo pide");
    expect(html).toContain("equivale a entregar la cuenta");
    expect(html).toContain("devuelve la llamada a un número que ya tengas registrado");
  });

  it("shows the person, the reason counter and the typed email confirmation", () => {
    signIn("OWNER");

    const html = renderDialog();

    expect(html).toContain("Ana Diaz");
    expect(html).toContain("ana@casasur.cl");
    expect(html).toContain("0 de 500 caracteres (mínimo 10)");
    expect(html).toContain("Escribe el correo de la persona para confirmar");
    expect(html).toContain('autoComplete="off"');
  });

  it("keeps the destructive button disabled until the reason and the email are filled", () => {
    signIn("OWNER");

    const html = renderDialog();
    const submit = html.match(/<button[^>]*type="submit"[^>]*>/);

    expect(submit?.[0]).toMatch(/\sdisabled=""/);
  });

  it("explains what the reset does to the account", () => {
    signIn("OWNER");

    const html = renderDialog();

    expect(html).toContain("Se cierran todas sus sesiones");
    expect(html).toContain("el dueño del restaurante puede verlo");
    expect(html).toContain("sin la clave");
  });

  it("renders nothing for a support account, even if it somehow mounts it", () => {
    signIn("SUPPORT");

    expect(renderDialog()).toBe("");
  });

  it("renders nothing without a session", () => {
    expect(renderDialog()).toBe("");
  });

  it("treats a platform account without a role as an owner, like the server does", () => {
    signIn(undefined);

    expect(renderDialog()).toContain("Restablecer el acceso de Ana Diaz");
  });

  it("renders nothing when the account has no email to confirm", () => {
    signIn("OWNER");

    const html = renderWithIntl(
      createElement(StaffAccessResetDialog, {
        restaurantId: "r",
        member: { ...member, email: null },
        onClose: () => undefined,
      }),
      new QueryClient(),
    );

    expect(html).toBe("");
  });
});

describe("temporary password view", () => {
  const access = { email: "ana@casasur.cl", temporaryPassword: "Kq7mTz4RpWx2" };

  function renderResult(copied = false) {
    return renderWithIntl(
      createElement(AccessResultView, {
        name: "Ana Diaz",
        access,
        copied,
        copyRef: createRef<HTMLButtonElement>(),
        onCopy: () => undefined,
        onDone: () => undefined,
      }),
    );
  }

  it("shows the password once, with a copy button and the three warnings", () => {
    const html = renderResult();

    expect(html).toContain("Clave temporal de Ana Diaz");
    expect(html).toContain("Kq7mTz4RpWx2");
    expect(html).toContain("Copiar clave");
    expect(html).toContain("Se muestra una sola vez");
    expect(html).toContain("Se cerraron todas sus sesiones abiertas");
    expect(html).toContain("Compártela por un canal seguro");
    expect(html).toContain("que la cambie apenas entre");
    expect(html).toContain("Listo, cerrar");
  });

  it("confirms the copy on the button itself", () => {
    expect(renderResult(true)).toContain("Clave copiada");
    expect(renderResult(true)).not.toContain("Copiar clave");
  });

  it("never prints the password anywhere but in its own element", () => {
    const html = renderResult();

    expect(html.split("Kq7mTz4RpWx2")).toHaveLength(2);
  });
});
