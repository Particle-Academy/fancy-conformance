"""Author template/screens from fancy-template SPEC 9.1, before its implementations.

Expected values below are the contract, not output captured from any runtime.
Run from any directory; only this suite is written.
"""

from copy import deepcopy
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SINCE = "0.73.0"
CASES = []
TEXT = {"heading": [{"path": "children.*", "encode": "text"}]}
VALUE = {"table": [{"path": "props.rows.*.*", "encode": "value"}]}
CHART = {"echart": [
    {"path": "props.option.xAxis.data.*", "encode": "value"},
    {"path": "props.option.series.*.data.*", "encode": "value"},
    {"path": "props.option.series.*.data.*.value", "encode": "value"},
    {"path": "props.option.series.*.data.*.name", "encode": "value"},
]}
REFUSED = ["formatter", "valueFormatter", "link", "sublink", "href", "xlinkHref",
           "xlink:href", "src", "srcSet", "srcDoc", "action", "formAction", "poster",
           "html", "innerHTML", "dangerouslySetInnerHTML", "style", "extraCssText"]


def template(document, variables=None):
    return {"fancyTemplate": 1, "writer": "fancy-screens", "variables": variables or {}, "document": document}


def add(slug, title, document, expected, *, variables=None, data=None, fields=TEXT,
        fn="render", options=None, envelope=None, tags=()):
    given = {"template": envelope or template(document, variables), "data": data or {}}
    if options is not None:
        given["options"] = options
    elif fields is not None:
        given["options"] = {"screenFields": fields}
    CASES.append({"id": f"{len(CASES) + 1:04d}-{slug}", "title": title, "since": SINCE,
                  "tags": ["template", "screens", *tags], "fn": fn, "input": given,
                  "expected": expected, "notes": "Authored from fancy-template SPEC.md section 9.1; no runtime output used."})


def ok(document):
    return {"ok": True, "document": document}


def error(code, path):
    return {"ok": False, "code": code, "path": path}


def value_case(slug, title, declared, data, expected, *, token="{{ item }}"):
    add(slug, title, {"type": "table", "props": {"rows": [[token]]}}, expected,
        variables={"item": declared}, data=data, fields=VALUE, tags=("value",))


HEADING = {"type": "heading", "children": ["{{ name }}"]}
NAME = {"name": {"type": "string"}}
add("heading-text", "Listed child text is filled", HEADING,
    ok({"type": "heading", "children": ["Ada"]}), variables=NAME, data={"name": "Ada"})
add("hostile-text", "Text preserves hostile values as text", HEADING,
    ok({"type": "heading", "children": ['<script>bad()</script> {{ ignored }} & "x"']}),
    variables=NAME, data={"name": '<script>bad()</script> {{ ignored }} & "x"'})
add("inspect-listed", "Inspect accepts a listed field without data", HEADING,
    {"issues": []}, variables=NAME, fn="inspect")
add("validate-present", "validateData accepts declared values with the writer selected", HEADING,
    {"errors": []}, variables=NAME, data={"name": "Ada"}, fn="validateData")
add("preview-example", "Preview uses the same host field list", HEADING,
    ok({"type": "heading", "children": ["Example"]}),
    variables={"name": {"type": "string", "example": "Example"}}, fn="preview")
add("missing-list", "No host list refuses tokens", HEADING,
    error("TOKEN_FORBIDDEN_FIELD", "/document/children/0"), variables=NAME, fields=None)
add("empty-map", "An empty host map authorizes nothing", HEADING,
    error("TOKEN_FORBIDDEN_FIELD", "/document/children/0"), variables=NAME, fields={})
add("empty-list-map", "An empty list is the same empty map in every language", HEADING,
    error("TOKEN_FORBIDDEN_FIELD", "/document/children/0"), variables=NAME, fields=[])
add("unlisted-component", "A different component cannot borrow a heading list",
    {"type": "other", "children": ["{{ name }}"]}, error("TOKEN_FORBIDDEN_FIELD", "/document/children/0"), variables=NAME)
add("unlisted-field", "A listed component cannot fill a different field",
    {"type": "heading", "props": {"title": "{{ name }}"}}, error("TOKEN_FORBIDDEN_FIELD", "/document/props/title"), variables=NAME)
add("literal-unlisted", "Token-free unknown components are copied",
    {"type": "other", "id": "stable", "props": {"n": 1}},
    ok({"type": "other", "id": "stable", "props": {"n": 1}}), fields=None)
