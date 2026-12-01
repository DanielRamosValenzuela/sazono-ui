import { ApiError } from "@/shared/api/http-client";

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const HOSTNAME = /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/i;
const BLUETOOTH = /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/i;

export function isValidPrinterHost(value: string) {
  const host = value.trim();
  const ip = IPV4.exec(host);

  if (ip) {
    return ip.slice(1).every((part) => Number(part) <= 255);
  }

  return host.length <= 253 && !/^[\d.]+$/.test(host) && HOSTNAME.test(host);
}

export function isValidBluetoothAddress(value: string) {
  return BLUETOOTH.test(value.trim());
}

export type PrinterField = "name" | "host" | "port" | "address";

export function printerFieldError(error: unknown): PrinterField | null {
  if (!(error instanceof ApiError)) {
    return null;
  }

  const raw = `${error.message} ${JSON.stringify(error.details ?? "")}`;

  if (
    raw.includes("PRINTER_NAME_TAKEN") ||
    (error.status === 409 && /nombre/i.test(raw))
  ) {
    return "name";
  }

  if (error.status !== 400) {
    return null;
  }

  if (/puerto/i.test(raw)) {
    return "port";
  }

  if (/bluetooth/i.test(raw)) {
    return "address";
  }

  return /host/i.test(raw) ? "host" : null;
}
