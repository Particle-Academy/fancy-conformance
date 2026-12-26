"""Run the five routing rows through the real Python runtime, with offline hosts."""

import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(Path(sys.argv[1]) / "src"), str(root / "python/src")]
from fancy_conformance import cases, version  # noqa: E402
from fancy_flow import FlowRunner, NodeKindRegistry, RunOptions, builtin, import_workflow  # noqa: E402
from fancy_flow.capabilities import LlmRouteChoice, set_llm_client, set_workflow_resolver  # noqa: E402

rows = [
    row
    for row in cases("flow/graph-runs", root=root)
    if row["id"][:5] in {"0043-", "0044-", "0045-", "0046-", "0047-"}
]
assert len(rows) == 5


def run(row):
    request = row["input"]
    registry = builtin.register(NodeKindRegistry(), with_structural=True)

    class Client:
        def choose_route(self, value):
            choice = request.get("routeChoice", {"port": value.routes[0].port, "reason": ""})
            return LlmRouteChoice(**choice)

    class Resolver:
        def resolve(self, ref, version=None):
            schema = request.get("workflows", {}).get(ref)
            return (
                import_workflow(schema, lenient=True, registry=registry).graph if schema else None
            )

    remove_client = set_llm_client(Client())
    remove_resolver = set_workflow_resolver(Resolver())
    try:
        graph = import_workflow(request["schema"], lenient=True, registry=registry).graph
        result = FlowRunner().run(
            graph,
            builtin.executors(),
            options=RunOptions(initial_inputs=request.get("initialInputs", {})),
        )
        actual = (
            {"ok": True, "outputs": result.outputs}
            if result.ok
            else {"ok": False, "error": result.error}
        )
        assert actual == row["expected"], (row["id"], actual, row["expected"])
        return {"id": row["id"], "pass": True}
    finally:
        remove_client()
        remove_resolver()


results = [run(row) for row in rows]
print(json.dumps({"language": "python", "fixture_version": version(), "rows": results}))
