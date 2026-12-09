import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { HelpBlock } from "@/features/help/model/types";
import { InlineAlert } from "@/shared/ui/inline-alert";

function HelpBlockView({ block }: { block: HelpBlock }) {
  const t = useTranslations("Help");

  switch (block.type) {
    case "p":
      return <p className="text-sm leading-6">{block.text}</p>;
    case "steps":
      return (
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-6 marker:font-semibold">
          {block.items.map((item, position) => (
            <li key={position}>{item}</li>
          ))}
        </ol>
      );
    case "list":
      return (
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-6">
          {block.items.map((item, position) => (
            <li key={position}>{item}</li>
          ))}
        </ul>
      );
    case "tip":
      return (
        <InlineAlert tone="info" role="note" className="leading-6">
          <strong className="font-semibold">{t("tipLabel")}.</strong> {block.text}
        </InlineAlert>
      );
    case "warning":
      return (
        <InlineAlert tone="warning" role="note" className="leading-6">
          <strong className="font-semibold">{t("warningLabel")}.</strong> {block.text}
        </InlineAlert>
      );
    case "link":
      return (
        <p className="text-sm">
          {block.href.startsWith("/") && !block.href.startsWith("//") ? (
            <Link
              href={block.href}
              className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4"
            >
              {block.label}
            </Link>
          ) : block.href.startsWith("https://") ? (
            <a
              href={block.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4"
            >
              {block.label}
            </a>
          ) : (
            block.label
          )}
        </p>
      );
  }
}

export function HelpArticleBody({ blocks }: { blocks: readonly HelpBlock[] }) {
  return (
    <div className="space-y-3">
      {blocks.map((block, position) => (
        <HelpBlockView key={position} block={block} />
      ))}
    </div>
  );
}
