import type {
  CreatePlatformAdminRequest,
  PlatformAdmin,
  PlatformAdminRole,
  PlatformAdminStatus,
} from "@/shared/types/platform-team";

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 72;
export const MAX_NAME_LENGTH = 80;
export const STRONG_PASSWORD_LENGTH = 12;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type TeamFormValues = {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
};

export type TeamFormErrorCode =
  | "emailRequired"
  | "emailInvalid"
  | "firstNameRequired"
  | "lastNameRequired"
  | "nameTooLong"
  | "passwordRequired"
  | "passwordTooShort"
  | "passwordTooLong";

export type TeamFormErrors = Partial<Record<keyof TeamFormValues, TeamFormErrorCode>>;

export function validateTeamForm(values: TeamFormValues): TeamFormErrors {
  const errors: TeamFormErrors = {};
  const email = values.email.trim();
  const firstName = values.firstName.trim();
  const lastName = values.lastName.trim();

  if (!email) {
    errors.email = "emailRequired";
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "emailInvalid";
  }

  if (!firstName) {
    errors.firstName = "firstNameRequired";
  } else if (firstName.length > MAX_NAME_LENGTH) {
    errors.firstName = "nameTooLong";
  }

  if (!lastName) {
    errors.lastName = "lastNameRequired";
  } else if (lastName.length > MAX_NAME_LENGTH) {
    errors.lastName = "nameTooLong";
  }

  if (!values.password) {
    errors.password = "passwordRequired";
  } else if (values.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = "passwordTooShort";
  } else if (values.password.length > MAX_PASSWORD_LENGTH) {
    errors.password = "passwordTooLong";
  }

  return errors;
}

export function toCreateRequest(values: TeamFormValues): CreatePlatformAdminRequest {
  return {
    email: values.email.trim().toLowerCase(),
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    password: values.password,
    role: "SUPPORT",
  };
}

export type PasswordStrength = "empty" | "weak" | "fair" | "strong";

export type PasswordChecks = {
  lengthOk: boolean;
  mixedOk: boolean;
  longOrSymbolOk: boolean;
  strength: PasswordStrength;
};

export function checkPassword(password: string): PasswordChecks {
  const lengthOk =
    password.length >= MIN_PASSWORD_LENGTH && password.length <= MAX_PASSWORD_LENGTH;
  const mixedOk = /\p{L}/u.test(password) && /\p{N}/u.test(password);
  const longOrSymbolOk =
    password.length >= STRONG_PASSWORD_LENGTH || /[^\p{L}\p{N}\s]/u.test(password);

  const strength: PasswordStrength = !password
    ? "empty"
    : !lengthOk
      ? "weak"
      : mixedOk && longOrSymbolOk
        ? "strong"
        : "fair";

  return { lengthOk, mixedOk, longOrSymbolOk, strength };
}

export function roleChangeTarget(role: PlatformAdminRole): PlatformAdminRole {
  return role === "OWNER" ? "SUPPORT" : "OWNER";
}

export function statusChangeTarget(
  status: PlatformAdminStatus
): "ACTIVE" | "DISABLED" {
  return status === "DISABLED" ? "ACTIVE" : "DISABLED";
}

export function canManageAdmin(admin: Pick<PlatformAdmin, "isSelf">) {
  return !admin.isSelf;
}

export function adminDisplayName(admin: Pick<PlatformAdmin, "firstName" | "lastName">) {
  return `${admin.firstName} ${admin.lastName}`.trim();
}

export function confirmValues(
  admin: Pick<PlatformAdmin, "firstName" | "lastName" | "email" | "role">,
  roleLabel: (role: PlatformAdminRole) => string
) {
  return {
    name: adminDisplayName(admin),
    email: admin.email,
    role: roleLabel(admin.role),
  };
}
