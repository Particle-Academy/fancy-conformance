"""Tests for scripts/build-formula-cases.py.

EVERY WORKBOOK HERE IS A SYNTHETIC TEST INPUT, NOT A GOLDEN. No Google Sheets
capture exists yet; the xlsx files below are written by this test with values
it invents, in the shape a Sheets export takes, purely to drive the generator
through its happy path and every refusal. None of these values may ever be
copied into a suite.
"""

from __future__ import annotations

import hashlib
import importlib.util
import json
import sys
import zipfile
from decimal import Decimal, localcontext
from pathlib import Path
from types import ModuleType
from typing import Any

import pytest

SCRIPT = Path(__file__).resolve().parents[2] / "scripts" / "build-formula-cases.py"


def _load() -> ModuleType:
    spec = importlib.util.spec_from_file_location("build_formula_cases", SCRIPT)
    assert spec is not None
    assert spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    # dataclasses resolves annotations through sys.modules[cls.__module__].
    sys.modules["build_formula_cases"] = module
    spec.loader.exec_module(module)
    return module


bfc = _load()

# Set below, once make_export exists: the digest of the synthetic UPLOADED
# workbook, which request.json's workbookSha256 and provenance's inputSha256 name.
INPUT_SHA = ""

# Synthetic: (id, row, suite, formula, value kind, value).
ROWS: list[tuple[str, int, str | None, str, str, Any]] = [
    ("K-0001", 2, None, "=1+1", "n", 2),
    ("K-0002", 3, None, "=0.1+0.2", "n", 0.30000000000000004),
    ("E-0001", 4, "formula/eval-math", "=SUM(1,2,3)", "n", 6),
    ("E-0002", 5, "formula/eval-info", "=NA()", "e", "#N/A"),
    ("E-0003", 6, "formula/eval-text", '=UPPER("a")', "str", "A"),
    ("A-0001", 7, "formula/pricing", "=Inputs!X2>0", "b", True),
]

TYPE_OF = {"n": 1, "str": 2, "b": 4, "e": 16, "estr": 16, "blank": 1}

# ERROR.TYPE codes for the literals the synthetic rows use.
ERROR_TYPE_OF = {"#N/A": 7, "#NUM!": 6, "#DIV/0!": 2}


def request() -> dict[str, Any]:
    cases = []
    for case_id, row, suite, formula, _kind, _value in ROWS:
        case: dict[str, Any] = {
            "id": case_id,
            "row": row,
            "suite": suite,
            "formula": formula,
            "request": {
                "version": 1,
                "formulas": {"result": formula},
                "outputs": {"result": {}},
                "trace": "none",
            },
        }
        if case_id.startswith("E-"):
            case["fn"] = {"E-0001": "SUM", "E-0002": "NA", "E-0003": "UPPER"}[case_id]
        if case_id.startswith("A-"):
            case.update({"case": "A", "output": "grid_discount.vlookup", "hypotheses": ["H-27"]})
        cases.append(case)
    return {
        "capture": "v1",
        "workbook": "capture-v1.xlsx",
        "workbookSha256": INPUT_SHA,
        "expect": {"locale": "en_US", "timeZone": "UTC"},
        "layout": {
            "sheet": "Cases",
            "firstRow": 2,
            "columns": {"id": "A", "formula": "B", "type": "C", "errorType": "D", "length": "E"},
        },
        "canaries": [
            {"id": "K-0001", "formula": "=1+1", "accept": [{"t": "number", "v": 2}]},
            {
                "id": "K-0002",
                "formula": "=0.1+0.2",
                "accept": [{"t": "number", "v": 0.30000000000000004}, {"t": "number", "v": 0.3}],
            },
        ],
        "hypotheses": {},
        "cases": cases,
    }


