import { apiRequest } from "@/shared/api/http-client";
import type {
  CardTerminal,
  CardTerminalInput,
  CreateTerminalChargeRequest,
  ResolveTerminalChargeRequest,
  TerminalCharge,
} from "@/shared/types/card-terminals";

const terminals = (branchId: string) => `/branches/${branchId}/card-terminals`;
const charges = (branchId: string) => `/branches/${branchId}/terminal-charges`;

export const cardTerminalsApi = {
  list(token: string, branchId: string, activeOnly = false) {
    return apiRequest<CardTerminal[]>(
      `${terminals(branchId)}${activeOnly ? "?active=true" : ""}`,
      { token },
    );
  },
  create(token: string, branchId: string, payload: CardTerminalInput) {
    return apiRequest<CardTerminal>(terminals(branchId), {
      method: "POST",
      token,
      body: payload,
    });
  },
  update(
    token: string,
    branchId: string,
    terminalId: string,
    payload: CardTerminalInput,
  ) {
    return apiRequest<CardTerminal>(`${terminals(branchId)}/${terminalId}`, {
      method: "PATCH",
      token,
      body: payload,
    });
  },
  remove(token: string, branchId: string, terminalId: string) {
    return apiRequest<void>(`${terminals(branchId)}/${terminalId}`, {
      method: "DELETE",
      token,
    });
  },
  startCharge(
    token: string,
    branchId: string,
    payload: CreateTerminalChargeRequest,
    idempotencyKey: string,
  ) {
    return apiRequest<TerminalCharge>(charges(branchId), {
      method: "POST",
      token,
      body: payload,
      headers: { "Idempotency-Key": idempotencyKey },
    });
  },
  getCharge(token: string, branchId: string, chargeId: string) {
    return apiRequest<TerminalCharge>(`${charges(branchId)}/${chargeId}`, {
      token,
    });
  },
  activeChargeForBill(token: string, branchId: string, billId: string) {
    return apiRequest<TerminalCharge[]>(
      `${charges(branchId)}?billId=${billId}&active=true`,
      { token },
    );
  },
  chargesForBill(token: string, branchId: string, billId: string) {
    return apiRequest<TerminalCharge[]>(
      `${charges(branchId)}?billId=${billId}`,
      { token },
    );
  },
  cancelCharge(token: string, branchId: string, chargeId: string) {
    return apiRequest<TerminalCharge>(
      `${charges(branchId)}/${chargeId}/cancel`,
      {
        method: "POST",
        token,
      },
    );
  },
  resolveCharge(
    token: string,
    branchId: string,
    chargeId: string,
    payload: ResolveTerminalChargeRequest,
  ) {
    return apiRequest<TerminalCharge>(
      `${charges(branchId)}/${chargeId}/resolve`,
      {
        method: "POST",
        token,
        body: payload,
      },
    );
  },
};
