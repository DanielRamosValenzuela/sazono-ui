export type MessageTree = { [key: string]: unknown };

function isTree(value: unknown): value is MessageTree {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function pickMessages(
  all: MessageTree,
  paths: readonly string[]
): MessageTree {
  const sorted = [...new Set(paths)].sort();
  const minimal = sorted.filter(
    (path) =>
      !sorted.some((other) => other !== path && path.startsWith(`${other}.`))
  );
  const result: MessageTree = {};

  for (const path of minimal) {
    const keys = path.split(".");
    let source: unknown = all;

    for (const key of keys) {
      source = isTree(source) ? source[key] : undefined;
    }

    if (!isTree(source)) {
      throw new Error(`RouteMessages: ruta de mensajes desconocida ${path}`);
    }

    let target = result;

    for (const key of keys.slice(0, -1)) {
      const next = target[key];
      target = isTree(next) ? next : (target[key] = {});
    }

    target[keys[keys.length - 1]] = source;
  }

  return result;
}

export function mergeMessages(
  base: MessageTree,
  extra: MessageTree
): MessageTree {
  const result: MessageTree = { ...base };

  for (const [key, value] of Object.entries(extra)) {
    const current = result[key];
    result[key] =
      isTree(current) && isTree(value) ? mergeMessages(current, value) : value;
  }

  return result;
}
