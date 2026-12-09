import { describe, expect, it } from "vitest";
import { filterByAudience, loadHelpPack, type HelpLocale } from "./content-loader";
import type { HelpArticle } from "./types";

const LOCALES: readonly HelpLocale[] = ["es", "en"];

const SUPPORT_ARTICLES = [
  "platform.roles",
  "platform.find-restaurant",
  "platform.view-as-restaurant",
  "platform.leads-triage",
  "platform.restaurant-status",
  "platform.settings-precedence",
  "platform.settings-list",
  "platform.staff-app-min-version",
  "platform.system-status",
  "platform.system-status-security",
  "platform.support-triage",
  "platform.support-escalate",
];

const OWNER_ONLY_ARTICLES = [
  "platform.register-restaurant",
  "platform.change-setting",
  "platform.billing-statements",
  "platform.platform-team",
  "platform.team-change-role",
  "platform.support-sessions-log",
];

async function supportArticles(locale: HelpLocale): Promise<HelpArticle[]> {
  return filterByAudience(await loadHelpPack(locale, "platform"), ["support"]);
}

function blocksOf(article: HelpArticle, type: "warning" | "list" | "steps") {
  return article.body.filter((block) => block.type === type);
}

describe("help content for the support role", () => {
  for (const locale of LOCALES) {
    it(`${locale}: support reads the triage guide and the escalation guide, and nothing reserved to owners`, async () => {
      const ids = (await supportArticles(locale)).map((article) => article.id);

      for (const id of SUPPORT_ARTICLES) {
        expect(ids).toContain(id);
      }

      for (const id of OWNER_ONLY_ARTICLES) {
        expect(ids).not.toContain(id);
      }
    });

    it(`${locale}: the triage guide warns about what never to ask for and about verifying the caller`, async () => {
      const triage = (await supportArticles(locale)).find(
        (article) => article.id === "platform.support-triage",
      );

      expect(triage).toBeDefined();
      expect(blocksOf(triage!, "warning").length).toBeGreaterThanOrEqual(2);
      expect(blocksOf(triage!, "list").length).toBeGreaterThanOrEqual(1);
      expect(triage!.routes).toContain("/admin/restaurants");
    });

    it(`${locale}: the escalation guide lists what to bring and links back to the triage guide`, async () => {
      const escalate = (await supportArticles(locale)).find(
        (article) => article.id === "platform.support-escalate",
      );

      expect(escalate).toBeDefined();
      expect(blocksOf(escalate!, "list").length).toBeGreaterThanOrEqual(2);
      expect(escalate!.related).toContain("platform.support-triage");
    });

  }
});
