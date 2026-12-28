"""Author template/screens from fancy-template SPEC 9.1, before its implementations.

Expected values below are the contract, not output captured from any runtime.
Run from any directory; only this suite is written.
"""

import json
from copy import deepcopy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SINCE = "0.73.0"
CASES = []
TEXT = {"heading": [{"path": "children.*", "encode": "text"}]}
VALUE = {"table": [{"path": "props.rows.*.*", "encode": "value"}]}
CHART = {
    "echart": [
        {"path": "props.option.xAxis.data.*", "encode": "value"},
        {"path": "props.option.series.*.data.*", "encode": "value"},
        {"path": "props.option.series.*.data.*.value", "encode": "value"},
        {"path": "props.option.series.*.data.*.name", "encode": "value"},
    ]
}
REFUSED = [
    "formatter",
    "valueFormatter",
    "link",
    "sublink",
    "href",
    "xlinkHref",
    "xlink:href",
    "src",
    "srcSet",
    "srcDoc",
    "action",
    "formAction",
    "poster",
    "html",
    "innerHTML",
    "dangerouslySetInnerHTML",
    "style",
    "extraCssText",
]


def template(document, variables=None):
    return {
        "fancyTemplate": 1,
        "writer": "fancy-screens",
        "variables": variables or {},
        "document": document,
    }


def add(
    slug,
    title,
    document,
    expected,
    *,
    variables=None,
    data=None,
    fields=TEXT,
    fn="render",
    options=None,
    envelope=None,
    tags=(),
):
    given = {
        "template": envelope or template(document, variables),
        "data": data if data is not None else {},
    }
    if options is not None:
        given["options"] = options
    elif fields is not None:
        given["options"] = {"screenFields": fields}
    CASES.append(
        {
            "id": f"{len(CASES) + 1:04d}-{slug}",
            "title": title,
            "since": SINCE,
            "tags": ["template", "screens", *tags],
            "fn": fn,
            "input": given,
            "expected": expected,
            "notes": "Authored from fancy-template SPEC.md section 9.1; no runtime output used.",
        }
    )


def ok(document):
    return {"ok": True, "document": document}


def error(code, path):
    return {"ok": False, "code": code, "path": path}


def value_case(slug, title, declared, data, expected, *, token="{{ item }}"):
    add(
        slug,
        title,
        {"type": "table", "props": {"rows": [[token]]}},
        expected,
        variables={"item": declared},
        data=data,
        fields=VALUE,
        tags=("value",),
    )


HEADING = {"type": "heading", "children": ["{{ name }}"]}
NAME = {"name": {"type": "string"}}
add(
    "heading-text",
    "Listed child text is filled",
    HEADING,
    ok({"type": "heading", "children": ["Ada"]}),
    variables=NAME,
    data={"name": "Ada"},
)
add(
    "hostile-text",
    "Text preserves hostile values as text",
    HEADING,
    ok({"type": "heading", "children": ['<script>bad()</script> {{ ignored }} & "x"']}),
    variables=NAME,
    data={"name": '<script>bad()</script> {{ ignored }} & "x"'},
)
add(
    "inspect-listed",
    "Inspect accepts a listed field without data",
    HEADING,
    {"issues": []},
    variables=NAME,
    fn="inspect",
)
add(
    "validate-present",
    "validateData accepts declared values with the writer selected",
    HEADING,
    {"errors": []},
    variables=NAME,
    data={"name": "Ada"},
    fn="validateData",
)
add(
    "preview-example",
    "Preview uses the same host field list",
    HEADING,
    ok({"type": "heading", "children": ["Example"]}),
    variables={"name": {"type": "string", "example": "Example"}},
    fn="preview",
)
add(
    "missing-list",
    "No host list refuses tokens",
    HEADING,
    error("TOKEN_FORBIDDEN_FIELD", "/document/children/0"),
    variables=NAME,
    fields=None,
)
add(
    "empty-map",
    "An empty host map authorizes nothing",
    HEADING,
    error("TOKEN_FORBIDDEN_FIELD", "/document/children/0"),
    variables=NAME,
    fields={},
)
add(
    "empty-list-map",
    "An empty list is the same empty map in every language",
    HEADING,
    error("TOKEN_FORBIDDEN_FIELD", "/document/children/0"),
    variables=NAME,
    fields=[],
)
add(
    "unlisted-component",
    "A different component cannot borrow a heading list",
    {"type": "other", "children": ["{{ name }}"]},
    error("TOKEN_FORBIDDEN_FIELD", "/document/children/0"),
    variables=NAME,
)
add(
    "unlisted-field",
    "A listed component cannot fill a different field",
    {"type": "heading", "props": {"title": "{{ name }}"}},
    error("TOKEN_FORBIDDEN_FIELD", "/document/props/title"),
    variables=NAME,
)
add(
    "literal-unlisted",
    "Token-free unknown components are copied",
    {"type": "other", "id": "stable", "props": {"n": 1}},
    ok({"type": "other", "id": "stable", "props": {"n": 1}}),
    fields=None,
)
add(
    "envelope-list-refused",
    "A stored template cannot authorize itself",
    HEADING,
    error("TEMPLATE_SHAPE", "/screenFields"),
    variables=NAME,
    fields=None,
    envelope={**template(HEADING, NAME), "screenFields": TEXT},
)
for key in ("type", "id"):
    document = {"type": "heading", key: "{{ name }}"}
    add(
        f"node-{key}-forbidden",
        f"A listed node {key} still cannot take a token",
        document,
        error("TOKEN_FORBIDDEN_FIELD", f"/document/{key}"),
        variables=NAME,
        fields={"heading": [{"path": key, "encode": "text"}]},
    )
add(
    "key-forbidden",
    "A token in a key is never a field substitution",
    {"type": "heading", "props": {"{{ name }}": "literal"}},
    error("TOKEN_IN_KEY", "/document/props/{{ name }}"),
    variables=NAME,
    fields={"heading": [{"path": "props.*", "encode": "text"}]},
)
add(
    "nested-own-type",
    "A nested node cannot borrow a parent's broad wildcard",
    {"type": "panel", "children": [{"type": "other", "props": {"value": "{{ name }}"}}]},
    error("TOKEN_FORBIDDEN_FIELD", "/document/children/0/props/value"),
    variables=NAME,
    fields={"panel": [{"path": "children.*.props.value", "encode": "text"}]},
)
add(
    "nested-listed",
    "A nested heading uses its own list",
    {"type": "panel", "children": [HEADING]},
    ok({"type": "panel", "children": [{"type": "heading", "children": ["Ada"]}]}),
    variables=NAME,
    data={"name": "Ada"},
)
add(
    "component-case-sensitive",
    "Component lists match case-sensitively",
    HEADING,
    error("TOKEN_FORBIDDEN_FIELD", "/document/children/0"),
    variables=NAME,
    fields={"Heading": TEXT["heading"]},
)
add(
    "path-case-sensitive",
    "Ordinary field paths match case-sensitively",
    HEADING,
    error("TOKEN_FORBIDDEN_FIELD", "/document/children/0"),
    variables=NAME,
    fields={"heading": [{"path": "Children.*", "encode": "text"}]},
)

