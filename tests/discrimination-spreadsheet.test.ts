import assert from "node:assert/strict";
import { test } from "node:test";

import { type ConformanceCase, listSuites, runTable } from "../src/index";
import type { Mutations } from "./exchange-probe";
import { runSpreadsheet } from "./spreadsheet-probe";

/**
 * Do the `spreadsheet/*` rows CATCH a wrong implementation? The control must
 * pass every row; each mutant is a mistake an engine really made or plausibly
 * makes, and must fail EXACTLY the ids listed, by their 4-digit prefix.
 */

const SUITES = ["date-value", "formula-result", "from-csv", "number-format", "open-csv", "round-trip", "shown-number"].map((s) => `spreadsheet/${s}`);

const run = (suite: string, m: Mutations) => runTable(suite, (c: ConformanceCase) => runSpreadsheet(c as never, m), { language: "node" });

test("every spreadsheet suite has a probe", () => {
  assert.deepEqual(listSuites().filter((s) => s.startsWith("spreadsheet/")), SUITES);
});

for (const suite of SUITES) {
  test(`control: a faithful probe passes every row of ${suite}`, () => {
    const s = run(suite, {});
    assert.equal(s.failed, 0, JSON.stringify(s.results.filter((r) => r.status === "fail"), null, 1));
    assert.equal(s.skipped, 0);
    assert.ok(s.passed > 0);
  });
}

const MUTANTS: Array<[string, string, string, string[]]> = [
  ["number-format", "a code with no separator read as a number format", "separatorIgnored", ["0012", "0013"]],
  ["number-format", "only the first section read", "negativeSectionIgnored", ["0021", "0023", "0024", "0026"]],
  ["number-format", "a sign nobody can name read as a currency with no name", "unnamedCurrency", ["0043", "0044", "0050"]],
  ["number-format", "a dollar sign with no country taken for US dollars", "dollarGuessed", ["0045", "0046"]],
  ["number-format", "the locale of a sign ignored", "localeIgnored", ["0031", "0033", "0034", "0036", "0037"]],
  ["date-value", "the time of day kept only when the format shows it", "timeOnlyWhenShown", ["0002", "0003", "0006", "0010"]],
  ["date-value", "seconds cut off, not rounded", "timeCutOff", ["0005"]],
  ["date-value", "the layout of the file lost", "layoutLost", ["0008", "0009", "0019", "0020", "0021", "0022", "0023", "0024", "0025"]],
  ["date-value", "text given to a lenient date parser", "textParsedAsDate", ["0015", "0016", "0017", "0018"]],
  ["date-value", "text that is a number read as one", "numericText", ["0015", "0016"]],
  ["date-value", "a number no date can hold read as the last date", "outOfRangeAsDate", ["0011", "0012", "0013"]],
  ["date-value", "the time lost on writing", "dayWritten", ["0027", "0029", "0030", "0031"]],
  ["formula-result", "every result stored as text", "resultAsText", ["0001", "0002", "0003", "0004"]],
  ["formula-result", "digits that are text stored as a number", "numericText", ["0006", "0007"]],
  ["formula-result", "an error stored as text", "errorAsText", ["0009", "0010"]],
  ["formula-result", "anything that begins with # stored as an error", "hashIsError", ["0011"]],
  ["round-trip", "small numbers written with fixed places", "fixedPlaces", ["0010", "0011", "0012"]],
  ["round-trip", "text trimmed", "trimmed", ["0005"]],
  ["round-trip", "text that is a number read as one", "numericText", ["0002", "0003", "0023"]],
  ["round-trip", "borders lost", "bordersLost", ["0037", "0038", "0039"]],
  ["round-trip", "the line style of a border lost", "borderStyleLost", ["0038", "0039"]],
  ["round-trip", "comments lost", "commentLost", ["0040", "0041", "0042"]],
  ["round-trip", "decimals with no displayFormat lost", "decimalsAloneLost", ["0031"]],
  ["round-trip", "a date's own layout lost", "layoutLost", ["0046", "0047"]],
  ["round-trip", "the reader's own date layout read as an ISO one", "builtinLost", ["0048", "0049"]],
  ["round-trip", "the time of a date format lost", "timeOnlyWhenShown", ["0028", "0029", "0030", "0047", "0049"]],
  ["from-csv", "anything a number can be made of is a number", "anyNumeric", ["0001", "0002", "0003", "0004", "0005", "0006", "0007", "0008", "0009", "0011", "0012", "0020", "0021", "0022", "0023", "0024", "0025"]],
  ["from-csv", "text not protected from the writer", "neverWrapped", ["0001", "0002", "0003", "0004", "0005", "0006", "0007", "0008", "0009", "0010", "0011", "0016", "0017", "0024", "0025"]],
  ["from-csv", "decimal places lost", "placesLost", ["0020", "0021", "0022", "0023"]],
  ["from-csv", "a byte order mark kept in the first header", "bomKept", ["0026"]],
  ["from-csv", "a quote opens a quoted field anywhere", "quoteAnywhere", ["0027"]],
  ["from-csv", "a backslash escapes a quote", "backslashEscapes", ["0028"]],
  ["from-csv", "a carriage return is not a line end", "lineFeedOnly", ["0029", "0030"]],
  ["from-csv", "the delimiter option ignored", "commaOnly", ["0031"]],
  ["open-csv", "anything a number can be made of is a number", "anyNumeric", ["0001", "0002", "0003", "0004", "0005", "0006", "0007", "0008", "0009", "0020", "0027"]],
  ["open-csv", "fields trimmed", "trimmed", ["0020"]],
  ["open-csv", "a quote opens a quoted field anywhere", "quoteAnywhere", ["0021"]],
  ["open-csv", "a doubled quote ends the field", "doubledQuoteEnds", ["0022"]],
  ["open-csv", "a carriage return is not a line end", "lineFeedOnly", ["0024", "0025"]],
  ["open-csv", "an empty field is empty text", "emptyKept", ["0026"]],
  ["shown-number", "the text of the portable format, not of the code", "codeTextPortable", ["0002", "0003", "0007", "0008", "0009", "0010", "0011", "0012", "0013", "0014", "0016", "0017", "0019", "0020", "0021", "0022"]],
  ["shown-number", "thousands always separated", "codeAlwaysGrouped", ["0002", "0003", "0012", "0020"]],
  ["shown-number", "the first section for every value", "codeFirstSection", ["0007", "0008", "0016"]],
  ["shown-number", "a minus added to a section that has its own", "codeDoubleMinus", ["0007", "0008", "0016"]],
  ["shown-number", "optional digits always shown", "codeOptionalShown", ["0021"]],
  ["shown-number", "leading zeros dropped", "codeNoLeadingZeros", ["0017", "0020"]],
  ["shown-number", "a code nobody works out shown at 0 places", "formatForeign", ["0023", "0024"]],
  ["shown-number", "formatCode used where displayFormat is", "codeOverDisplayFormat", ["0025", "0026", "0027"]],
];

for (const [name, what, flag, expected] of MUTANTS) {
  test(`mutant (spreadsheet/${name}): ${what} -- fails exactly ${expected.length} row(s)`, () => {
    const failed = run(`spreadsheet/${name}`, { [flag]: true }).results.filter((r) => r.status === "fail");
    assert.deepEqual(failed.map((r) => r.id.slice(0, 4)), expected);
  });
}
