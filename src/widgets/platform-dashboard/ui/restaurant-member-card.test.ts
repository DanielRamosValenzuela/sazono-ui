import { createElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  RestaurantBranchSummary,
  RestaurantStaffMember,
} from "@/shared/types/analytics";
import type { AuthenticatedProfile } from "@/shared/types/auth";
import { renderWithIntl } from "@/test/render-intl";
import { RestaurantMemberCard } from "./restaurant-member-card";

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

const branches: RestaurantBranchSummary[] = [
  { branchId: "b-centro", name: "Centro", address: null, status: "ACTIVE" },
  { branchId: "b-costanera", name: "Costanera", address: null, status: "INACTIVE" },
];

const base: RestaurantStaffMember = {
  staffUserId: "7b0c0000-0000-4000-8000-000000000001",
  email: "ana@casasur.cl",
  firstName: "Ana",
  lastName: "Diaz",
  status: "ACTIVE",
  branchRoles: [{ branchId: "b-centro", branchName: "Centro", role: "ADMIN" }],
  isRestaurantOwner: false,
  hasPin: true,
  pinLockedUntil: null,
  approvalPinLockedUntil: null,
  emailLoginLockedSeconds: 0,
  lastActiveAt: "2026-12-08T10:00:00.000Z",
  lastResetEmail: null,
  resetRequestsLastHour: 0,
  pushDevices: [],
};

const RESTAURANT_ID = "9a0c0000-0000-4000-8000-000000000009";

function render(patch: Partial<RestaurantStaffMember> = {}) {
  return renderWithIntl(
    createElement(RestaurantMemberCard, {
      restaurantId: RESTAURANT_ID,
      member: { ...base, ...patch },
      branches,
    }),
  );
}