for value, declaration, name in [
    (0, "number", "zero"),
    (12.5, "number", "number"),
    (False, "boolean", "false"),
    (True, "boolean", "true"),
    ("1062.4900", "string", "decimal-string"),
    (9007199254740991, "integer", "safe-integer"),
]:
    value_case(
        name,
        f"A whole value token preserves {name}",
        {"type": declaration},
        {"item": value},
        ok({"type": "table", "props": {"rows": [[value]]}}),
    )
value_case(
    "value-surrounded",
    "Surrounding text makes a value token a string",
    {"type": "number"},
    {"item": 12},
    ok({"type": "table", "props": {"rows": [["n=12"]]}}),
    token="n={{ item }}",
)
value_case(
    "value-after-filter",
    "The filtered result determines the kept type",
    {"type": "number"},
    {"item": 12},
    ok({"type": "table", "props": {"rows": [["12.00"]]}}),
    token="{{ item | number:2 }}",
)
value_case(
    "default-missing",
    "An absent measurement becomes a dash, not zero",
    {"type": "number"},
    {},
    ok({"type": "table", "props": {"rows": [["-"]]}}),
    token='{{ item | default:"-" }}',
)
value_case(
    "default-zero",
    "A present real zero is still a number",
    {"type": "number"},
    {"item": 0},
    ok({"type": "table", "props": {"rows": [[0]]}}),
    token='{{ item | default:"-" }}',
)
value_case(
    "null-not-missing",
    "Null is a data error even with a default",
    {"type": "number"},
    {"item": None},
    error("DATA_TYPE", "/item"),
    token='{{ item | default:"-" }}',
)
for value, slug in [
    (9007199254740992.0, "unsafe-positive"),
    (-9007199254740992.0, "unsafe-negative"),
]:
    value_case(
        slug,
        "An unsafe numeric value must be sent as a string",
        {"type": "number"},
        {"item": value},
        error("VALUE_UNSAFE_NUMBER", "/document/props/rows/0/0"),
    )
value_case(
    "large-string",
    "A large integer string stays exactly a string",
    {"type": "string"},
    {"item": "9007199254740992"},
    ok({"type": "table", "props": {"rows": [["9007199254740992"]]}}),
)
for value, declaration, slug in [
    ([1], {"type": "array", "items": {"type": "number"}}, "list"),
    ({"n": 1}, {"type": "object", "properties": {"n": {"type": "number"}}}, "object"),
]:
    value_case(
        f"value-refuses-{slug}",
        f"Value cannot inject a {slug}",
        declaration,
        {"item": value},
        error("TEMPLATE_NOT_SCALAR", "/document/props/rows/0/0"),
    )
add(
    "unsafe-literal-number",
    "The new encoding also refuses an unsafe literal number",
    {"type": "table", "props": {"rows": [[9007199254740992.0]]}},
    error("VALUE_UNSAFE_NUMBER", "/document/props/rows/0/0"),
    fields=VALUE,
)

add(
    "category-axis",
    "Categories stay strings and a real zero differs from a missing value",
    {
        "type": "echart",
        "props": {
            "option": {
                "xAxis": {"data": ["{{ label }}"]},
                "series": [
                    {
                        "type": "bar",
                        "data": ['{{ zero | default:"-" }}', '{{ missing | default:"-" }}'],
                    }
                ],
            }
        },
    },
    ok(
        {
            "type": "echart",
            "props": {
                "option": {
                    "xAxis": {"data": ["001"]},
                    "series": [{"type": "bar", "data": [0, "-"]}],
                }
            },
        }
    ),
    variables={
        "label": {"type": "string"},
        "zero": {"type": "number"},
        "missing": {"type": "number"},
    },
    data={"label": "001", "zero": 0},
    fields=CHART,
)
add(
    "pie-data-objects",
    "Pie fields are matched inside props, not mistaken for schema nodes",
    {
        "type": "echart",
        "props": {
            "option": {
                "series": [
                    {"type": "pie", "data": [{"name": "{{ name }}", "value": "{{ amount }}"}]}
                ]
            }
        },
    },
    ok(
        {
            "type": "echart",
            "props": {
                "option": {
                    "series": [{"type": "pie", "data": [{"name": "<not markup>", "value": 4.5}]}]
                }
            },
        }
    ),
    variables={"name": {"type": "string"}, "amount": {"type": "number"}},
    data={"name": "<not markup>", "amount": 4.5},
    fields=CHART,
)
add(
    "chart-unsafe-wildcard",
    "Unsafe names are checked inside ECharts props data at every depth",
    {
        "type": "echart",
        "props": {"option": {"series": [{"type": "pie", "tooltip": {"FoRmAtTeR": "{{ name }}"}}]}},
    },
    error("TOKEN_UNSAFE_FIELD", "/document/props/option/series/0/tooltip/FoRmAtTeR"),
    variables=NAME,
    fields={"echart": [{"path": "props.option.series.*.tooltip.*", "encode": "text"}]},
)
add(
    "chart-unsafe-option",
    "An axis field rule cannot explicitly name a refused nested key",
    {"type": "echart"},
    error("OPTION_FIELDS", "/screenFields/echart/0/path"),
    fields={"echart": [{"path": "props.option.xAxis.axisLabel.FoRmAtTeR", "encode": "text"}]},
)
add(
    "markdown-escape",
    "Markdown escapes filled punctuation, preserving the author's markup",
    {"type": "markdown", "props": {"value": "**Hello** {{ name }}"}},
    ok({"type": "markdown", "props": {"value": "**Hello** \\<b\\>\\*x\\*\\[a\\]\\(b\\)"}}),
    variables=NAME,
    data={"name": "<b>*x*[a](b)"},
    fields={"markdown": [{"path": "props.value", "encode": "markdown"}]},
)
add(
    "markdown-children",
    "A markdown component may explicitly list child text",
    HEADING | {"type": "markdown"},
    ok({"type": "markdown", "children": ["\\*hello\\*"]}),
    variables=NAME,
    data={"name": "*hello*"},
    fields={"markdown": [{"path": "children.*", "encode": "markdown"}]},
)

