/**
 * A compact, mutable reading of the `spreadsheet/*` contracts. A helper module,
 * not a test file, and not exported: `discrimination-spreadsheet.test.ts` runs
 * it unmutated (the control) and once per mutation.
 *
 * It writes no .xlsx. Each function goes straight from what is written to what
 * is read back, which is all the rows compare.
 */
import { codeFormat, display, formatFloat, type Mutations } from "./exchange-probe";

type J = any; // eslint-disable-line @typescript-eslint/no-explicit-any -- rows are JSON

const SIGNS: Record<string, string> = { USD: "$", EUR: "€", GBP: "£", JPY: "¥", INR: "₹", AUD: "A$", CAD: "C$", CHF: "CHF", KRW: "₩" };
const NAMED = [...Object.keys(SIGNS), "CNY", "NZD", "SEK", "BTC"];
const places = (d: number): string => (d > 0 ? "." + "0".repeat(d) : "");

/** The code the writer has for a displayFormat. */
function codeOf(f: J): string | null {
  const d = places(f.decimals ?? 0);
  switch (f.displayFormat) {
    case "number":
      return `#,##0${d}`;
    case "percentage":
      return `0${d}%`;
    case "currency": {
      const sign = f.currency === "CNY" ? "[$¥-804]" : `"${SIGNS[f.currency] ?? `${f.currency} `}"`;
      return `${sign}#,##0${d};-${sign}#,##0${d}`;
    }
    case "date":
      return f.formatCode ?? "yyyy-mm-dd";
    case "datetime":
      return f.formatCode ?? "yyyy-mm-dd hh:mm:ss";
  }
  return f.formatCode ?? null;
}

/** A code without its quoted text, escapes, padding and brackets. */
const bare = (code: string): string => code.replace(/"[^"]*"?|\\.|_.|\[[^\]]*\]?/g, "");

/** The currency a code is certain about. */
function currencyOf(code: string, m: Mutations): string | null {
  const found = new Set<string>();
  const sign = (text: string, locale: string): string | null => {
    if (/^[A-Z]{3}$/.test(text)) return text;
    if (text === "€") return "EUR";
    const at: Record<string, string> = { "$ 409": "USD", "$ 1409": "NZD", "NZ$ 1409": "NZD", "$ C09": "AUD", "¥ 411": "JPY", "¥ 804": "CNY", "kr 41D": "SEK" };
    return at[`${text} ${locale}`] ?? (m.dollarGuessed && text === "$" ? "USD" : null);
  };
  let quotedDollar = false;
  for (const [all] of code.matchAll(/"[^"]*"|\[\$[^\]]*\]|\\./g)) {
    if (all.startsWith("[$")) {
      const [text, locale = ""] = all.slice(2, -1).split("-") as [string, string?];
      found.add(sign(text, m.localeIgnored ? "" : locale) ?? "?");
    } else if (all.startsWith('"')) {
      const text = all.slice(1, -1).trim();
      if (text === "$") quotedDollar = true;
      else if (sign(text, "") !== null && !all.includes("QTY")) found.add(sign(text, "")!);
    }
  }
  if (quotedDollar || bare(code).includes("$")) found.add("USD");
  const [only] = found;
  return found.size === 1 && only !== "?" ? only! : null;
}

function readFormat(code: string, m: Mutations): J {
  const wanted = m.negativeSectionIgnored ? code.split(";")[0]! : code;
  for (const displayFormat of ["number", "percentage", "currency"]) {
    for (let decimals = 0; decimals <= 10; decimals++) {
      for (const currency of displayFormat === "currency" ? NAMED : [undefined]) {
        const f: J = currency ? { displayFormat, decimals, currency } : { displayFormat, decimals };
        const one = codeOf(f)!.split(";")[0]!;
        if (wanted === one || wanted === `${one};-${one}` || (m.separatorIgnored && displayFormat === "number" && wanted === one.replace("#,##", ""))) return f;
      }
    }
  }
  if (m.unnamedCurrency && code.startsWith('"') && /^"[^"]+"#,##0(\.0+)?$/.test(code) && currencyOf(code, m) === null) return { displayFormat: "currency", decimals: 0 };
  const kind = dateKind(code);
  if (kind) return code === codeOf({ displayFormat: kind }) || m.layoutLost ? { displayFormat: kind } : { displayFormat: kind, formatCode: code };
  const currency = currencyOf(code, m);
  return currency ? { formatCode: code, currency } : { formatCode: code };
}

function dateKind(code: string): "date" | "datetime" | null {
  if (/\[(h+|m+|s+)\]/i.test(code)) return "datetime";
  const b = bare(code).replace(/E[+-]/g, "");
  return /[hs]|AM\/PM/i.test(b) ? "datetime" : /[ymd]/i.test(b) ? "date" : null;
}

const EPOCH = Date.UTC(1899, 11, 30);