def _cell(ref: str, kind: str | None, value: Any, formula: str | None, shared: list[str]) -> str:
    f = "" if formula is None else f"<f>{_esc(formula.lstrip('='))}</f>"
    if kind is None:
        return f'<c r="{ref}">{f}</c>'
    if kind == "s":
        shared.append(str(value))
        return f'<c r="{ref}" t="s">{f}<v>{len(shared) - 1}</v></c>'
    if kind == "b":
        return f'<c r="{ref}" t="b">{f}<v>{1 if value else 0}</v></c>'
    if kind in ("str", "e"):
        return f'<c r="{ref}" t="{kind}">{f}<v>{_esc(str(value))}</v></c>'
    if kind == "blank":
        # How Google Sheets' xlsx download stores a formula's BLANK result:
        # t="str" with an empty value (seen in capture v2, row E-0186).
        return f'<c r="{ref}" t="str">{f}<v></v></c>'
    if kind == "estr":
        # How Google Sheets' xlsx download stores a formula's ERROR result:
        # t="str" with the literal, never t="e" (seen in capture v1, row P-0004).
        return f'<c r="{ref}" t="str">{f}<v>{_esc(str(value))}</v></c>'
    return f'<c r="{ref}">{f}<v>{value!r}</v></c>'


def _esc(s: str) -> str:
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def make_export(
    path: Path,
    rows: list[tuple[str, int, str | None, str, str, Any]] = ROWS,
    *,
    uncached: str | None = None,
    as_value: str | None = None,
    bad_type: str | None = None,
    error_type: dict[str, int] | None = None,
    input_x2: Any = 30,
    length: dict[str, int] | None = None,
) -> Path:
    """Write a SYNTHETIC export shaped like a Google Sheets xlsx download."""
    shared: list[str] = []
    xml_rows = []
    for case_id, row, _suite, formula, kind, value in rows:
        cells = [_cell(f"A{row}", "s", case_id, None, shared)]
        if case_id == uncached:
            cells.append(_cell(f"B{row}", None, None, formula, shared))
        elif case_id == as_value:
            cells.append(_cell(f"B{row}", kind, value, None, shared))
        else:
            cells.append(_cell(f"B{row}", kind, value, formula, shared))
        type_code = 2 if case_id == bad_type else TYPE_OF[kind]
        cells.append(_cell(f"C{row}", "n", type_code, f"=TYPE(B{row})", shared))
        err = ERROR_TYPE_OF.get(value, "") if kind in ("e", "estr") else ""
        if error_type and case_id in error_type:
            err = error_type[case_id]
        cells.append(
            _cell(f"D{row}", "n" if err else "str", err, f'=IFERROR(ERROR.TYPE(B{row}),"")', shared)
        )
        if kind == "blank" or (length and case_id in length):
            n = (length or {}).get(case_id, 0)
            cells.append(_cell(f"E{row}", "n", n, f'=LEN(B{row}&"")', shared))
        xml_rows.append(f'<row r="{row}">{"".join(cells)}</row>')
    main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
    rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
    sheet = f'<worksheet xmlns="{main}"><sheetData>{"".join(xml_rows)}</sheetData></worksheet>'
    sst = f'<sst xmlns="{main}">' + "".join(f"<si><t>{_esc(s)}</t></si>" for s in shared) + "</sst>"
    workbook = (
        f'<workbook xmlns="{main}" xmlns:r="{rel}"><sheets>'
        '<sheet name="Cases" sheetId="1" r:id="rId1"/>'
        '<sheet name="Inputs" sheetId="2" r:id="rId2"/>'
        "</sheets></workbook>"
    )
    rels = (
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Target="worksheets/sheet1.xml"/>'
        '<Relationship Id="rId2" Target="worksheets/sheet2.xml"/>'
        "</Relationships>"
    )
    inputs = (
        f'<worksheet xmlns="{main}"><sheetData>'
        + ("" if input_x2 is None else f'<row r="2"><c r="X2"><v>{input_x2}</v></c></row>')
        + "</sheetData></worksheet>"
    )
    with zipfile.ZipFile(path, "w") as z:
        z.writestr("xl/workbook.xml", workbook)
        z.writestr("xl/_rels/workbook.xml.rels", rels)
        z.writestr("xl/sharedStrings.xml", sst)
        z.writestr("xl/worksheets/sheet1.xml", sheet)
        z.writestr("xl/worksheets/sheet2.xml", inputs)
    return path