for name in REFUSED:
    other_case = name.swapcase()
    add(
        "unsafe-" + name.lower().replace(":", "-"),
        "Every refused name is case-insensitive: " + name,
        {"type": "heading", "props": {other_case: {"value": "{{ name }}"}}},
        error("TOKEN_UNSAFE_FIELD", f"/document/props/{other_case}/value"),
        variables=NAME,
        fields={"heading": [{"path": "props.*.*", "encode": "text"}]},
        tags=("unsafe",),
    )
    add(
        "option-unsafe-" + name.lower().replace(":", "-"),
        "Options cannot explicitly list " + name,
        {"type": "heading"},
        error("OPTION_FIELDS", "/screenFields/heading/0/path"),
        fields={"heading": [{"path": "props." + other_case + ".value", "encode": "text"}]},
        tags=("options", "unsafe"),
    )
for name in ("onClick", "onLoad"):
    add(
        "event-" + name.lower(),
        "A wildcard cannot authorize an event handler",
        {"type": "heading", "props": {name: "{{ name }}"}},
        error("TOKEN_UNSAFE_FIELD", f"/document/props/{name}"),
        variables=NAME,
        fields={"heading": [{"path": "props.*", "encode": "text"}]},
        tags=("unsafe",),
    )
add(
    "option-event",
    "Explicit event fields are invalid options",
    {"type": "heading"},
    error("OPTION_FIELDS", "/screenFields/heading/0/path"),
    fields={"heading": [{"path": "props.onClick", "encode": "text"}]},
)
for key in ("online_orders", "onset", "url"):
    add(
        "ordinary-" + key,
        "An ordinary listed column stays usable: " + key,
        {"type": "table", "props": {key: "{{ name }}"}},
        ok({"type": "table", "props": {key: "example.com"}}),
        variables=NAME,
        data={"name": "example.com"},
        fields={"table": [{"path": "props." + key, "encode": "text"}]},
    )

bad_options = [
    ("map-string", "bad", "/screenFields"),
    ("map-list", ["bad"], "/screenFields"),
    (
        "rules-object",
        {"heading": {"path": "children.*", "encode": "text"}},
        "/screenFields/heading",
    ),
    ("rule-string", {"heading": ["bad"]}, "/screenFields/heading/0"),
    ("missing-path", {"heading": [{"encode": "text"}]}, "/screenFields/heading/0/path"),
    ("empty-path", {"heading": [{"path": "", "encode": "text"}]}, "/screenFields/heading/0/path"),
    (
        "empty-segment",
        {"heading": [{"path": "props..value", "encode": "text"}]},
        "/screenFields/heading/0/path",
    ),
    (
        "recursive-wildcard",
        {"heading": [{"path": "props.**", "encode": "text"}]},
        "/screenFields/heading/0/path",
    ),
    (
        "encoding",
        {"heading": [{"path": "props.value", "encode": "html"}]},
        "/screenFields/heading/0/encode",
    ),
    ("missing-encoding", {"heading": [{"path": "props.value"}]}, "/screenFields/heading/0/encode"),
    (
        "extra-rule-key",
        {"heading": [{"path": "props.value", "encode": "text", "extra": True}]},
        "/screenFields/heading/0/extra",
    ),
    (
        "children-value",
        {"heading": [{"path": "children.*", "encode": "value"}]},
        "/screenFields/heading/0/encode",
    ),
    (
        "wildcard-children-value",
        {"heading": [{"path": "*.*", "encode": "value"}]},
        "/screenFields/heading/0/encode",
    ),
]
for slug, fields, at in bad_options:
    add(
        "option-" + slug,
        "Invalid field options refuse before rendering: " + slug,
        {"type": "heading"},
        error("OPTION_FIELDS", at),
        fields=fields,
        tags=("options",),
    )

ROWS = {
    "rows": {
        "type": "array",
        "items": {"type": "object", "properties": {"name": {"type": "string"}}},
    }
}
DATA = {"rows": [{"name": "A"}, {"name": "B"}]}
NODE = {"$each": "rows", "$as": "row", "type": "heading", "children": ["{{ row.name }}"]}
add(
    "each-node",
    "Repeated nodes without literal ids keep order",
    {"type": "panel", "children": [NODE]},
    ok(
        {
            "type": "panel",
            "children": [
                {"type": "heading", "children": ["A"]},
                {"type": "heading", "children": ["B"]},
            ],
        }
    ),
    variables=ROWS,
    data=DATA,
)
add(
    "each-id",
    "A repeated node's literal id is refused",
    {"type": "panel", "children": [NODE | {"id": "same"}]},
    error("DIRECTIVE_DUPLICATE_ID", "/document/children/0/id"),
    variables=ROWS,
    data=DATA,
)
add(
    "each-descendant-id",
    "A descendant's literal id repeats too",
    {
        "type": "panel",
        "children": [
            {
                "$each": "rows",
                "$as": "row",
                "type": "panel",
                "children": [{"type": "heading", "id": "same", "children": ["{{ row.name }}"]}],
            }
        ],
    },
    error("DIRECTIVE_DUPLICATE_ID", "/document/children/0/children/0/id"),
    variables=ROWS,
    data=DATA,
)
add(
    "each-empty-still-id",
    "An empty loop cannot make a duplicate-id template safe",
    {"type": "panel", "children": [NODE | {"id": "same"}]},
    error("DIRECTIVE_DUPLICATE_ID", "/document/children/0/id"),
    variables=ROWS,
    data={"rows": []},
)
add(
    "value-splice-node",
    "A node inside $value uses its own component list",
    {
        "type": "panel",
        "children": [
            {
                "$each": "rows",
                "$as": "row",
                "$value": {"type": "heading", "children": ["{{ row.name }}"]},
            }
        ],
    },
    ok(
        {
            "type": "panel",
            "children": [
                {"type": "heading", "children": ["A"]},
                {"type": "heading", "children": ["B"]},
            ],
        }
    ),
    variables=ROWS,
    data=DATA,
)
add(
    "value-splice-id",
    "A literal id in a repeated $value node is refused",
    {
        "type": "panel",
        "children": [{"$each": "rows", "$as": "row", "$value": {"type": "heading", "id": "same"}}],
    },
    error("DIRECTIVE_DUPLICATE_ID", "/document/children/0/$value/id"),
    variables=ROWS,
    data=DATA,
)
STRINGS = {"names": {"type": "array", "items": {"type": "string"}}}
add(
    "value-splice-strings",
    "A child-text splice matches the real children path",
    {"type": "heading", "children": [{"$each": "names", "$value": "{{ item }}"}]},
    ok({"type": "heading", "children": ["A", "B"]}),
    variables=STRINGS,
    data={"names": ["A", "B"]},
)
GROUP = {
    "$each": "names",
    "$spread": True,
    "$value": [
        {"type": "heading", "children": ["{{ item }}"]},
        {"type": "heading", "children": ["end"]},
    ],
}
add(
    "spread-group",
    "A spread emits sibling schema nodes flat and in order",
    {"type": "panel", "children": [GROUP]},
    ok(
        {
            "type": "panel",
            "children": [
                {"type": "heading", "children": ["A"]},
                {"type": "heading", "children": ["end"]},
                {"type": "heading", "children": ["B"]},
                {"type": "heading", "children": ["end"]},
            ],
        }
    ),
    variables=STRINGS,
    data={"names": ["A", "B"]},
)
group_id = deepcopy(GROUP)
group_id["$value"][0]["id"] = "same"
add(
    "spread-id",
    "A literal id in a spread group is refused",
    {"type": "panel", "children": [group_id]},
    error("DIRECTIVE_DUPLICATE_ID", "/document/children/0/$value/0/id"),
    variables=STRINGS,
    data={"names": ["A"]},
)
for spread in (False, True):
    node = {"type": "heading", "props": {"href": "{{ item }}"}}
    item = {"$each": "names", "$value": [node] if spread else node}
    if spread:
        item["$spread"] = True
    add(
        "unsafe-in-" + ("spread" if spread else "value"),
        "Directive wrappers do not hide unsafe fields",
        {"type": "panel", "children": [item]},
        error(
            "TOKEN_UNSAFE_FIELD",
            "/document/children/0/$value" + ("/0" if spread else "") + "/props/href",
        ),
        variables=STRINGS,
        data={"names": ["A"]},
        fields={"heading": [{"path": "props.*", "encode": "text"}]},
    )
