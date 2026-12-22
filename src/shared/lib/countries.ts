export const COUNTRY_CODES = [
  "CL",
  "AR",
  "CO",
  "MX",
  "PE",
  "UY",
  "US",
  "ES",
  "ZZ",
] as const;

export type CountryCode = (typeof COUNTRY_CODES)[number];

export type CountryConfig = {
  dialCode: string;
  phoneGroups: number[];
  taxIdLabel: string | null;
  currency: string;
  timezone: string;
};

export const COUNTRIES: Record<CountryCode, CountryConfig> = {
  CL: { dialCode: "56", phoneGroups: [1, 4, 4], taxIdLabel: "RUT", currency: "CLP", timezone: "America/Santiago" },
  AR: { dialCode: "54", phoneGroups: [1, 2, 4, 4], taxIdLabel: "CUIT", currency: "ARS", timezone: "America/Argentina/Buenos_Aires" },
  CO: { dialCode: "57", phoneGroups: [3, 3, 4], taxIdLabel: "NIT", currency: "COP", timezone: "America/Bogota" },
  MX: { dialCode: "52", phoneGroups: [2, 4, 4], taxIdLabel: "RFC", currency: "MXN", timezone: "America/Mexico_City" },
  PE: { dialCode: "51", phoneGroups: [3, 3, 3], taxIdLabel: "RUC", currency: "PEN", timezone: "America/Lima" },
  UY: { dialCode: "598", phoneGroups: [2, 3, 3], taxIdLabel: "RUT", currency: "UYU", timezone: "America/Montevideo" },
  US: { dialCode: "1", phoneGroups: [3, 3, 4], taxIdLabel: "EIN", currency: "USD", timezone: "America/New_York" },
  ES: { dialCode: "34", phoneGroups: [3, 3, 3], taxIdLabel: "NIF", currency: "EUR", timezone: "Europe/Madrid" },
  ZZ: { dialCode: "", phoneGroups: [], taxIdLabel: null, currency: "USD", timezone: "America/Santiago" },
};

export function isCountryCode(value: string): value is CountryCode {
  return (COUNTRY_CODES as readonly string[]).includes(value);
}

export function countryConfig(code: string | null | undefined) {
  return COUNTRIES[code && isCountryCode(code) ? code : "CL"];
}