add("envelope-list-refused", "A stored template cannot authorize itself", HEADING,
    error("TEMPLATE_SHAPE", "/screenFields"), variables=NAME, fields=None,
    envelope={**template(HEADING, NAME), "screenFields": TEXT})
for key in ("type", "id"):
    document = {"type": "heading", key: "{{ name }}"}
    add(f"node-{key}-forbidden", f"A listed node {key} still cannot take a token", document,
        error("TOKEN_FORBIDDEN_FIELD", f"/document/{key}"), variables=NAME,
        fields={"heading": [{"path": key, "encode": "text"}]})
add("key-forbidden", "A token in a key is never a field substitution",
    {"type": "heading", "props": {"{{ name }}": "literal"}},
    error("TOKEN_IN_KEY", "/document/props/{{ name }}"), variables=NAME,
    fields={"heading": [{"path": "props.*", "encode": "text"}]})
add("nested-own-type", "A nested node cannot borrow a parent's broad wildcard",
    {"type": "panel", "children": [{"type": "other", "props": {"value": "{{ name }}"}}]},
    error("TOKEN_FORBIDDEN_FIELD", "/document/children/0/props/value"), variables=NAME,
    fields={"panel": [{"path": "children.*.props.value", "encode": "text"}]})
add("nested-listed", "A nested heading uses its own list",
    {"type": "panel", "children": [HEADING]},
    ok({"type": "panel", "children": [{"type": "heading", "children": ["Ada"]}]}),
    variables=NAME, data={"name": "Ada"})
add("component-case-sensitive", "Component lists match case-sensitively", HEADING,
    error("TOKEN_FORBIDDEN_FIELD", "/document/children/0"), variables=NAME,
    fields={"Heading": TEXT["heading"]})
add("path-case-sensitive", "Ordinary field paths match case-sensitively", HEADING,
    error("TOKEN_FORBIDDEN_FIELD", "/document/children/0"), variables=NAME,
    fields={"heading": [{"path": "Children.*", "encode": "text"}]})

for value, declaration, name in [(0, "number", "zero"), (12.5, "number", "number"),
                                  (False, "boolean", "false"), (True, "boolean", "true"),
                                  ("1062.4900", "string", "decimal-string"),
                                  (9007199254740991, "integer", "safe-integer")]:
    value_case(name, f"A whole value token preserves {name}", {"type": declaration}, {"item": value},
               ok({"type": "table", "props": {"rows": [[value]]}}))
value_case("value-surrounded", "Surrounding text makes a value token a string", {"type": "number"}, {"item": 12},
           ok({"type": "table", "props": {"rows": [["n=12"]]}}), token="n={{ item }}")
value_case("value-after-filter", "The filtered result determines the kept type", {"type": "number"}, {"item": 12},
           ok({"type": "table", "props": {"rows": [["12.00"]]}}), token="{{ item | number:2 }}")
value_case("default-missing", "An absent measurement becomes a dash, not zero", {"type": "number"}, {},
           ok({"type": "table", "props": {"rows": [["-"]]}}), token='{{ item | default:"-" }}')
value_case("default-zero", "A present real zero is still a number", {"type": "number"}, {"item": 0},
           ok({"type": "table", "props": {"rows": [[0]]}}), token='{{ item | default:"-" }}')
value_case("null-not-missing", "Null is a data error even with a default", {"type": "number"}, {"item": None},
           error("DATA_TYPE", "/item"), token='{{ item | default:"-" }}')
for value, slug in [(9007199254740992, "unsafe-positive"), (-9007199254740992, "unsafe-negative")]:
    value_case(slug, "An unsafe numeric value must be sent as a string", {"type": "number"}, {"item": value},
               error("VALUE_UNSAFE_NUMBER", "/document/props/rows/0/0"))
value_case("large-string", "A large integer string stays exactly a string", {"type": "string"},
           {"item": "9007199254740992"}, ok({"type": "table", "props": {"rows": [["9007199254740992"]]}}))
for value, declaration, slug in [([1], {"type": "array", "items": {"type": "number"}}, "list"),
                                 ({"n": 1}, {"type": "object", "properties": {"n": {"type": "number"}}}, "object")]:
    value_case(f"value-refuses-{slug}", f"Value cannot inject a {slug}", declaration, {"item": value},
               error("TEMPLATE_NOT_SCALAR", "/document/props/rows/0/0"))
add("unsafe-literal-number", "The new encoding also refuses an unsafe literal number",
    {"type": "table", "props": {"rows": [[9007199254740992]]}},
    error("VALUE_UNSAFE_NUMBER", "/document/props/rows/0/0"), fields=VALUE)

