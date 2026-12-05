import type { ReactNode } from "react";
import { getMessages } from "next-intl/server";
import { MergeMessagesProvider } from "@/i18n/merge-messages-provider";
import { pickMessages, type MessageTree } from "@/i18n/message-paths";
import routeNamespaces from "@/i18n/route-namespaces.json";

export type RouteMessagesEntry = keyof typeof routeNamespaces;

type RouteMessagesProps = {
  entry: RouteMessagesEntry;
  children: ReactNode;
};

export async function RouteMessages({ entry, children }: RouteMessagesProps) {
  const paths: readonly string[] = routeNamespaces[entry];

  if (paths.length === 0) {
    return <>{children}</>;
  }

  const all = (await getMessages()) as MessageTree;

  return (
    <MergeMessagesProvider messages={pickMessages(all, paths)}>
      {children}
    </MergeMessagesProvider>
  );
}