add(
    "spread-unlisted",
    "Spreading a node does not authorize its unknown type",
    {
        "type": "panel",
        "children": [
            {
                "$each": "names",
                "$spread": True,
                "$value": [{"type": "other", "children": ["{{ item }}"]}],
            }
        ],
    },
    error("TOKEN_FORBIDDEN_FIELD", "/document/children/0/$value/0/children/0"),
    variables=STRINGS,
    data={"names": ["A"]},
)
add(
    "token-bound",
    "The screens field list does not bypass the token bound",
    HEADING,
    error("TEMPLATE_TOO_MANY_TOKENS", ""),
    variables=NAME,
    data={"name": "A"},
    options={"screenFields": TEXT, "limits": {"tokens": 0}},
    tags=("bounds",),
)
add(
    "iteration-bound",
    "A screen splice shares the existing iteration counter",
    {"type": "heading", "children": [{"$each": "names", "$value": "{{ item }}"}]},
    error("RENDER_TOO_MANY_ITERATIONS", "/document/children/0/$each"),
    variables=STRINGS,
    data={"names": ["A", "B"]},
    options={"screenFields": TEXT, "limits": {"iterations": 1}},
    tags=("bounds",),
)
add(
    "output-bound",
    "A listed value cannot bypass the output-byte limit",
    HEADING,
    error("RENDER_TOO_LARGE", ""),
    variables=NAME,
    data={"name": "abcdef"},
    options={"screenFields": TEXT, "limits": {"outputBytes": 1}},
    tags=("bounds",),
)

# Review additions append ids; the first published draft's 112 ids never move.
for component in ("0", "12"):
    add(
        "numeric-component-" + component,
        "All-digit component names refuse identically in every language",
        HEADING,
        error("OPTION_FIELDS", "/screenFields"),
        fields={component: []},
    )
for component in ("constructor", "toString", "__proto__"):
    add(
        "own-keys-" + component.lower().replace("_", ""),
        "An unlisted prototype-looking type has no list",
        {"type": component, "children": ["{{ name }}"]},
        error("TOKEN_FORBIDDEN_FIELD", "/document/children/0"),
        variables=NAME,
        fields={},
    )
add(
    "listed-constructor",
    "An explicitly listed constructor component is an ordinary component",
    {"type": "constructor", "children": ["{{ name }}"]},
    ok({"type": "constructor", "children": ["Ada"]}),
    variables=NAME,
    data={"name": "Ada"},
    fields={"constructor": TEXT["heading"]},
)
legacy = template({"blocks": [{"type": "paragraph", "runs": [{"text": "{{ name }}"}]}]}, NAME)
legacy["writer"] = "last-word"
add(
    "other-writer-ignores-options",
    "Other writers ignore even malformed screenFields",
    {},
    ok({"blocks": [{"type": "paragraph", "runs": [{"text": "Ada"}]}]}),
    data={"name": "Ada"},
    options={"screenFields": "bad"},
    envelope=legacy,
)
for rules, slug in [([], "list"), ({}, "object")]:
    add(
        "empty-rules-" + slug,
        "An empty rule container authorizes no fields",
        HEADING,
        error("TOKEN_FORBIDDEN_FIELD", "/document/children/0"),
        variables=NAME,
        fields={"heading": rules},
    )
for document, slug in [
    ({"children": ["{{ name }}"]}, "missing"),
    ({"type": 7, "children": ["{{ name }}"]}, "number"),
]:
    add(
        "node-type-" + slug,
        "A node without a string type has no list",
        document,
        error("TOKEN_FORBIDDEN_FIELD", "/document/children/0"),
        variables=NAME,
    )
for encodings, expected, slug in [
    (["text", "value"], "7", "text-first"),
    (["value", "text"], 7, "value-first"),
]:
    add(
        "first-match-" + slug,
        "Field list order chooses the first matching encoding",
        {"type": "table", "props": {"rows": [["{{ item }}"]]}},
        ok({"type": "table", "props": {"rows": [[expected]]}}),
        variables={"item": {"type": "number"}},
        data={"item": 7},
        fields={
            "table": [{"path": "props.rows.*.*", "encode": encoding} for encoding in encodings]
        },
    )
