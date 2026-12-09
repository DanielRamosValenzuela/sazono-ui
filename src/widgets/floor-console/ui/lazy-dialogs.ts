import dynamic from "next/dynamic";
import { preloadBillPayDialog } from "@/features/bill-payment/ui/lazy-bill-pay-dialog";

const loadAddOrderSheet = () => import("./add-order-sheet");
const loadAbandonSessionDialog = () => import("./abandon-session-dialog");
const loadManageTableZonesDialog = () => import("./manage-table-zones-dialog");
const loadManageTablesDialog = () => import("./manage-tables-dialog");
const loadOpenTableDialog = () => import("./open-table-dialog");
const loadSplitBillDialog = () => import("./split-bill-dialog");
const loadBillDiscountDialog = () => import("@/widgets/bill-discount");
const loadMoveSessionDialog = () => import("./move-session-dialog");
const loadMergeSessionDialog = () => import("./merge-session-dialog");
const loadTerminalChargesBlock = () => import("./terminal-charges-block");

export const AddOrderSheet = dynamic(
  () => loadAddOrderSheet().then((module) => module.AddOrderSheet),
  { ssr: false }
);
export const AbandonSessionDialog = dynamic(
  () =>
    loadAbandonSessionDialog().then((module) => module.AbandonSessionDialog),
  { ssr: false }
);
export const ManageTableZonesDialog = dynamic(
  () =>
    loadManageTableZonesDialog().then(
      (module) => module.ManageTableZonesDialog
    ),
  { ssr: false }
);
export const ManageTablesDialog = dynamic(
  () =>
    loadManageTablesDialog().then((module) => module.ManageTablesDialog),
  { ssr: false }
);
export const OpenTableDialog = dynamic(
  () => loadOpenTableDialog().then((module) => module.OpenTableDialog),
  { ssr: false }
);
export const SplitBillDialog = dynamic(
  () => loadSplitBillDialog().then((module) => module.SplitBillDialog),
  { ssr: false }
);
export const BillDiscountDialog = dynamic(
  () => loadBillDiscountDialog().then((module) => module.BillDiscountDialog),
  { ssr: false }
);
export const MoveSessionDialog = dynamic(
  () => loadMoveSessionDialog().then((module) => module.MoveSessionDialog),
  { ssr: false }
);
export const MergeSessionDialog = dynamic(
  () => loadMergeSessionDialog().then((module) => module.MergeSessionDialog),
  { ssr: false }
);

export function preloadFloorDialogs() {
  for (const load of [
    loadAddOrderSheet,
    loadAbandonSessionDialog,
    loadManageTableZonesDialog,
    loadManageTablesDialog,
    loadOpenTableDialog,
    loadSplitBillDialog,
    loadBillDiscountDialog,
    loadMoveSessionDialog,
    loadMergeSessionDialog,
  ]) {
    void load().catch(() => undefined);
  }
  preloadBillPayDialog();
}

export const TerminalChargesBlock = dynamic(
  () => loadTerminalChargesBlock().then((module) => module.TerminalChargesBlock),
  { ssr: false }
);
