import dynamic from "next/dynamic";

const loadBillPayDialog = () => import("./bill-pay-dialog");

export const BillPayDialog = dynamic(
  () => loadBillPayDialog().then((module) => module.BillPayDialog),
  { ssr: false }
);

export function preloadBillPayDialog() {
  void loadBillPayDialog().catch(() => undefined);
}
