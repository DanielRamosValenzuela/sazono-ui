import dynamic from "next/dynamic";

export const StaffAccessResetDialog = dynamic(
  () =>
    import("./staff-access-reset-dialog").then(
      (module) => module.StaffAccessResetDialog
    ),
  { ssr: false }
);
