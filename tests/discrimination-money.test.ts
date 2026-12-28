import { strict as assert } from "node:assert";
import { test } from "node:test";

import { runTable, type ConformanceCase } from "../src/index";

/**
 * Proves the currency rows of `shared/money-minor-units` tell a wrong exponent
 * table from a right one. The probe is the smallest faithful implementation.
 */

type Exponent = (currency: string) => number;

const faithful: Exponent = (currency) => ({ JPY: 0, KWD: 3 })[currency] ?? 2;

function probe(exponentOf: Exponent) {
    const toMinor = (amount: string, exponent: number): number => {
        const [, sign, whole, fraction = ""] = /^(-?)([0-9]*)[.]?([0-9]*)$/.exec(amount)!;
        const minor = Number(whole + fraction.slice(0, exponent).padEnd(exponent, "0"));
        return sign && minor ? -minor : minor;
    };
    return (c: ConformanceCase): unknown => {
        const i = c.input as any; // rows are JSON
        switch (c.fn) {
            case "toMinorUnits":
                return toMinor(i.amount, i.exponent);
            case "formatMinorUnits": {
                if (i.exponent === 0) return String(i.minor);
                const digits = String(Math.abs(i.minor)).padStart(i.exponent + 1, "0");
                return `${i.minor < 0 ? "-" : ""}${digits.slice(0, -i.exponent)}.${digits.slice(-i.exponent)}`;
            }
            case "lineTotal":
                return i.unitAmount * i.quantity;
            case "currencyExponent":
                return exponentOf(i.currency);
            case "toMinorUnitsFor":
                return toMinor(i.amount, exponentOf(i.currency));
        }
        throw new Error(`unknown fn ${String(c.fn)}`);
    };
}

const failing = (exponentOf: Exponent): string[] =>
    runTable("shared/money-minor-units", probe(exponentOf), { language: "node" })
        .results.filter((r) => r.status === "fail")
        .map((r) => r.id.slice(0, 4));

test("a faithful implementation passes every row", () => {
    assert.deepEqual(failing(faithful), []);
});

for (const [currency, rows] of [
    ["UGX", ["0027", "0031"]],
    ["ISK", ["0028", "0032"]],
    ["HUF", ["0029", "0033"]],
    ["TWD", ["0030", "0034"]],
] as const) {
    test(`treating ${currency} as zero-decimal fails exactly its own rows`, () => {
        assert.deepEqual(failing((code) => (code === currency ? 0 : faithful(code))), rows);
    });
}