_UPLOAD_DIR = Path(__import__("tempfile").mkdtemp(prefix="bfc-upload-"))
# The synthetic UPLOADED workbook. Its literal cells (case ids, Inputs!X2) are
# what every export must return intact; its formula cells are not compared.
UPLOADED = make_export(_UPLOAD_DIR / "uploaded.xlsx")
INPUT_SHA = hashlib.sha256(UPLOADED.read_bytes()).hexdigest()


def _build(
    export: Path, req: dict[str, Any], prov: dict[str, Any], workbook: Path = UPLOADED
) -> dict[str, dict[str, Any]]:
    return bfc.build(export, req, prov, "0.39.0", workbook=workbook)


def provenance(export: Path, **override: str) -> dict[str, Any]:
    p = {
        "date": "2026-10-28",
        "capturer": "synthetic test input",
        "accountType": "none -- synthetic",
        "locale": "en_US",
        "timeZone": "UTC",
        "exportRoute": "written by test_build_formula_cases.py",
        "inputSha256": INPUT_SHA,
        "outputSha256": hashlib.sha256(export.read_bytes()).hexdigest(),
    }
    p.update(override)
    return p


# --- happy path ---------------------------------------------------------------


def test_a_trustworthy_export_becomes_one_suite_per_category(tmp_path: Path) -> None:
    export = make_export(tmp_path / "export.xlsx")
    suites = _build(export, request(), provenance(export))

    assert sorted(suites) == [
        "formula/eval-info",
        "formula/eval-math",
        "formula/eval-text",
        "formula/pricing",
    ]
    math_row = suites["formula/eval-math"]["cases"][0]
    assert math_row["id"] == "0001-e-sum"
    assert math_row["expected"] == {"value": {"t": "number", "v": 6}}
    assert math_row["tags"] == ["E-0001"]
    assert math_row["input"]["formulas"]["result"] == "=SUM(1,2,3)"
    assert "tolerance" not in math_row
    assert suites["formula/eval-info"]["cases"][0]["expected"] == {
        "value": {"t": "error", "v": "#N/A"}
    }
    assert suites["formula/eval-text"]["cases"][0]["expected"] == {
        "value": {"t": "string", "v": "A"}
    }
    pricing = suites["formula/pricing"]["cases"][0]
    assert pricing["id"] == "0001-a-a-grid-discount-vlookup"
    assert pricing["expected"] == {"value": {"t": "bool", "v": True}}
    assert pricing["tags"] == ["A-0001", "H-27"]


def test_canaries_are_guards_not_rows(tmp_path: Path) -> None:
    export = make_export(tmp_path / "export.xlsx")
    suites = _build(export, request(), provenance(export))
    tags = [t for s in suites.values() for c in s["cases"] for t in c["tags"]]
    assert "K-0001" not in tags
    assert "K-0002" not in tags


def test_the_manifest_names_google_sheets_and_the_capture(tmp_path: Path) -> None:
    export = make_export(tmp_path / "export.xlsx")
    manifest = _build(export, request(), provenance(export))["formula/eval-math"]["manifest"]
    contract = manifest["contract"]
    assert contract["reference"] == "google-sheets"
    assert "synthetic test input" in contract["referenceNote"]
    assert INPUT_SHA in contract["referenceNote"]
    assert contract["implementations"][0]["symbol"] == "FancyFormula\\Engine::evaluate"


def test_a_15_digit_export_keeps_the_default_tolerance_for_other_numbers(tmp_path: Path) -> None:
    rows = [r if r[0] != "K-0002" else (*r[:5], 0.3) for r in ROWS]
    export = make_export(tmp_path / "export.xlsx", rows)
    suites = _build(export, request(), provenance(export))
    row = suites["formula/eval-math"]["cases"][0]
    assert row["tolerance"] == pytest.approx(5e-15)
    assert "tolerance" not in suites["formula/eval-info"]["cases"][0]
    assert "15 significant digits" in suites["formula/eval-math"]["manifest"]["notes"][0]