add(
    "id-data-column",
    "A data column id is not a schema node id",
    {"type": "table", "props": {"rows": [{"id": "{{ row.id }}"}]}},
    ok({"type": "table", "props": {"rows": [{"id": 7}]}}),
    variables={"row": {"type": "object", "properties": {"id": {"type": "integer"}}}},
    data={"row": {"id": 7}},
    fields=VALUE,
)
add(
    "series-type-data",
    "A listed chart series type is props data",
    {"type": "echart", "props": {"option": {"series": [{"type": "{{ kind }}", "data": [1]}]}}},
    ok({"type": "echart", "props": {"option": {"series": [{"type": "bar", "data": [1]}]}}}),
    variables={"kind": {"type": "string"}},
    data={"kind": "bar"},
    fields={"echart": [{"path": "props.option.series.*.type", "encode": "value"}]},
)
add(
    "repeated-props-id",
    "A repeated props object can keep its literal data id",
    {
        "type": "table",
        "props": {"rows": [{"$each": "names", "id": "literal", "value": "{{ item }}"}]},
    },
    ok(
        {
            "type": "table",
            "props": {"rows": [{"id": "literal", "value": "A"}, {"id": "literal", "value": "B"}]},
        }
    ),
    variables=STRINGS,
    data={"names": ["A", "B"]},
    fields=VALUE,
)
for fields, slug in [(None, "no-map"), (TEXT, "unlisted-component")]:
    add(
        "unsafe-" + slug,
        "An unsafe field is still specifically unsafe without any field permission",
        {"type": "other", "props": {"href": "{{ name }}"}},
        error("TOKEN_UNSAFE_FIELD", "/document/props/href"),
        variables=NAME,
        fields=fields,
    )
add(
    "inspect-ordered-issues",
    "Inspect orders forbidden, unsafe and duplicate-id issues by the document",
    {
        "type": "panel",
        "props": {"unknown": "{{ name }}", "href": "{{ name }}"},
        "children": [{"$each": "names", "type": "heading", "id": "same"}],
    },
    {
        "issues": [
            {"code": "TOKEN_FORBIDDEN_FIELD", "path": "/document/props/unknown"},
            {"code": "TOKEN_UNSAFE_FIELD", "path": "/document/props/href"},
            {"code": "DIRECTIVE_DUPLICATE_ID", "path": "/document/children/0/id"},
        ]
    },
    variables=NAME | STRINGS,
    fields=None,
    fn="inspect",
)
for operation in ("inspect", "validateData", "preview"):
    add(
        "bad-options-" + operation.lower(),
        "Every API reads invalid host lists before proceeding",
        {"type": "heading"},
        error("OPTION_FIELDS", "/screenFields/heading/0/path"),
        fn=operation,
        fields={"heading": [{"path": "props.href", "encode": "text"}]},
    )
add(
    "option-list-order",
    "The first bad rule in list order is reported",
    {"type": "heading"},
    error("OPTION_FIELDS", "/screenFields/heading/0/path"),
    fields={
        "heading": [
            {"path": "props.href", "encode": "text"},
            {"path": "props.value", "encode": "html"},
        ]
    },
)
add(
    "option-map-order",
    "The app's map order is preserved instead of sorting its component names",
    {"type": "heading"},
    error("OPTION_FIELDS", "/screenFields/z/0/encode"),
    fields={
        "z": [{"path": "props.value", "encode": "html"}],
        "a": [{"path": "", "encode": "text"}],
    },
)
value_case(
    "float-one",
    "An integral float remains a JSON number",
    {"type": "number"},
    {"item": 1.0},
    ok({"type": "table", "props": {"rows": [[1.0]]}}),
)
value_case(
    "large-exponent",
    "A huge finite float is an unsafe numeric value",
    {"type": "number"},
    {"item": 1e300},
    error("VALUE_UNSAFE_NUMBER", "/document/props/rows/0/0"),
)
add(
    "large-literal-exponent",
    "A huge literal float is refused in a value field",
    {"type": "table", "props": {"rows": [[1e300]]}},
    error("VALUE_UNSAFE_NUMBER", "/document/props/rows/0/0"),
    fields=VALUE,
)
value_case(
    "value-whitespace",
    "Whitespace around a token is preserved as surrounding text",
    {"type": "number"},
    {"item": 7},
    ok({"type": "table", "props": {"rows": [[" 7 "]]}}),
    token=" {{ item }} ",
)
add(
    "component-named-link",
    "Refused keys do not forbid a component type called link",
    {"type": "panel", "children": [{"type": "link", "children": ["{{ name }}"]}]},
    ok({"type": "panel", "children": [{"type": "link", "children": ["Ada"]}]}),
    variables=NAME,
    data={"name": "Ada"},
    fields={"link": [{"path": "children.*", "encode": "text"}]},
)

value_case(
    "negative-zero-data",
    "The value encoding canonicalizes negative zero from data",
    {"type": "number"},
    {"item": -0.0},
    ok({"type": "table", "props": {"rows": [[0]]}}),
)
add(
    "negative-zero-literal",
    "A literal negative zero in a value-listed field is positive zero",
    {"type": "table", "props": {"rows": [[-0.0]]}},
    ok({"type": "table", "props": {"rows": [[0]]}}),
    fields=VALUE,
)

for name, slug in [("12", "numeric"), ("", "empty")]:
    for first in (False, True):
        entries = [("heading", [{"path": "", "encode": "text"}]), (name, [])]
        if first:
            entries.reverse()
        add(
            f"{slug}-name-{'first' if first else 'last'}-preflight",
            "Every component name is checked before any component rules",
            {"type": "heading", "children": ["literal"]},
            error("OPTION_FIELDS", "/screenFields"),
            fields=dict(entries),
        )

