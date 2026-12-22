import { apiRequest } from "@/shared/api/http-client";
import type {
  MyTipsOverview,
  ProposeTipAgreementRequest,
  SettleTipsRequest,
  TipAgreement,
  TipAgreementDecision,
  TipAgreementsOverview,
  TipDelivery,
  TipDeliveryDetail,
  TipOverview,
  TipSettlement,
  TipSettlementDetail,
  TipSettlementPage,
} from "@/shared/types/tips";

const base = (branchId: string) => `/branches/${branchId}/tip-ledger`;
const beforeQuery = (before?: string) =>
  before ? `?before=${encodeURIComponent(before)}` : "";

export const tipLedgerApi = {
  overview(token: string, branchId: string) {
    return apiRequest<TipOverview>(base(branchId), { token });
  },
  settlements(token: string, branchId: string, before?: string) {
    return apiRequest<TipSettlementPage>(
      `${base(branchId)}/settlements${beforeQuery(before)}`,
      { token },
    );
  },
  settlement(token: string, branchId: string, settlementId: string) {
    return apiRequest<TipSettlementDetail>(
      `${base(branchId)}/settlements/${settlementId}`,
      { token },
    );
  },
  settleOwn(
    token: string,
    branchId: string,
    body: SettleTipsRequest & { staffUserId: string },
  ) {
    return apiRequest<TipSettlement>(`${base(branchId)}/settlements/own`, {
      method: "POST",
      token,
      body,
    });
  },
  settlePool(
    token: string,
    branchId: string,
    body: SettleTipsRequest & {
      agreementId: string;
      participantIds: string[];
    },
  ) {
    return apiRequest<TipSettlement>(`${base(branchId)}/settlements/pool`, {
      method: "POST",
      token,
      body,
    });
  },
  voidSettlement(
    token: string,
    branchId: string,
    settlementId: string,
    reason: string,
  ) {
    return apiRequest<TipSettlement>(
      `${base(branchId)}/settlements/${settlementId}/void`,
      { method: "POST", token, body: { reason } },
    );
  },
  agreements(token: string, branchId: string) {
    return apiRequest<TipAgreementsOverview>(`${base(branchId)}/agreements`, {
      token,
    });
  },
  propose(token: string, branchId: string, body: ProposeTipAgreementRequest) {
    return apiRequest<TipAgreement>(`${base(branchId)}/agreements`, {
      method: "POST",
      token,
      body,
    });
  },
  endAgreement(token: string, branchId: string, agreementId: string) {
    return apiRequest<TipAgreement>(
      `${base(branchId)}/agreements/${agreementId}/end`,
      { method: "POST", token },
    );
  },
  updateSettings(token: string, branchId: string, tipZoneAttribution: boolean) {
    return apiRequest<{ tipZoneAttribution: boolean }>(
      `${base(branchId)}/settings`,
      { method: "PUT", token, body: { tipZoneAttribution } },
    );
  },
  mine(token: string, branchId: string, before?: string) {
    return apiRequest<MyTipsOverview>(
      `${base(branchId)}/me${beforeQuery(before)}`,
      { token },
    );
  },
  myDelivery(token: string, branchId: string, lineId: string) {
    return apiRequest<TipDeliveryDetail>(
      `${base(branchId)}/me/lines/${lineId}`,
      { token },
    );
  },
  acknowledge(token: string, branchId: string, lineId: string) {
    return apiRequest<TipDelivery>(
      `${base(branchId)}/me/lines/${lineId}/acknowledge`,
      { method: "POST", token },
    );
  },
  decide(
    token: string,
    branchId: string,
    agreementId: string,
    decision: TipAgreementDecision,
  ) {
    return apiRequest<TipAgreement>(
      `${base(branchId)}/me/agreements/${agreementId}/${decision}`,
      { method: "POST", token },
    );
  },
};