TEN_DIGIT_CASES = [
    ("E-0122", "=SQRT(2)", 1.414213562, 5e-10),
    ("P-0007", "=2^50%", 1.414213562, 5e-10),
    ("E-0012", "=DIVIDE(1,3)", 0.3333333333, 5e-11),
]


def _precision_export(
    tmp_path: Path,
    capture_id: str,
    formula: str,
    value: Any,
    *,
    full_precision: bool = False,
    kind: str = "n",
) -> dict[str, dict[str, Any]]:
    rows = [row if row[0] != "K-0002" or full_precision else (*row[:5], 0.3) for row in ROWS]
    rows.append((capture_id, 8, "formula/eval-math", formula, kind, value))
    req = request()
    req["cases"].append(
        {
            "id": capture_id,
            "row": 8,
            "suite": "formula/eval-math",
            "formula": formula,
            "fn": "precision_probe",
            "request": {
                "version": 1,
                "formulas": {"result": formula},
                "outputs": {"result": {}},
                "trace": "none",
            },
        }
    )
    export = make_export(tmp_path / "precision.xlsx", rows)
    return _build(export, req, provenance(export))


@pytest.mark.parametrize(("capture_id", "formula", "captured", "tolerance"), TEN_DIGIT_CASES)
@pytest.mark.parametrize("full_precision", [False, True])
def test_audited_ten_digit_exports_keep_the_value_and_its_actual_precision(
    tmp_path: Path,
    capture_id: str,
    formula: str,
    captured: float,
    tolerance: float,
    full_precision: bool,
) -> None:
    suites = _precision_export(
        tmp_path, capture_id, formula, captured, full_precision=full_precision
    )
    row = next(row for row in suites["formula/eval-math"]["cases"] if row["tags"][0] == capture_id)
    assert row["expected"] == {"value": {"t": "number", "v": captured}}
    assert row["tolerance"] == tolerance
    # Independent arithmetic, not an answer from a formula implementation.
    with localcontext() as context:
        context.prec = 50
        exact = Decimal(1) / Decimal(3) if capture_id == "E-0012" else Decimal(2).sqrt()
        unit = Decimal(1).scaleb(exact.adjusted() - 9)
        assert exact.quantize(unit) == Decimal(str(captured))
        assert unit / 2 == Decimal(str(tolerance))
        assert abs(exact - Decimal(str(captured))) <= Decimal(str(tolerance))


@pytest.mark.parametrize(("capture_id", "formula", "captured", "tolerance"), TEN_DIGIT_CASES)
def test_a_listed_export_must_round_from_the_independent_exact_value(
    tmp_path: Path, capture_id: str, formula: str, captured: float, tolerance: float
) -> None:
    changed = float(Decimal(str(captured)) + Decimal(str(tolerance)) * 2)
    with pytest.raises(bfc.CaptureRefusedError, match=capture_id):
        _precision_export(tmp_path, capture_id, formula, changed)


def test_a_listed_id_cannot_be_reassigned_to_a_different_expression(tmp_path: Path) -> None:
    with pytest.raises(bfc.CaptureRefusedError, match="E-0122"):
        _precision_export(tmp_path, "E-0122", "=SQRT(3)", 1.414213562)


def test_a_listed_exact_expression_cannot_turn_into_a_text_result(tmp_path: Path) -> None:
    with pytest.raises(bfc.CaptureRefusedError, match="E-0012"):
        _precision_export(tmp_path, "E-0012", "=DIVIDE(1,3)", "0.3333333333", kind="str")


def test_an_unlisted_provably_cut_expression_requires_explicit_review(tmp_path: Path) -> None:
    with pytest.raises(bfc.CaptureRefusedError, match="E-9999"):
        _precision_export(tmp_path, "E-9999", "=DIVIDE(1,3)", 0.3333333333)