for suffix, given_map, output_map, error_keys in [
    ("forward", {"b": "B", "12": "N", "a": "A"}, {"12": "N", "b": "B", "a": "A"}, ["12", "b", "a"]),
    ("reverse", {"a": "A", "12": "N", "b": "B"}, {"12": "N", "a": "A", "b": "B"}, ["12", "a", "b"]),
]:
    tail = {key: value for key, value in given_map.items() if key != "12"}
    add(
        "component-map-order-" + suffix,
        "Component names are preflighted in either map order",
        {"type": "heading"},
        error("OPTION_FIELDS", "/screenFields"),
        fields={key: [] for key in given_map},
    )
    add(
        "rule-map-order-" + suffix,
        "Unknown rule keys follow Screens map order",
        {"type": "heading"},
        error("OPTION_FIELDS", "/screenFields/heading/0/12"),
        fields={"heading": [{"path": "children.*", "encode": "text", **given_map}]},
    )
    add(
        "node-map-order-" + suffix,
        "Schema fields use Screens map order",
        {"type": "heading", **given_map},
        ok({"12": "N", "type": "heading", **tail}),
    )
    add(
        "props-map-order-" + suffix,
        "Props use Screens map order",
        {"type": "heading", "props": given_map},
        ok({"type": "heading", "props": output_map}),
    )
    add(
        "nested-map-order-" + suffix,
        "Nested props use Screens map order",
        {"type": "heading", "props": {"record": given_map}},
        ok({"type": "heading", "props": {"record": output_map}}),
    )
    for directive in ("child", "value", "spread"):
        child = {"type": "heading", "props": given_map}
        variables = {}
        data = {}
        if directive != "child":
            child = {
                "$each": "rows",
                "$as": "r",
                "$value": child if directive == "value" else [child],
            }
            if directive == "spread":
                child["$spread"] = True
            variables = {"rows": {"type": "array", "items": {"type": "number"}}}
            data = {"rows": [1]}
        add(
            directive + "-map-order-" + suffix,
            "Resolved children retain Screens map order",
            {"type": "container", "children": [child]},
            ok({"type": "container", "children": [{"type": "heading", "props": output_map}]}),
            variables=variables,
            data=data,
        )
    envelope = {**template({"type": "heading"}), **given_map}
    add(
        "envelope-order-" + suffix,
        "Envelope issues use Screens map order",
        None,
        {"issues": [{"code": "TEMPLATE_SHAPE", "path": "/" + key} for key in error_keys]},
        envelope=envelope,
        fn="inspect",
    )
    add(
        "variable-map-order-" + suffix,
        "Digit variable names are refused in either order",
        {"type": "heading"},
        {"issues": [{"code": "DECL_INVALID", "path": "/variables/12"}]},
        variables={key: {"type": "string"} for key in given_map},
        fn="inspect",
    )
    add(
        "property-map-order-" + suffix,
        "Digit property declarations are refused in either order",
        {"type": "heading"},
        {"issues": [{"code": "DECL_INVALID", "path": "/variables/row/properties/12"}]},
        variables={
            "row": {"type": "object", "properties": {key: {"type": "string"} for key in given_map}}
        },
        fn="inspect",
    )
    add(
        "declaration-map-order-" + suffix,
        "Declaration issues use Screens map order",
        {"type": "heading"},
        {
            "issues": [
                {"code": "DECL_INVALID", "path": "/variables/name/" + key} for key in error_keys
            ]
        },
        variables={"name": {"type": "string", **given_map}},
        fn="inspect",
    )
    add(
        "token-map-order-" + suffix,
        "Forbidden field issues use Screens map order",
        {"type": "heading", "props": dict.fromkeys(given_map, "{{ name }}")},
        {
            "issues": [
                {"code": "TOKEN_FORBIDDEN_FIELD", "path": "/document/props/" + key}
                for key in error_keys
            ]
        },
        variables=NAME,
        fn="inspect",
    )
    add(
        "bound-root-map-" + suffix,
        "Extra bound data keys do not change named binding",
        {"type": "heading", "children": ["{{ b }}", "{{ a }}"]},
        ok({"type": "heading", "children": ["B", "A"]}),
        variables={key: {"type": "string"} for key in ("b", "a")},
        data=given_map,
    )
    row_decl = {"type": "object", "properties": {key: {"type": "string"} for key in ("b", "a")}}
    add(
        "bound-nested-map-" + suffix,
        "Nested extra keys do not change named binding",
        {"type": "heading", "children": ["{{ row.b }}", "{{ row.a }}"]},
        ok({"type": "heading", "children": ["B", "A"]}),
        variables={"row": row_decl},
        data={"row": given_map},
    )
    add(
        "default-example-map-" + suffix,
        "Default and example maps retain named members",
        {"type": "heading", "children": ["{{ row.b }}", "{{ row.a }}"]},
        ok({"type": "heading", "children": ["B", "A"]}),
        variables={"row": {**row_decl, "default": given_map, "example": given_map}},
        fn="preview",
    )
    add(
        "bound-record-map-" + suffix,
        "Loop bindings retain named object members",
        {
            "type": "container",
            "children": [
                {
                    "$each": "rows",
                    "$as": "r",
                    "type": "heading",
                    "children": ["{{ r.b }}", "{{ r.a }}"],
                }
            ],
        },
        ok({"type": "container", "children": [{"type": "heading", "children": ["B", "A"]}]}),
        variables={"rows": {"type": "array", "items": row_decl}},
        data={"rows": [given_map]},
    )
    add(
        "options-root-map-" + suffix,
        "Unused option keys do not change rendering",
        {"type": "heading"},
        ok({"type": "heading"}),
        options={"screenFields": TEXT, **given_map},
    )
    add(
        "data-depth-map-" + suffix,
        "Data depth errors use Screens map order",
        {"type": "heading"},
        {"errors": [{"path": "/12/deep", "code": "DATA_TOO_DEEP"}]},
        data={key: {"deep": {}} for key in given_map},
        options={"limits": {"depth": 2}},
        fn="validateData",
    )
    envelope = {**template({"type": "heading"}), "editor": {key: {"deep": {}} for key in given_map}}
    add(
        "editor-depth-map-" + suffix,
        "Editor depth errors use Screens map order",
        None,
        {"issues": [{"code": "TEMPLATE_TOO_DEEP", "path": "/editor/12/deep"}]},
        envelope=envelope,
        options={"limits": {"depth": 3}},
        fn="inspect",
    )

add(
    "numeric-key-boundaries",
    "Only canonical array indexes sort numerically",
    {
        "type": "heading",
        "props": {
            "b": "B",
            "4294967294": "last-index",
            "0": "zero",
            "10": "ten",
            "9": "nine",
            "01": "leading",
            "-1": "negative",
            "4294967295": "outside",
            "1.5": "fraction",
            "a": "A",
        },
    },
    ok(
        {
            "type": "heading",
            "props": {
                "0": "zero",
                "9": "nine",
                "10": "ten",
                "4294967294": "last-index",
                "b": "B",
                "01": "leading",
                "-1": "negative",
                "4294967295": "outside",
                "1.5": "fraction",
                "a": "A",
            },
        }
    ),
)
for location, document, pointer_path in [
    ("root", {"0": "zero", "1": "one"}, "/document"),
    ("props", {"type": "heading", "props": {"0": "zero", "1": "one"}}, "/document/props"),
    (
        "nested",
        {"type": "heading", "props": {"record": {"1": "one", "0": "zero"}}},
        "/document/props/record",
    ),
]:
    add(
        "numeric-object-" + location,
        "Contiguous object keys cannot silently become a list",
        document,
        error("TEMPLATE_OBJECT_KEYS", pointer_path),
    )
    add(
        "numeric-object-inspect-" + location,
        "Inspect reports the object-kind refusal",
        document,
        {"issues": [{"code": "TEMPLATE_OBJECT_KEYS", "path": pointer_path}]},
        fn="inspect",
    )
