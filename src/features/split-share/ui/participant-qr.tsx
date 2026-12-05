"use client";

import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import QRCode from "qrcode";
import { Skeleton } from "@/components/ui/skeleton";

export function buildParticipantUrl(locale: string, participantToken: string) {
  return `${window.location.origin}/${locale}/split?token=${encodeURIComponent(participantToken)}`;
}

export function ParticipantQr({ url, alt }: { url: string; alt: string }) {
  const { data } = useQuery({
    queryKey: ["floor", "split-qr", url],
    queryFn: () =>
      QRCode.toDataURL(url, {
        margin: 1,
        width: 220,
        color: { dark: "#2b1f18", light: "#f7f1e8" },
      }),
  });

  if (!data) {
    return <Skeleton className="size-44 rounded-xl" />;
  }

  return (
    <Image
      src={data}
      alt={alt}
      width={176}
      height={176}
      className="size-44 rounded-xl bg-white object-contain p-2"
    />
  );
}