def test_an_unlisted_expression_with_more_precision_is_not_misclassified(tmp_path: Path) -> None:
    suites = _precision_export(
        tmp_path, "E-9999", "=DIVIDE(1,3)", 0.3333333333333333, full_precision=True
    )
    row = next(row for row in suites["formula/eval-math"]["cases"] if row["tags"][0] == "E-9999")
    assert "tolerance" not in row


def test_precision_is_not_guessed_from_the_number_of_printed_digits(tmp_path: Path) -> None:
    suites = _precision_export(tmp_path, "E-9999", "=UNPROVEN(7)", 1.23456789)
    row = next(row for row in suites["formula/eval-math"]["cases"] if row["tags"][0] == "E-9999")
    assert row["tolerance"] == bfc.tolerance_at_15_digits(1.23456789)
    note = " ".join(suites["formula/eval-math"]["manifest"]["notes"])
    assert "10 significant digits" in note
    assert "other expressions" in note


def _with_e0002(kind: str, value: Any) -> list[tuple[str, int, str | None, str, str, Any]]:
    return [r if r[0] != "E-0002" else (*r[:4], kind, value) for r in ROWS]


def test_an_error_sheets_stored_as_text_is_read_as_the_error(tmp_path: Path) -> None:
    # Google Sheets' xlsx download writes a formula's error result as t="str"
    # with the literal. TYPE (16) and ERROR.TYPE (6 for #NUM!) both vouch for it.
    export = make_export(tmp_path / "export.xlsx", _with_e0002("estr", "#NUM!"))
    suites = _build(export, request(), provenance(export))
    assert suites["formula/eval-info"]["cases"][0]["expected"] == {
        "value": {"t": "error", "v": "#NUM!"}
    }


def test_text_that_merely_looks_like_an_error_stays_text(tmp_path: Path) -> None:
    # ="#NUM!" is a 5-character string: TYPE says 2, so it must not become an error.
    export = make_export(tmp_path / "export.xlsx", _with_e0002("str", "#NUM!"))
    suites = _build(export, request(), provenance(export))
    assert suites["formula/eval-info"]["cases"][0]["expected"] == {
        "value": {"t": "string", "v": "#NUM!"}
    }


def test_refuses_a_text_error_whose_error_type_disagrees(tmp_path: Path) -> None:
    export = make_export(
        tmp_path / "x.xlsx", _with_e0002("estr", "#NUM!"), error_type={"E-0002": 7}
    )
    refused(tmp_path, export, provenance(export), "ERROR.TYPE")


def test_refuses_a_text_error_with_no_error_type(tmp_path: Path) -> None:
    export = make_export(
        tmp_path / "x.xlsx", _with_e0002("estr", "#NUM!"), error_type={"E-0002": ""}
    )
    refused(tmp_path, export, provenance(export), "ERROR.TYPE")


def test_a_blank_result_sheets_stored_as_empty_text_is_read_as_empty(tmp_path: Path) -> None:
    # Capture v2, E-0186: =IFERROR(NA()) came back t="str" with an empty <v>,
    # TYPE 1 (Sheets' TYPE of a blank) and LEN 0. That is a BLANK result.
    export = make_export(tmp_path / "export.xlsx", _with_e0002("blank", ""))
    suites = _build(export, request(), provenance(export))
    assert suites["formula/eval-info"]["cases"][0]["expected"] == {"value": {"t": "empty"}}


def test_an_empty_string_result_stays_an_empty_string(tmp_path: Path) -> None:
    # ="" is a zero-length STRING: TYPE says 2, so it must not become blank.
    export = make_export(tmp_path / "export.xlsx", _with_e0002("str", ""))
    suites = _build(export, request(), provenance(export))
    assert suites["formula/eval-info"]["cases"][0]["expected"] == {
        "value": {"t": "string", "v": ""}
    }


def test_refuses_a_blank_whose_length_probe_disagrees(tmp_path: Path) -> None:
    export = make_export(tmp_path / "x.xlsx", _with_e0002("blank", ""), length={"E-0002": 3})
    refused(tmp_path, export, provenance(export), "LEN")