add("category-axis", "Categories stay strings and a real zero differs from a missing value",
    {"type": "echart", "props": {"option": {"xAxis": {"data": ["{{ label }}"]}, "series": [
        {"type": "bar", "data": ['{{ zero | default:"-" }}', '{{ missing | default:"-" }}']}]}}},
    ok({"type": "echart", "props": {"option": {"xAxis": {"data": ["001"]}, "series": [
        {"type": "bar", "data": [0, "-"]}]}}}),
    variables={"label": {"type": "string"}, "zero": {"type": "number"}, "missing": {"type": "number"}},
    data={"label": "001", "zero": 0}, fields=CHART)
add("pie-data-objects", "Pie fields are matched inside props, not mistaken for schema nodes",
    {"type": "echart", "props": {"option": {"series": [{"type": "pie", "data": [
        {"name": "{{ name }}", "value": "{{ amount }}"}]}]}}},
    ok({"type": "echart", "props": {"option": {"series": [{"type": "pie", "data": [
        {"name": "<not markup>", "value": 4.5}]}]}}}),
    variables={"name": {"type": "string"}, "amount": {"type": "number"}},
    data={"name": "<not markup>", "amount": 4.5}, fields=CHART)
add("chart-unsafe-wildcard", "Unsafe names are checked inside ECharts props data at every depth",
    {"type": "echart", "props": {"option": {"series": [{"type": "pie", "tooltip": {"FoRmAtTeR": "{{ name }}"}}]}}},
    error("TOKEN_UNSAFE_FIELD", "/document/props/option/series/0/tooltip/FoRmAtTeR"), variables=NAME,
    fields={"echart": [{"path": "props.option.series.*.tooltip.*", "encode": "text"}]})
add("chart-unsafe-option", "An axis field rule cannot explicitly name a refused nested key",
    {"type": "echart"}, error("OPTION_FIELDS", "/screenFields/echart/0/path"),
    fields={"echart": [{"path": "props.option.xAxis.axisLabel.FoRmAtTeR", "encode": "text"}]})
add("markdown-escape", "Markdown escapes filled punctuation, preserving the author's markup",
    {"type": "markdown", "props": {"value": "**Hello** {{ name }}"}},
    ok({"type": "markdown", "props": {"value": "**Hello** \\<b\\>\\*x\\*\\[a\\]\\(b\\)"}}),
    variables=NAME, data={"name": "<b>*x*[a](b)"},
    fields={"markdown": [{"path": "props.value", "encode": "markdown"}]})
add("markdown-children", "A markdown component may explicitly list child text", HEADING | {"type": "markdown"},
    ok({"type": "markdown", "children": ["\\*hello\\*"]}), variables=NAME, data={"name": "*hello*"},
    fields={"markdown": [{"path": "children.*", "encode": "markdown"}]})

for name in REFUSED:
    other_case=name.swapcase()
    add("unsafe-"+name.lower().replace(":", "-"), "Every refused name is case-insensitive: "+name,
        {"type": "heading", "props": {other_case: {"value": "{{ name }}"}}},
        error("TOKEN_UNSAFE_FIELD", f"/document/props/{other_case}/value"), variables=NAME,
        fields={"heading": [{"path": "props.*.*", "encode": "text"}]}, tags=("unsafe",))
    add("option-unsafe-"+name.lower().replace(":", "-"), "Options cannot explicitly list "+name,
        {"type": "heading"}, error("OPTION_FIELDS", "/screenFields/heading/0/path"),
        fields={"heading": [{"path": "props."+other_case+".value", "encode": "text"}]}, tags=("options", "unsafe"))
for name in ("onClick", "onLoad"):
    add("event-"+name.lower(), "A wildcard cannot authorize an event handler",
        {"type": "heading", "props": {name: "{{ name }}"}},
        error("TOKEN_UNSAFE_FIELD", f"/document/props/{name}"), variables=NAME,
        fields={"heading": [{"path": "props.*", "encode": "text"}]}, tags=("unsafe",))
add("option-event", "Explicit event fields are invalid options", {"type": "heading"},
    error("OPTION_FIELDS", "/screenFields/heading/0/path"),
    fields={"heading": [{"path": "props.onClick", "encode": "text"}]})
for key in ("online_orders", "onset", "url"):
    add("ordinary-"+key, "An ordinary listed column stays usable: "+key,
        {"type": "table", "props": {key: "{{ name }}"}},
        ok({"type": "table", "props": {key: "example.com"}}), variables=NAME, data={"name": "example.com"},
        fields={"table": [{"path": "props."+key, "encode": "text"}]})