value_case(
    "bound-numeric-object",
    "A bound numeric object is not written as a list",
    {"type": "object", "properties": {}},
    {"item": {"0": "zero", "1": "one"}},
    error("TEMPLATE_OBJECT_KEYS", "/document/props/rows/0/0"),
)
for name, value in [("object", {}), ("list", [])]:
    for nested in (False, True):
        props = {"record": value} if nested else value
        add(
            f"empty-{name}-{'nested' if nested else 'props'}",
            "Empty JSON kinds are preserved",
            {"type": "heading", "props": props},
            ok({"type": "heading", "props": props}),
            data={"unused": "present"},
        )
    declaration = (
        {"type": "object", "properties": {}}
        if name == "object"
        else {"type": "array", "items": {"type": "string"}}
    )
    add(
        "bound-empty-" + name,
        "Bound empty values keep their declared kind",
        {"type": "heading"},
        {"errors": []},
        variables={"item": declaration},
        data={"item": value},
        fn="validateData",
    )
    other = [] if name == "object" else {}
    add(
        "bound-empty-object-alias" if name == "object" else "bound-empty-wrong-list",
        "An empty list is read as an object where an object is declared"
        if name == "object"
        else "An empty object is not a list",
        {"type": "heading"},
        {"errors": []}
        if name == "object"
        else {"errors": [{"path": "/item", "code": "DATA_TYPE"}]},
        variables={"item": declaration},
        data={"item": other},
        fn="validateData",
    )
    joined = (
        ok({"type": "heading", "children": [""]})
        if name == "list"
        else error("FILTER_INPUT", "/document/children/0")
    )
    for source in ("default", "example"):
        add(
            f"empty-{name}-{source}",
            "Defaults and examples preserve the input kind",
            {"type": "heading", "children": ["{{ item | join }}"]},
            joined,
            variables={"item": {**declaration, source: value}},
            fn="preview" if source == "example" else "render",
        )
        add(
            f"empty-object-{source}-alias"
            if name == "object"
            else f"empty-list-{source}-wrong-kind",
            "An empty-list default or example is read as an object"
            if name == "object"
            else "An object cannot be a list default or example",
            {"type": "heading"},
            {"issues": []}
            if name == "object"
            else {"issues": [{"code": "DECL_INVALID", "path": "/variables/item/" + source}]},
            variables={"item": {**declaration, source: other}},
            fn="inspect",
        )
add(
    "bound-root-empty-object",
    "An empty bound root is an object",
    {"type": "heading"},
    {"errors": []},
    data={},
    fn="validateData",
)
add(
    "bound-root-empty-list",
    "An empty bound root list is read as an object",
    {"type": "heading"},
    {"errors": []},
    data=[],
    fn="validateData",
)
add("empty-root-object", "An empty schema root remains an object", {}, ok({}))
add(
    "literal-numeric-list",
    "An actual list retains its list identity",
    {"type": "heading", "props": {"record": ["zero", "one"]}},
    ok({"type": "heading", "props": {"record": ["zero", "one"]}}),
)
add(
    "unwritten-numeric-object",
    "Unused bound objects are not output objects",
    {"type": "heading"},
    ok({"type": "heading"}),
    variables={"item": {"type": "object", "properties": {}}},
    data={"item": {"0": "zero", "1": "one"}},
)

for member in ("document", "variables", "editor"):
    envelope = template({"type": "heading"})
    envelope[member] = []
    add(
        "empty-variables-map" if member == "variables" else "list-is-not-" + member,
        "An empty variables list is read as a map"
        if member == "variables"
        else "Literal envelope object kinds remain strict",
        None,
        {"issues": []}
        if member == "variables"
        else {"issues": [{"code": "TEMPLATE_SHAPE", "path": "/" + member}]},
        envelope=envelope,
        fn="inspect",
    )
add(
    "empty-properties-map",
    "An empty properties list is read as a map",
    {"type": "heading"},
    {"issues": []},
    variables={"row": {"type": "object", "properties": []}},
    fn="inspect",
)
add(
    "list-is-not-rule",
    "An empty rule list is not a rule object",
    {"type": "heading"},
    error("OPTION_FIELDS", "/screenFields/heading/0"),
    fields={"heading": [[]]},
)
add(
    "empty-rule-object",
    "An empty rule object is missing its path",
    {"type": "heading"},
    error("OPTION_FIELDS", "/screenFields/heading/0/path"),
    fields={"heading": [{}]},
)
add(
    "object-is-not-rule-list",
    "A numeric object cannot stand in for the rule list",
    {"type": "heading"},
    error("OPTION_FIELDS", "/screenFields/heading"),
    fields={"heading": {"0": {"path": "children.*", "encode": "text"}}},
)

object_decl = {"type": "object", "properties": {}}
heading_literal = {"type": "heading", "children": ["literal"]}
heading_join = {"type": "heading", "children": ["{{ item | join }}"]}
join_refusal = error("FILTER_INPUT", "/document/children/0")
add(
    "root-empty-alias-render",
    "PHP-style no-data arguments render in every language",
    heading_literal,
    ok(heading_literal),
    data=[],
    envelope={
        "fancyTemplate": 1,
        "writer": "fancy-screens",
        "variables": [],
        "document": heading_literal,
    },
)
add(
    "root-empty-alias-preview",
    "Preview accepts an empty variables list as a map",
    heading_literal,
    ok(heading_literal),
    envelope={
        "fancyTemplate": 1,
        "writer": "fancy-screens",
        "variables": [],
        "document": heading_literal,
    },
    fn="preview",
)
add(
    "root-nonempty-list",
    "A nonempty bound list is still refused",
    heading_literal,
    {"errors": [{"path": "", "code": "DATA_TYPE"}]},
    data=[1],
    fn="validateData",
)
add(
    "variable-nonempty-list",
    "A nonempty list is not an object variable",
    heading_literal,
    {"errors": [{"path": "/item", "code": "DATA_TYPE"}]},
    variables={"item": object_decl},
    data={"item": [1]},
    fn="validateData",
)
add(
    "bound-object-alias-keeps-kind",
    "An object alias is not later treated as a list",
    heading_join,
    join_refusal,
    variables={"item": object_decl},
    data={"item": []},
)
for source in ("default", "example"):
    add(
        "object-" + source + "-alias-keeps-kind",
        "Object aliases retain their kind through defaults and examples",
        heading_join,
        join_refusal,
        variables={"item": {**object_decl, source: []}},
        fn="preview" if source == "example" else "render",
    )
    add(
        "object-" + source + "-nonempty-list",
        "Nonempty lists are not object defaults or examples",
        heading_literal,
        {"issues": [{"code": "DECL_INVALID", "path": "/variables/item/" + source}]},
        variables={"item": {**object_decl, source: [1]}},
        fn="inspect",
    )
