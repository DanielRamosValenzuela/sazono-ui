import { describe, expect, it } from "vitest";
import {
  adminDisplayName,
  canManageAdmin,
  checkPassword,
  confirmValues,
  MAX_NAME_LENGTH,
  MAX_PASSWORD_LENGTH,
  roleChangeTarget,
  statusChangeTarget,
  toCreateRequest,
  validateTeamForm,
} from "./team-form";

const valid = {
  email: "ana@sazono.cl",
  firstName: "Ana",
  lastName: "Soto",
  password: "Temporal123!",
};

describe("validateTeamForm", () => {
  it("accepts a complete form", () => {
    expect(validateTeamForm(valid)).toEqual({});
  });

  it("requires every field", () => {
    expect(
      validateTeamForm({ email: " ", firstName: "", lastName: "  ", password: "" })
    ).toEqual({
      email: "emailRequired",
      firstName: "firstNameRequired",
      lastName: "lastNameRequired",
      password: "passwordRequired",
    });
  });

  it("rejects a malformed email", () => {
    expect(validateTeamForm({ ...valid, email: "ana@sazono" }).email).toBe("emailInvalid");
    expect(validateTeamForm({ ...valid, email: "ana sazono.cl" }).email).toBe("emailInvalid");
  });

  it("applies the 8 to 72 character password rule of the API", () => {
    expect(MAX_PASSWORD_LENGTH).toBe(72);
    expect(validateTeamForm({ ...valid, password: "1234567" }).password).toBe(
      "passwordTooShort"
    );
    expect(validateTeamForm({ ...valid, password: "a".repeat(8) }).password).toBeUndefined();
    expect(
      validateTeamForm({ ...valid, password: "a".repeat(MAX_PASSWORD_LENGTH) }).password
    ).toBeUndefined();
    expect(
      validateTeamForm({ ...valid, password: "a".repeat(MAX_PASSWORD_LENGTH + 1) }).password
    ).toBe("passwordTooLong");
  });

  it("limits names to 80 characters after trimming", () => {
    expect(
      validateTeamForm({ ...valid, firstName: `  ${"a".repeat(MAX_NAME_LENGTH)}  ` })
        .firstName
    ).toBeUndefined();
    expect(
      validateTeamForm({ ...valid, lastName: "a".repeat(MAX_NAME_LENGTH + 1) }).lastName
    ).toBe("nameTooLong");
  });
});

describe("toCreateRequest", () => {
  it("trims, lowercases the email, keeps the password as typed and fixes the role", () => {
    expect(
      toCreateRequest({
        email: "  Ana@Sazono.CL ",
        firstName: " Ana ",
        lastName: " Soto ",
        password: " Temporal 123 ",
      })
    ).toEqual({
      email: "ana@sazono.cl",
      firstName: "Ana",
      lastName: "Soto",
      password: " Temporal 123 ",
      role: "SUPPORT",
    });
  });
});

describe("checkPassword", () => {
  it("is empty without text", () => {
    expect(checkPassword("").strength).toBe("empty");
  });

  it("is weak below the minimum length", () => {
    const checks = checkPassword("abc123!");

    expect(checks.lengthOk).toBe(false);
    expect(checks.strength).toBe("weak");
  });

  it("is fair when it meets the rule but is not mixed or long", () => {
    expect(checkPassword("abcdefgh").strength).toBe("fair");
    expect(checkPassword("abcd1234").strength).toBe("fair");
  });

  it("is strong with letters, numbers and a symbol or 12 characters", () => {
    expect(checkPassword("abcd123!").strength).toBe("strong");
    expect(checkPassword("abcdefgh1234").strength).toBe("strong");
  });

  it("counts accented letters as letters", () => {
    expect(checkPassword("contraseña9").mixedOk).toBe(true);
  });

  it("is weak above the maximum length", () => {
    expect(checkPassword("a1".repeat(MAX_PASSWORD_LENGTH)).lengthOk).toBe(false);
  });
});

describe("row helpers", () => {
  it("toggles the role", () => {
    expect(roleChangeTarget("OWNER")).toBe("SUPPORT");
    expect(roleChangeTarget("SUPPORT")).toBe("OWNER");
  });

  it("toggles the status, activating anything that is not active", () => {
    expect(statusChangeTarget("ACTIVE")).toBe("DISABLED");
    expect(statusChangeTarget("DISABLED")).toBe("ACTIVE");
    expect(statusChangeTarget("INVITED")).toBe("DISABLED");
  });

  it("blocks changes on the own account", () => {
    expect(canManageAdmin({ isSelf: true })).toBe(false);
    expect(canManageAdmin({ isSelf: false })).toBe(true);
  });

  it("joins the name", () => {
    expect(adminDisplayName({ firstName: "Ana", lastName: "Soto" })).toBe("Ana Soto");
    expect(adminDisplayName({ firstName: "Ana", lastName: "" })).toBe("Ana");
  });

  it("names the account's current role in confirmations, not the one a role change would give", () => {
    const support = { firstName: "Ana", lastName: "Soto", email: "ana@sazono.cl", role: "SUPPORT" as const };

    expect(confirmValues(support, (role) => `rol:${role}`)).toEqual({
      name: "Ana Soto",
      email: "ana@sazono.cl",
      role: "rol:SUPPORT",
    });
  });
});