def test_refuses_a_text_error_that_is_not_a_known_literal(tmp_path: Path) -> None:
    export = make_export(tmp_path / "x.xlsx", _with_e0002("estr", "#BOGUS!"))
    refused(tmp_path, export, provenance(export), "TYPE says")


def test_main_writes_suites_and_the_raw_artifacts(tmp_path: Path) -> None:
    export = make_export(tmp_path / "export.xlsx")
    req = tmp_path / "request.json"
    req.write_text(json.dumps(request()), encoding="utf-8")
    prov = tmp_path / "provenance.json"
    prov.write_text(json.dumps(provenance(export)), encoding="utf-8")
    out = tmp_path / "out"
    argv = [
        "--capture",
        str(export),
        "--request",
        str(req),
        "--provenance",
        str(prov),
        "--workbook",
        str(UPLOADED),
    ]
    code = bfc.main([*argv, "--since", "0.39.0", "--out", str(out)])
    assert code == 0
    table = json.loads((out / "eval-math" / "cases.json").read_text(encoding="utf-8"))
    assert table["suite"] == "formula/eval-math"
    assert (out / "eval-math" / "manifest.json").is_file()
    assert (out / "captures" / "v1" / "provenance.json").is_file()
    assert (out / "captures" / "v1" / "capture-v1-export.xlsx").read_bytes() == export.read_bytes()


# --- refusals: every guard, one test each ---------------------------------------


def refused(
    tmp_path: Path,
    export: Path,
    prov: dict[str, Any],
    match: str,
    req: dict[str, Any] | None = None,
) -> None:
    with pytest.raises(bfc.CaptureRefusedError, match=match):
        _build(export, req or request(), prov)


def test_refuses_a_formula_cell_with_no_cached_value(tmp_path: Path) -> None:
    export = make_export(tmp_path / "x.xlsx", uncached="E-0001")
    refused(tmp_path, export, provenance(export), "no cached value")


def test_refuses_a_formula_replaced_by_a_value(tmp_path: Path) -> None:
    export = make_export(tmp_path / "x.xlsx", as_value="E-0001")
    refused(tmp_path, export, provenance(export), "no longer a formula")


def test_refuses_a_wrong_canary(tmp_path: Path) -> None:
    rows = [r if r[0] != "K-0001" else (*r[:5], 3) for r in ROWS]
    export = make_export(tmp_path / "x.xlsx", rows)
    refused(tmp_path, export, provenance(export), "Canary K-0001")


def test_refuses_a_missing_case_id(tmp_path: Path) -> None:
    export = make_export(tmp_path / "x.xlsx", [r for r in ROWS if r[0] != "E-0002"])
    # build() stops at the literal-survival guard first: the id is a literal cell.
    refused(tmp_path, export, provenance(export), r"did not survive.*Cases!A5")
    # The id guard itself, which build() reaches only after that one.
    with pytest.raises(bfc.CaptureRefusedError, match=r"do not match request\.json"):
        bfc.collect(bfc.read_xlsx(export), request())


def test_refuses_an_unexpected_case_id(tmp_path: Path) -> None:
    rows = [*ROWS, ("E-0099", 8, "formula/eval-math", "=1", "n", 1)]
    export = make_export(tmp_path / "x.xlsx", rows)
    refused(tmp_path, export, provenance(export), "do not match request.json")


def test_refuses_a_duplicate_case_id(tmp_path: Path) -> None:
    rows = [*ROWS, ("E-0001", 8, "formula/eval-math", "=1", "n", 1)]
    export = make_export(tmp_path / "x.xlsx", rows)
    refused(tmp_path, export, provenance(export), "appears twice")


def test_refuses_a_case_on_the_wrong_row(tmp_path: Path) -> None:
    rows = [r if r[0] != "E-0001" else (r[0], 9, *r[2:]) for r in ROWS]
    export = make_export(tmp_path / "x.xlsx", rows)
    refused(tmp_path, export, provenance(export), r"did not survive.*Cases!A4")
    with pytest.raises(bfc.CaptureRefusedError, match="is on row 9"):
        bfc.collect(bfc.read_xlsx(export), request())


