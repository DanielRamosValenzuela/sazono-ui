"use client";

import { useMemo, type ReactNode } from "react";
import { NextIntlClientProvider, useLocale, useMessages } from "next-intl";
import { mergeMessages, type MessageTree } from "@/i18n/message-paths";

type MergeMessagesProviderProps = {
  messages: MessageTree;
  children: ReactNode;
};

export function MergeMessagesProvider({
  messages,
  children,
}: MergeMessagesProviderProps) {
  const parent = useMessages();
  const locale = useLocale();
  const merged = useMemo(
    () => mergeMessages(parent as MessageTree, messages),
    [parent, messages]
  );

  return (
    <NextIntlClientProvider locale={locale} messages={merged}>
      {children}
    </NextIntlClientProvider>
  );
}
