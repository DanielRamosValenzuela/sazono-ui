import type { PaymentResult } from "@/shared/types/order";

export type PaymentGatewayProvider = "MERCADO_PAGO" | "TRANSBANK";

export type PaymentAccountStatus =
  | "PENDING"
  | "CONNECTED"
  | "PAUSED"
  | "DISCONNECTED"
  | "ERROR";

export type PaymentGatewayCheckoutMode = "embedded" | "redirect";

export type TransbankEnvironment = "integration" | "production";

export interface PaymentAccountStatusResponse {
  provider: PaymentGatewayProvider;
  status: PaymentAccountStatus;
  environment: string;
  displayPriority: number;
  externalAccountId: string | null;
  publicKey: string | null;
  childCommerceCode: string | null;
  liveMode: boolean;
  scope: string | null;
  connectedAt: string | null;
  accessTokenExpiresAt: string | null;
  lastErrorMessage: string | null;
}

export interface MercadoPagoAuthorizationUrlResponse {
  authorizationUrl: string;
  state: string;
  expiresAt: string;
  environment: string;
}

export interface ConnectTransbankAccountRequest {
  childCommerceCode: string;
  environment?: TransbankEnvironment;
}

export interface QrPaymentConfigOption {
  provider: PaymentGatewayProvider;
  checkoutMode: PaymentGatewayCheckoutMode;
  publicKey?: string;
  environment: string;
  isPreferred: boolean;
}

export interface QrPaymentConfigResponse {
  options: QrPaymentConfigOption[];
  tipDefaultPercent?: number;
  tipPresets?: number[];
}

export interface StartRedirectOrderPaymentRequest {
  provider: PaymentGatewayProvider;
  tipAmount?: string;
}

export interface StartRedirectBillPaymentRequest {
  provider: PaymentGatewayProvider;
  amount: string;
  tipAmount?: string;
}

export interface RedirectPaymentResponse {
  attemptId: string;
  provider: PaymentGatewayProvider;
  redirectUrl: string;
  method: "POST";
  fields: Record<string, string>;
  expiresAt: string;
}

export interface TransbankReturnRequest {
  token_ws?: string;
  TBK_TOKEN?: string;
  TBK_ORDEN_COMPRA?: string;
  TBK_ID_SESION?: string;
}

export type ConfirmRedirectPaymentStatus =
  | "APPROVED"
  | "REJECTED"
  | "ABORTED"
  | "TIMEOUT";

export type ConfirmRedirectFailureCode =
  | "PAYMENT_ABORTED"
  | "PAYMENT_TIMEOUT"
  | "PAYMENT_NOT_FOUND"
  | "PAYMENT_REJECTED"
  | "PAYMENT_APPROVED_UNRECONCILED"
  | "GATEWAY_UNAVAILABLE";

export interface ConfirmRedirectContext {
  kind: "ORDER" | "BILL" | "SPLIT_PARTICIPANT";
  restaurantName: string;
  branchName: string;
  tableLabel: string | null;
}

export interface ConfirmRedirectPaymentResponse {
  status: ConfirmRedirectPaymentStatus;
  payment: PaymentResult | null;
  failureReason?: string;
  failureCode?: ConfirmRedirectFailureCode;
  context?: ConfirmRedirectContext | null;
}

export interface CardCheckoutFields {
  cardToken?: string;
  paymentMethodId?: string;
  paymentTypeId?: string;
  issuerId?: string;
  installments?: number;
  payerEmail?: string;
}

export type PaymentIntegrityCode =
  | "BILL_REMAINING_MISMATCH"
  | "PAYMENT_REFUND_EXCEEDS_AMOUNT"
  | "APPROVED_TERMINAL_CHARGE_WITHOUT_PAYMENT"
  | "STALE_PENDING_MANUAL_ATTEMPT";

export interface PaymentIntegrityFinding {
  code: PaymentIntegrityCode | (string & {});
  count: number;
  sampleIds: string[];
}

export interface PaymentIntegrityReport {
  checkedAt: string;
  windowDays: number;
  ok: boolean;
  findings: PaymentIntegrityFinding[];
}