function readDate(value: J, code: string, m: Mutations): J {
  const format = readFormat(code, m);
  if (typeof value === "string") {
    if (m.textParsedAsDate && /[0-9]/.test(value)) return { value: "2001-12-01", format };
    return { value: m.numericText && value.trim() !== "" && !Number.isNaN(Number(value)) ? Number(value) : value, format };
  }
  const seconds = (m.timeCutOff ? Math.floor : Math.round)(value * 86400);
  const ms = EPOCH + seconds * 1000;
  const year = new Date(ms).getUTCFullYear();
  if (!(year >= 0 && year <= 9999)) return { value: m.outOfRangeAsDate ? "9999-12-31" : value, format };
  const iso = new Date(ms).toISOString();
  const day = m.timeOnlyWhenShown && format.displayFormat === "date" ? true : seconds % 86400 === 0;
  return { value: day ? iso.slice(0, 10) : `${iso.slice(0, 19)}Z`, format };
}

/** The serial of an ISO date, or null. */
function serialOf(value: J): number | null {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\d(T\d\d:\d\d:\d\d(Z|[+-]\d\d:\d\d))?$/.test(value)) return null;
  return (Date.parse(value) - EPOCH) / 86400_000;
}

const ERRORS = ["#NULL!", "#DIV/0!", "#VALUE!", "#REF!", "#NAME?", "#NUM!", "#N/A", "#SPILL!", "#CALC!"];

function storeResult(value: J, m: Mutations): J {
  if (typeof value === "boolean") return m.resultAsText ? { type: "str", value: value ? "1" : "0" } : { type: "b", value };
  if (typeof value === "number") return m.resultAsText ? { type: "str", value: String(value) } : { type: "", value };
  if (m.numericText && /^\d+$/.test(value)) return { type: "", value: Number(value) };
  return { type: m.errorAsText ? "str" : ERRORS.includes(value) || (m.hashIsError && value.startsWith("#")) ? "e" : "str", value };
}

/** A number as the writer puts it in the file. */
function written(v: number, m: Mutations): number {
  if (v === 0 || (Math.abs(v) >= 1e-4 && Math.abs(v) < 1e21) || m.fixedPlaces) return Number(formatFloat(v));
  if (Math.abs(v) >= 1e21) return v;
  // 15 digits, and the exact double half way between two of them goes to the even one.
  const s = v.toExponential(20);
  const [mantissa, exponent] = s.split("e") as [string, string];
  const rest = mantissa.replace(/^-?\d\.\d{14}/, "");
  const kept = mantissa.slice(0, mantissa.length - rest.length);
  return /^50*$/.test(rest) && Number(kept.at(-1)) % 2 === 0 ? Number(`${kept}e${exponent}`) : Number(v.toExponential(14));
}

function roundTrip(cell: J, m: Mutations): J {
  const f: J = { ...(cell.format ?? {}) };
  const isDate = f.displayFormat === "date" || f.displayFormat === "datetime";
  let value: J = cell.value ?? null;
  if (typeof value === "number") value = written(value, m);
  if (isDate && serialOf(value) !== null) {
    const layout: J = readDate(serialOf(value), "yyyy-mm-dd", m);
    value = layout.value;
  } else if (m.trimmed && typeof value === "string") value = value.trim();
  if (m.numericText && typeof value === "string" && /^\d+$/.test(value)) value = Number(value);

  const { displayFormat, formatCode, builtinFormat, decimals, currency, ...style } = f;
  let shown: J = {};
  if (displayFormat === "text") shown = { displayFormat };
  else if (isDate) shown = builtinFormat !== undefined ? (m.builtinLost ? { displayFormat } : { displayFormat, builtinFormat }) : readFormat(codeOf(f)!, m);
  else if (displayFormat !== undefined && displayFormat !== "auto") {
    const d = decimals ?? { number: 0, currency: 2, percentage: 1 }[displayFormat as string];
    shown = readFormat(codeOf({ displayFormat, decimals: d, currency: currency ?? "USD" })!, m);
  } else if (formatCode !== undefined) shown = readFormat(formatCode, m);
  else if (decimals !== undefined && !m.decimalsAloneLost) shown = readFormat(`0${places(decimals)}`, m);

  if (style.fontSize === 11) delete style.fontSize;
  for (const side of ["borderTop", "borderRight", "borderBottom", "borderLeft"]) {
    if (!(side in style)) continue;
    if (m.bordersLost) delete style[side];
    else if (typeof style[side] === "object") style[side] = m.borderStyleLost ? (style[side].color ?? "#000000") : { style: style[side].style, color: style[side].color ?? "#000000" };
  }
  const out: J = { value };
  if (cell.formula !== undefined) {
    out.formula = cell.formula;
    if (cell.computedValue !== undefined) out.computedValue = cell.computedValue;
  }
  if (cell.comment && !m.commentLost) out.comment = { text: cell.comment.text, author: cell.comment.author ?? "Author" };
  const format = { ...style, ...shown };
  if (Object.keys(format).length > 0) out.format = format;
  return out;
}

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------

