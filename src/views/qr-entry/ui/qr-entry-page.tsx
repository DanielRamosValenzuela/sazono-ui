"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MenuSkeleton, QrExperience } from "@/widgets/qr-experience";

function QrEntryContent() {
  const qrToken = useSearchParams().get("table") ?? undefined;

  return <QrExperience qrToken={qrToken} />;
}

export function QrEntryPage() {
  return (
    <Suspense fallback={<MenuSkeleton />}>
      <QrEntryContent />
    </Suspense>
  );
}