function platformProfile(platformRole?: "OWNER" | "SUPPORT"): AuthenticatedProfile {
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

function signInAs(user: AuthenticatedProfile | null) {
  session.state = { accessToken: user ? "token" : null, user };
}

describe("emergency access reset button", () => {
  beforeEach(() => {
    session.state = { accessToken: null, user: null };
  });

  it("shows on every active person card for a platform owner", () => {
    signInAs(platformProfile("OWNER"));
    const html = render();

    expect(html).toContain("Restablecer acceso");
    expect(html).toContain('aria-label="Restablecer acceso de Ana Diaz"');
  });

  it("treats a platform account without a role claim as an owner, like the server", () => {
    signInAs(platformProfile(undefined));

    expect(render()).toContain("Restablecer acceso");
  });

  it("is hidden for support, who cannot open it", () => {
    signInAs(platformProfile("SUPPORT"));

    expect(render()).not.toContain("Restablecer acceso");
  });

  it("is hidden without a session and for a restaurant profile", () => {
    signInAs(null);
    expect(render()).not.toContain("Restablecer acceso");

    signInAs({ ...platformProfile("OWNER"), profileType: "staff", restaurantId: "r" });
    expect(render()).not.toContain("Restablecer acceso");
  });

  it("is hidden for people who are invited, disabled or have no email on the account", () => {
    signInAs(platformProfile("OWNER"));

    expect(render({ status: "INVITED", lastActiveAt: null })).not.toContain(
      "Restablecer acceso",
    );
    expect(render({ status: "DISABLED" })).not.toContain("Restablecer acceso");
    expect(render({ email: null })).not.toContain("Restablecer acceso");
  });

  it("does not mount the dialog until the button is pressed", () => {
    signInAs(platformProfile("OWNER"));

    expect(render()).not.toContain("comprueba quién es la persona");
  });
});

describe("restaurant member card", () => {
  it("marks the main administrator", () => {
    expect(render({ isRestaurantOwner: true })).toContain("Administrador principal");
    expect(render()).not.toContain("Administrador principal");
  });

  it("links the email so the agent can write to the person", () => {
    const html = render();

    expect(html).toContain('href="mailto:ana@casasur.cl"');
    expect(html).toContain("ana@casasur.cl");
  });

  it("shows the hidden-email text and no link when the email is not available", () => {
    const html = render({ email: null });

    expect(html).toContain("Correo no disponible");
    expect(html).not.toContain("mailto:");
  });

  it("shows the last access in the app time zone", () => {
    const html = render();

    expect(html).toContain("Último ingreso");
    expect(html).toContain("8 dic 2026, 7:00");
  });

  it("does not claim that an active person never logged in when there is no recent session", () => {
    const html = render({ lastActiveAt: null });

    expect(html).toContain("Sin ingresos en los últimos 30 días");
    expect(html).not.toContain("Nunca");
  });

  it("says an invited person has not logged in yet", () => {
    const html = render({ status: "INVITED", lastActiveAt: null });

    expect(html).toContain("Aún no ha ingresado");
  });

  it("shows PIN and email login locks in plain language", () => {
    const html = render({
      pinLockedUntil: "2026-12-09T18:10:00.000Z",
      approvalPinLockedUntil: "2026-12-09T18:20:00.000Z",
      emailLoginLockedSeconds: 840,
    });

    expect(html).toContain("PIN de ingreso bloqueado hasta las 15:10");
    expect(html).toContain("PIN de aprobación bloqueado hasta las 15:20");
    expect(html).toContain("Ingreso con correo bloqueado");
    expect(html).toContain("14 minutos");
  });

  it("rounds a partial minute of email lock up", () => {
    expect(render({ emailLoginLockedSeconds: 61 })).toContain("2 minutos");
    expect(render({ emailLoginLockedSeconds: 30 })).toContain("1 minuto");
  });

  it("shows no lock chips when nothing is locked", () => {
    const html = render();

    expect(html).not.toContain("bloqueado");
  });

  it("flags an active person without a PIN", () => {
    expect(render({ hasPin: false })).toContain("Sin PIN definido");
    expect(render({ hasPin: true })).not.toContain("Sin PIN definido");
  });

  it("explains the status of the last recovery email without raw codes", () => {
    const sent = render({
      lastResetEmail: {
        status: "SENT",
        attempts: 1,
        createdAt: "2026-12-09T14:30:00.000Z",
        sentAt: "2026-12-09T14:30:05.000Z",
      },
    });
    const pending = render({
      lastResetEmail: {
        status: "PENDING",
        attempts: 0,
        createdAt: "2026-12-09T14:30:00.000Z",
        sentAt: null,
      },
    });
    const failed = render({
      lastResetEmail: {
        status: "FAILED",
        attempts: 3,
        createdAt: "2026-12-09T14:30:00.000Z",
        sentAt: null,
      },
    });

    expect(sent).toContain("Correo de recuperación enviado");
    expect(pending).toContain("Correo de recuperación en cola");
    expect(failed).toContain("no pudo enviarse");
    expect(failed).toContain("3 intentos");

    for (const html of [sent, pending, failed]) {
      expect(html).not.toMatch(/FAILED|PENDING|SENT/);
    }
  });

  it("shows the recovery requests of the last hour and warns at the limit", () => {
    expect(render({ resetRequestsLastHour: 2 })).toContain("2 de 3");
    expect(render({ resetRequestsLastHour: 2 })).not.toContain("Límite de solicitudes");
    expect(render({ resetRequestsLastHour: 3 })).toContain("Límite de solicitudes");
    expect(render({ resetRequestsLastHour: 0 })).not.toContain("en la última hora");
  });

  it("shows push status: none, active with last use, and without sound", () => {
    expect(render({ pushDevices: [] })).toContain("Sin dispositivos para notificaciones push");

    const active = render({
      pushDevices: [
        { platform: "android", soundEnabled: true, lastSeenAt: "2026-12-09T14:00:00.000Z" },
        { platform: "ios", soundEnabled: true, lastSeenAt: "2026-12-01T14:00:00.000Z" },
      ],
    });

    expect(active).toContain("Notificaciones push en 2 dispositivos");
    expect(active).toContain("Android");
    expect(active).not.toContain("android");
    expect(active).not.toContain("sin sonido");

    const muted = render({
      pushDevices: [
        { platform: "web", soundEnabled: false, lastSeenAt: "2026-12-09T14:00:00.000Z" },
      ],
    });

    expect(muted).toContain("Notificaciones push en 1 dispositivo");
    expect(muted).toContain("Navegador");
    expect(muted).toContain("sin sonido");
  });

  it("explains why a person cannot enter", () => {
    expect(render({ status: "DISABLED" })).toContain("La cuenta está desactivada");
    expect(render({ status: "INVITED", lastActiveAt: null })).toContain(
      "Todavía no activó su cuenta",
    );
    expect(render({ branchRoles: [] })).toContain("No tiene roles activos");
    expect(
      render({
        branchRoles: [{ branchId: "b-costanera", branchName: "Costanera", role: "WAITER" }],
      }),
    ).toContain("sucursales desactivadas");
    expect(render()).not.toContain("No puede ingresar");
  });

  it("renders a legacy response without the new diagnostics fields", () => {
    const legacy: RestaurantStaffMember = {
      staffUserId: base.staffUserId,
      email: base.email,
      firstName: base.firstName,
      lastName: base.lastName,
      status: "ACTIVE",
      branchRoles: base.branchRoles,
    };
    const html = renderWithIntl(
      createElement(RestaurantMemberCard, {
        restaurantId: RESTAURANT_ID,
        member: legacy,
        branches,
      }),
    );

    expect(html).toContain("Ana Diaz");
    expect(html).not.toContain("undefined");
    expect(html).not.toContain("Sin ingresos");
    expect(html).not.toContain("Sin dispositivos");
  });
});