function parseCsv(text: string, delimiter: string, m: Mutations): string[][] {
  const src = text.startsWith("\ufeff") && !m.bomKept ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false, start = true;
  const end = (): void => {
    row.push(field);
    field = "";
    start = true;
  };
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]!;
    if (quoted) {
      if (m.backslashEscapes && ch === "\\" && src[i + 1] === '"') field += ch + src[++i];
      else if (ch !== '"') field += ch;
      else if (src[i + 1] === '"' && !m.doubledQuoteEnds) field += src[++i];
      else quoted = false;
    } else if (ch === '"' && (start || m.quoteAnywhere)) {
      quoted = true;
      start = false;
    } else if (ch === delimiter && !(m.commaOnly && ch !== ",")) end();
    else if (ch === "\n" || (ch === "\r" && !m.lineFeedOnly)) {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      end();
      rows.push(row);
      row = [];
    } else {
      field += ch;
      start = false;
    }
  }
  end();
  if (row.some((f) => f !== "")) rows.push(row);
  return m.trimmed ? rows.map((r) => r.map((f) => f.trim())) : rows;
}

/** A field as a number and its decimal places; null when a number would change it. */
function numberOf(field: string, m: Mutations): { value: number; decimals: number } | null {
  if (m.anyNumeric && field.trim() !== "" && Number.isFinite(Number(field))) return { value: Number(field), decimals: 0 };
  const [, sign, whole, frac] = /^(-?)(0|[1-9]\d*)(?:\.(\d+))?$/.exec(field) ?? [];
  if (whole === undefined) return null;
  const digits = (whole + (frac ?? "")).replace(/^0+/, "").replace(frac ? /0+$/ : /$^/, "");
  if (digits.length > 15 || (frac?.length ?? 0) > 14 || (frac !== undefined && frac.length > 10 && frac.endsWith("0"))) return null;
  if (sign && digits === "") return null;
  return { value: Number(field), decimals: frac?.length ?? 0 };
}

/** What a writer takes for a number or a formula, so text of that kind is wrapped. */
const wrap = (field: string, m: Mutations): J => (!m.neverWrapped && (field.startsWith("=") || /^\s*[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?\s*$/i.test(field)) ? { value: field } : field);

function fromCsv(csv: string, options: J, m: Mutations): J {
  const [headers = [], ...body] = parseCsv(csv, options?.delimiter ?? ",", m);
  const columns = headers.map((header, c): J => {
    const numbers = body.map((r) => numberOf(r[c] ?? "", m));
    if (numbers.every((n) => n === null)) return { header, type: "string" };
    if (numbers.some((n) => n === null)) return { header, type: "auto" };
    const decimals = m.placesLost ? 0 : Math.max(...numbers.map((n) => n!.decimals));
    if (header === "price") return { header, type: "currency", currency: "USD", decimals };
    return decimals > 0 ? { header, type: "number", decimals } : { header, type: "integer" };
  });
  const rows = body.map((r) =>
    r.map((field, c) => {
      const n = numberOf(field, m);
      if (n === null) return wrap(field, m);
      return columns[c]!.type === "auto" && n.decimals > 0 && !m.placesLost ? { value: n.value, format: { decimals: n.decimals } } : n.value;
    }),
  );
  return { columns, rows };
}

function openCsv(csv: string, m: Mutations): J {
  const out: J = {};
  parseCsv(csv, ",", m).forEach((row, r) =>
    row.forEach((field, c) => {
      if (field !== "" || m.emptyKept) out[String.fromCharCode(65 + c) + (r + 1)] = numberOf(field, m)?.value ?? field;
    }),
  );
  return out;
}

// ---------------------------------------------------------------------------

const KINDS: Record<string, string> = { number: "number", currency: "currency", percentage: "percent" };

function show(value: number, f: J, m: Mutations): string {
  if (f.displayFormat !== undefined && !m.codeOverDisplayFormat) return display("number", value, { ...f, kind: KINDS[f.displayFormat] }, m);
  return codeFormat(f.formatCode, f.currency ?? null, value, m)?.text ?? (m.formatForeign ? display("number", value, { kind: "number" }) : formatFloat(value));
}

export function runSpreadsheet(c: { fn?: string; input: J }, m: Mutations = {}): J {
  const i = c.input;
  switch (c.fn) {
    case "readFormat": {
      const format = readFormat(i.code, m);
      return { format, rewrites: codeOf(format) };
    }
    case "readDate":
      return readDate(i.value, i.code, m);
    case "writeDate":
      return formatFloat(m.dayWritten ? Math.floor(serialOf(i.value) ?? i.value) : (serialOf(i.value) ?? i.value));
    case "storeResult":
      return storeResult(i.value, m);
    case "roundTrip":
      return roundTrip(i.cell, m);
    case "fromCsv":
      return fromCsv(i.csv, i.options, m);
    case "openCsv":
      return openCsv(i.csv, m);
    case "show":
      return show(i.value, i.format, m);
  }
  throw new Error(`unknown fn ${c.fn}`);
}
