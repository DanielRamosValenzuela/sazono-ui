import { parse, TYPE, type MessageFormatElement } from "@formatjs/icu-messageformat-parser";
import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import es from "../../messages/es.json";

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = "", out: Record<string, string> = {}) {
  for (const [key, value] of Object.entries(tree)) {
    if (typeof value === "string") {
      out[`${prefix}${key}`] = value;
    } else {
      flatten(value, `${prefix}${key}.`, out);
    }
  }
  return out;
}

function argumentNames(elements: MessageFormatElement[], names = new Set<string>()) {
  for (const element of elements) {
    if (element.type !== TYPE.literal && element.type !== TYPE.pound) {
      names.add(element.value);
    }
    if (element.type === TYPE.plural || element.type === TYPE.select) {
      for (const option of Object.values(element.options)) {
        argumentNames(option.value, names);
      }
    }
    if (element.type === TYPE.tag) {
      argumentNames(element.children, names);
    }
  }
  return names;
}

const flatEs = flatten(es as Tree);
const flatEn = flatten(en as Tree);

describe("messages", () => {
  it("has the same keys in es and en", () => {
    const keysEs = Object.keys(flatEs);
    const keysEn = new Set(Object.keys(flatEn));

    expect(keysEs.filter((key) => !keysEn.has(key))).toEqual([]);
    expect(Object.keys(flatEn).filter((key) => !(key in flatEs))).toEqual([]);
  });

  it("has no empty strings", () => {
    const empty = [...Object.entries(flatEs), ...Object.entries(flatEn)]
      .filter(([, value]) => value.trim() === "")
      .map(([key]) => key);

    expect(empty).toEqual([]);
  });

  it("parses every message and uses the same arguments in both locales", () => {
    const problems: string[] = [];

    for (const [key, source] of Object.entries(flatEs)) {
      try {
        const spanish = [...argumentNames(parse(source))].sort().join(",");
        const english = [...argumentNames(parse(flatEn[key] ?? ""))].sort().join(",");

        if (spanish !== english) {
          problems.push(`${key}: es{${spanish}} en{${english}}`);
        }
      } catch {
        problems.push(`${key}: invalid ICU message`);
      }
    }

    expect(problems).toEqual([]);
  });
});
