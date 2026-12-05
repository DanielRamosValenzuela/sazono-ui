"use client";

import { getThemeBootstrapScript } from "@/shared/lib/theme-config";

export function ThemeBootstrap({ nonce }: { nonce?: string }) {
  if (typeof window !== "undefined") {
    return null;
  }

  return (
    <script
      nonce={nonce}
      dangerouslySetInnerHTML={{ __html: getThemeBootstrapScript() }}
    />
  );
}