bad_options = [
    ("map-string", "bad", "/screenFields"),
    ("map-list", ["bad"], "/screenFields"),
    ("rules-object", {"heading": {"path": "children.*", "encode": "text"}}, "/screenFields/heading"),
    ("rule-string", {"heading": ["bad"]}, "/screenFields/heading/0"),
    ("missing-path", {"heading": [{"encode": "text"}]}, "/screenFields/heading/0/path"),
    ("empty-path", {"heading": [{"path": "", "encode": "text"}]}, "/screenFields/heading/0/path"),
    ("empty-segment", {"heading": [{"path": "props..value", "encode": "text"}]}, "/screenFields/heading/0/path"),
    ("recursive-wildcard", {"heading": [{"path": "props.**", "encode": "text"}]}, "/screenFields/heading/0/path"),
    ("encoding", {"heading": [{"path": "props.value", "encode": "html"}]}, "/screenFields/heading/0/encode"),
    ("missing-encoding", {"heading": [{"path": "props.value"}]}, "/screenFields/heading/0/encode"),
    ("extra-rule-key", {"heading": [{"path": "props.value", "encode": "text", "extra": True}]}, "/screenFields/heading/0/extra"),
    ("children-value", {"heading": [{"path": "children.*", "encode": "value"}]}, "/screenFields/heading/0/encode"),
    ("wildcard-children-value", {"heading": [{"path": "*.*", "encode": "value"}]}, "/screenFields/heading/0/encode"),
]
for slug, fields, at in bad_options:
    add("option-"+slug, "Invalid field options refuse before rendering: "+slug,
        {"type": "heading"}, error("OPTION_FIELDS", at), fields=fields, tags=("options",))

ROWS = {"rows": {"type": "array", "items": {"type": "object", "properties": {"name": {"type": "string"}}}}}
DATA = {"rows": [{"name": "A"}, {"name": "B"}]}
NODE = {"$each": "rows", "$as": "row", "type": "heading", "children": ["{{ row.name }}"]}
add("each-node", "Repeated nodes without literal ids keep order", {"type": "panel", "children": [NODE]},
    ok({"type": "panel", "children": [{"type": "heading", "children": ["A"]}, {"type": "heading", "children": ["B"]}]}),
    variables=ROWS, data=DATA)
add("each-id", "A repeated node's literal id is refused", {"type": "panel", "children": [NODE | {"id": "same"}]},
    error("DIRECTIVE_DUPLICATE_ID", "/document/children/0/id"), variables=ROWS, data=DATA)
add("each-descendant-id", "A descendant's literal id repeats too",
    {"type": "panel", "children": [{"$each": "rows", "$as": "row", "type": "panel", "children": [
        {"type": "heading", "id": "same", "children": ["{{ row.name }}"]}]}]},
    error("DIRECTIVE_DUPLICATE_ID", "/document/children/0/children/0/id"), variables=ROWS, data=DATA)
add("each-empty-still-id", "An empty loop cannot make a duplicate-id template safe",
    {"type": "panel", "children": [NODE | {"id": "same"}]},
    error("DIRECTIVE_DUPLICATE_ID", "/document/children/0/id"), variables=ROWS, data={"rows": []})
add("value-splice-node", "A node inside $value uses its own component list",
    {"type": "panel", "children": [{"$each": "rows", "$as": "row", "$value": {"type": "heading", "children": ["{{ row.name }}"]}}]},
    ok({"type": "panel", "children": [{"type": "heading", "children": ["A"]}, {"type": "heading", "children": ["B"]}]}),
    variables=ROWS, data=DATA)
add("value-splice-id", "A literal id in a repeated $value node is refused",
    {"type": "panel", "children": [{"$each": "rows", "$as": "row", "$value": {"type": "heading", "id": "same"}}]},
    error("DIRECTIVE_DUPLICATE_ID", "/document/children/0/$value/id"), variables=ROWS, data=DATA)
STRINGS = {"names": {"type": "array", "items": {"type": "string"}}}
add("value-splice-strings", "A child-text splice matches the real children path",
    {"type": "heading", "children": [{"$each": "names", "$value": "{{ item }}"}]},
    ok({"type": "heading", "children": ["A", "B"]}), variables=STRINGS, data={"names": ["A", "B"]})
GROUP = {"$each": "names", "$spread": True, "$value": [
    {"type": "heading", "children": ["{{ item }}"]}, {"type": "heading", "children": ["end"]}]}
