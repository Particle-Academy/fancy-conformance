import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

export const SUITE = "last-word/revisions";
export const requiredIds = JSON.parse(readFileSync(new URL("./last-word-revisions-ids.json", import.meta.url), "utf8")) as string[];

export function checkInventory(ids: string[]): void {
  assert.equal(requiredIds.length, 18, "required LastWord inventory changed");
  assert.deepEqual(ids, requiredIds, "missing or reordered LastWord revision rows");
}

export function semanticSummary(text: string): unknown {
  const number = (name: string): number => {
    const found = new RegExp(`^${name}: (\\d+)$`, "m").exec(text);
    assert.ok(found, `missing ${name} summary line`);
    return Number(found[1]);
  };
  const types = /^(?:Block types|Kinds): (.+)$/m.exec(text)?.[1];
  const pending = /^Tracked changes: (\d+)(?: \((.+)\))?$/m.exec(text);
  const counts = { total: Number(pending?.[1] ?? 0), insertions: 0, deletions: 0, moves: 0, formatChanges: 0 };
  if (pending) {
    const keys = { insertion: "insertions", deletion: "deletions", move: "moves", "formatting change": "formatChanges" } as const;
    for (const [kind, key] of Object.entries(keys)) counts[key] = Number(new RegExp(`(\\d+) ${kind}s?(?:,|$)`).exec(pending[2] ?? "")?.[1] ?? 0);
  }
  return {
    blocks: number("Blocks"),
    types: types ? types.split(", ").map((part) => {
      const match = /^(\d+) (.+)$/.exec(part);
      assert.ok(match, "malformed block type count");
      return [match[2], Number(match[1])];
    }) : [],
    words: number("Words"),
    pending: pending ? counts : null,
  };
}

export function observeRead(value: unknown): { bookmarks: Record<string, unknown>[]; text: string } {
  const bookmarks: Record<string, unknown>[] = [];
  const text: string[] = [];
  const bands = new Set(["header", "footer", "firstHeader", "firstFooter", "evenHeader", "evenFooter"]);
  const walk = (one: unknown, path: string[] = []): void => {
    if (Array.isArray(one)) one.forEach((item) => walk(item, path));
    else if (one !== null && typeof one === "object") {
      const object = one as Record<string, unknown>;
      if (typeof object.text === "string") text.push(object.text);
      if (typeof object.bookmark === "string") bookmarks.push(object);
      for (const key of Object.keys(object).sort()) {
        const plainBand = path.at(-2) === "page" && bands.has(path.at(-1) ?? "");
        if (plainBand && ["left", "center", "right"].includes(key) && typeof object[key] === "string") text.push(object[key]);
        else walk(object[key], [...path, key]);
      }
    }
  };
  walk(value);
  return { bookmarks, text: text.join("") };
}