def test_refuses_a_type_probe_that_disagrees(tmp_path: Path) -> None:
    export = make_export(tmp_path / "x.xlsx", bad_type="E-0001")
    refused(tmp_path, export, provenance(export), "TYPE says")


def test_refuses_an_input_cell_sheets_dropped(tmp_path: Path) -> None:
    # Capture v1: Sheets kept A1 of an out-of-order row and silently dropped the
    # rest, so every formula reading them computed over blanks.
    export = make_export(tmp_path / "x.xlsx", input_x2=None)
    refused(tmp_path, export, provenance(export), r"did not survive.*Inputs!X2")


def test_refuses_an_input_cell_sheets_changed(tmp_path: Path) -> None:
    export = make_export(tmp_path / "x.xlsx", input_x2=31)
    refused(tmp_path, export, provenance(export), r"did not survive.*Inputs!X2")


def test_an_input_number_within_15_digits_survives(tmp_path: Path) -> None:
    # Sheets writes 30 as "30.0"; equal value, so it survives.
    export = make_export(tmp_path / "x.xlsx", input_x2="30.0")
    assert _build(export, request(), provenance(export))


def test_refuses_a_workbook_that_is_not_the_one_uploaded(tmp_path: Path) -> None:
    other = make_export(tmp_path / "other.xlsx", input_x2=99)
    export = make_export(tmp_path / "x.xlsx")
    with pytest.raises(bfc.CaptureRefusedError, match="sha256 mismatch"):
        _build(export, request(), provenance(export), workbook=other)


def test_refuses_the_wrong_locale(tmp_path: Path) -> None:
    export = make_export(tmp_path / "x.xlsx")
    refused(tmp_path, export, provenance(export, locale="en_GB"), "locale")


def test_refuses_the_wrong_time_zone(tmp_path: Path) -> None:
    export = make_export(tmp_path / "x.xlsx")
    refused(tmp_path, export, provenance(export, timeZone="Europe/London"), "time zone")


@pytest.mark.parametrize(
    "field", ["date", "capturer", "accountType", "locale", "timeZone", "exportRoute"]
)
def test_refuses_incomplete_provenance(tmp_path: Path, field: str) -> None:
    export = make_export(tmp_path / "x.xlsx")
    refused(tmp_path, export, provenance(export, **{field: " "}), f"missing {field}")


def test_refuses_an_upload_that_was_not_this_workbook(tmp_path: Path) -> None:
    export = make_export(tmp_path / "x.xlsx")
    refused(tmp_path, export, provenance(export, inputSha256="b" * 64), "not this capture")


def test_refuses_an_export_changed_after_provenance_was_recorded(tmp_path: Path) -> None:
    export = make_export(tmp_path / "x.xlsx")
    refused(tmp_path, export, provenance(export, outputSha256="c" * 64), "changed after")


def test_refuses_a_file_that_is_not_an_xlsx(tmp_path: Path) -> None:
    export = tmp_path / "x.xlsx"
    export.write_bytes(b"not a zip")
    refused(tmp_path, export, provenance(export), "not an xlsx")


def test_a_refusal_writes_nothing(tmp_path: Path) -> None:
    export = make_export(tmp_path / "x.xlsx", uncached="E-0002")
    req = tmp_path / "request.json"
    req.write_text(json.dumps(request()), encoding="utf-8")
    prov = tmp_path / "provenance.json"
    prov.write_text(json.dumps(provenance(export)), encoding="utf-8")
    out = tmp_path / "out"
    argv = [
        "--capture",
        str(export),
        "--request",
        str(req),
        "--provenance",
        str(prov),
        "--workbook",
        str(UPLOADED),
    ]
    assert bfc.main([*argv, "--since", "0.39.0", "--out", str(out)]) == 1
    assert not out.exists()