outer_decl = {"type": "object", "properties": {"child": object_decl}}
child_join = {"type": "heading", "children": ["{{ outer.child | join }}"]}
add(
    "property-empty-alias-keeps-kind",
    "An empty object property alias stays an object",
    child_join,
    join_refusal,
    variables={"outer": outer_decl},
    data={"outer": {"child": []}},
)
add(
    "property-nonempty-list",
    "A nonempty list cannot be an object property",
    heading_literal,
    {"errors": [{"path": "/outer/child", "code": "DATA_TYPE"}]},
    variables={"outer": outer_decl},
    data={"outer": {"child": [1]}},
    fn="validateData",
)
for source in ("default", "example"):
    add(
        "nested-" + source + "-alias-keeps-kind",
        "An alias nested in an object default or example stays an object",
        child_join,
        join_refusal,
        variables={"outer": {**outer_decl, source: {"child": []}}},
        fn="preview" if source == "example" else "render",
    )
    child_with_default = {**object_decl, source: []}
    add(
        "property-" + source + "-alias",
        "Object property defaults and examples accept empty lists",
        heading_literal,
        {"issues": []},
        variables={"outer": {"type": "object", "properties": {"child": child_with_default}}},
        fn="inspect",
    )
    add(
        "property-" + source + "-nonempty-list",
        "Object property defaults and examples refuse nonempty lists",
        heading_literal,
        {
            "issues": [
                {"code": "DECL_INVALID", "path": "/variables/outer/properties/child/" + source}
            ]
        },
        variables={
            "outer": {"type": "object", "properties": {"child": {**object_decl, source: [1]}}}
        },
        fn="inspect",
    )
filled_child = {"type": "object", "properties": {"name": {"type": "string", "default": "ready"}}}
add(
    "property-alias-applies-defaults",
    "Default application preserves the alias as an object",
    {"type": "heading", "children": ["{{ outer.child.name }}"]},
    ok({"type": "heading", "children": ["ready"]}),
    variables={"outer": {"type": "object", "properties": {"child": filled_child}}},
    data={"outer": {"child": []}},
)
add(
    "variables-nonempty-list",
    "Nonempty variables lists remain invalid",
    None,
    {"issues": [{"code": "TEMPLATE_SHAPE", "path": "/variables"}]},
    envelope={
        "fancyTemplate": 1,
        "writer": "fancy-screens",
        "variables": [1],
        "document": heading_literal,
    },
    fn="inspect",
)
add(
    "properties-nonempty-list",
    "Nonempty properties lists remain invalid",
    heading_literal,
    {"issues": [{"code": "DECL_INVALID", "path": "/variables/item/properties"}]},
    variables={"item": {"type": "object", "properties": [1]}},
    fn="inspect",
)

array_decl = {"type": "array", "items": object_decl}
array_join = {
    "type": "heading",
    "children": [{"$each": "items", "$as": "item", "$value": "{{ item | join }}"}],
}
array_join_refusal = error("FILTER_INPUT", "/document/children/0/$value")
add(
    "array-item-object-alias-keeps-kind",
    "Object-declared array items are read as objects",
    array_join,
    array_join_refusal,
    variables={"items": array_decl},
    data={"items": [[]]},
)
add(
    "array-item-nonempty-list",
    "Nonempty lists remain invalid object-declared array items",
    heading_literal,
    {"errors": [{"path": "/items/0", "code": "DATA_TYPE"}]},
    variables={"items": array_decl},
    data={"items": [[1]]},
    fn="validateData",
)
for source in ("default", "example"):
    add(
        "array-item-" + source + "-object-alias",
        "Object aliases in array defaults and examples keep object kind",
        array_join,
        array_join_refusal,
        variables={"items": {**array_decl, source: [[]]}},
        fn="preview" if source == "example" else "render",
    )
add(
    "array-item-empty-properties-map",
    "Object item declarations accept an empty properties map alias",
    heading_literal,
    {"issues": []},
    variables={"items": {"type": "array", "items": {"type": "object", "properties": []}}},
    fn="inspect",
)
add(
    "array-item-object-alias-default",
    "Object array items keep their kind while their defaults are filled",
    {
        "type": "heading",
        "children": [{"$each": "items", "$as": "item", "$value": "{{ item.name }}"}],
    },
    ok({"type": "heading", "children": ["ready"]}),
    variables={"items": {"type": "array", "items": filled_child}},
    data={"items": [[]]},
)

for row in CASES:
    if row["id"].endswith(("unsafe-positive", "unsafe-negative", "unsafe-literal-number")):
        row["notes"] += (
            " The exact 2^53 input is intentionally a .0 double literal: the global fixture guard "
            "refuses unsafe integer lexemes. Do not rewrite it as an integer. Native PHP/Python "
            "controls also exercise their real integer type."
        )

suite = ROOT / "suites/template/screens"
suite.mkdir(parents=True, exist_ok=True)
manifest = {
    "$schema": "../../../schema/suite-manifest.schema.json",
    "suite": "template/screens",
    "title": "App-authorized fancy-screens fields, typed chart data and safe repetition",
    "since": SINCE,
    "caseFormat": "table",
    "cases": "cases.json",
    "contract": {
        "functions": {
            "inspect": "inspect(template, options?) -> issues",
            "validateData": "validateData(template, data, options?) -> errors",
            "preview": "preview(template, options?) -> document",
            "render": "render(template, data, options?) -> document or code/path",
        },
        "summary": (
            "fancy-template SPEC.md 9.1; app-owned field permissions and identical values in PHP, "
            "TypeScript and Python."
        ),
        "reference": "authored",
        "referenceNote": (
            "Hand-written from council fancy-dev-kit-0017's approved contract, 2026-12-28, "
            "before any implementation; never derived from an engine's output."
        ),
        "implementations": [
            {"language": lang, "package": package}
            for lang, package in [
                ("php", "particle-academy/fancy-template"),
                ("node", "@particle-academy/fancy-template"),
                ("python", "fancy-template"),
            ]
        ],
    },
    "notes": [
        "Generated by scripts/build-template-screens-cases.py; "
        "edit the authored inputs and expectations there.",
        "No row is skipped. All three consumers must inventory these exact ids, "
        "refusing a missing or extra row.",
        "No document engine is copied here. "
        "Guard discrimination belongs to fancy-template/scripts/sabotage.py.",
        "Existing template suites and writer goldens are not regenerated or changed.",
    ],
}
for name, value in [
    ("manifest.json", manifest),
    (
        "cases.json",
        {
            "$schema": "../../../schema/case-table.schema.json",
            "suite": "template/screens",
            "cases": CASES,
        },
    ),
]:
    (suite / name).write_bytes((json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode())
print(f"template/screens: {len(CASES)} authored rows")