add("spread-group", "A spread emits sibling schema nodes flat and in order",
    {"type": "panel", "children": [GROUP]},
    ok({"type": "panel", "children": [{"type": "heading", "children": ["A"]}, {"type": "heading", "children": ["end"]},
                                         {"type": "heading", "children": ["B"]}, {"type": "heading", "children": ["end"]}]}),
    variables=STRINGS, data={"names": ["A", "B"]})
group_id=deepcopy(GROUP)
group_id["$value"][0]["id"]="same"
add("spread-id", "A literal id in a spread group is refused", {"type": "panel", "children": [group_id]},
    error("DIRECTIVE_DUPLICATE_ID", "/document/children/0/$value/0/id"), variables=STRINGS, data={"names": ["A"]})
for spread in (False, True):
    node={"type": "heading", "props": {"href": "{{ item }}"}}
    item={"$each": "names", "$value": [node] if spread else node}
    if spread:
        item["$spread"]=True
    add("unsafe-in-"+("spread" if spread else "value"), "Directive wrappers do not hide unsafe fields",
        {"type": "panel", "children": [item]},
        error("TOKEN_UNSAFE_FIELD", "/document/children/0/$value"+("/0" if spread else "")+"/props/href"),
        variables=STRINGS, data={"names": ["A"]}, fields={"heading": [{"path": "props.*", "encode": "text"}]})
add("spread-unlisted", "Spreading a node does not authorize its unknown type",
    {"type": "panel", "children": [{"$each": "names", "$spread": True, "$value": [
        {"type": "other", "children": ["{{ item }}"]}]}]},
    error("TOKEN_FORBIDDEN_FIELD", "/document/children/0/$value/0/children/0"), variables=STRINGS, data={"names": ["A"]})
add("token-bound", "The screens field list does not bypass the token bound", HEADING,
    error("TEMPLATE_TOO_MANY_TOKENS", ""), variables=NAME, data={"name": "A"},
    options={"screenFields": TEXT, "limits": {"tokens": 0}}, tags=("bounds",))
add("iteration-bound", "A screen splice shares the existing iteration counter",
    {"type": "heading", "children": [{"$each": "names", "$value": "{{ item }}"}]},
    error("RENDER_TOO_MANY_ITERATIONS", "/document/children/0/$each"), variables=STRINGS, data={"names": ["A", "B"]},
    options={"screenFields": TEXT, "limits": {"iterations": 1}}, tags=("bounds",))
add("output-bound", "A listed value cannot bypass the output-byte limit", HEADING,
    error("RENDER_TOO_LARGE", ""), variables=NAME, data={"name": "abcdef"},
    options={"screenFields": TEXT, "limits": {"outputBytes": 1}}, tags=("bounds",))

suite=ROOT/"suites/template/screens"
suite.mkdir(parents=True,exist_ok=True)
manifest={"$schema":"../../../schema/suite-manifest.schema.json", "suite":"template/screens",
          "title":"App-authorized fancy-screens fields, typed chart data and safe repetition", "since":SINCE,
          "caseFormat":"table", "cases":"cases.json", "contract":{
              "functions":{"inspect":"inspect(template, options?) -> issues", "validateData":"validateData(template, data, options?) -> errors",
                           "preview":"preview(template, options?) -> document", "render":"render(template, data, options?) -> document or code/path"},
              "summary":"fancy-template SPEC.md 9.1; app-owned field permissions and identical values in PHP, TypeScript and Python.",
              "reference":"authored", "referenceNote":"Hand-written from council fancy-dev-kit-0017's approved contract, 2026-12-28, before any implementation; never derived from an engine's output.",
              "implementations":[{"language":lang,"package":package} for lang,package in [
                  ("php","particle-academy/fancy-template"),("node","@particle-academy/fancy-template"),("python","fancy-template")]]},
          "notes":["Generated by scripts/build-template-screens-cases.py; edit the authored inputs and expectations there.",
                   "No row is skipped. All three consumers must inventory these exact ids, refusing a missing or extra row.",
                   "No document engine is copied here. Guard discrimination belongs to fancy-template/scripts/sabotage.py.",
                   "Existing template suites and writer goldens are not regenerated or changed."]}
for name,value in [("manifest.json",manifest),("cases.json",{"$schema":"../../../schema/case-table.schema.json","suite":"template/screens","cases":CASES})]:
    (suite/name).write_bytes((json.dumps(value,ensure_ascii=False,indent=2)+"\n").encode())
print(f"template/screens: {len(CASES)} authored rows")
