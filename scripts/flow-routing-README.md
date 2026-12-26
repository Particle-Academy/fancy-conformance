# Routing and unmapped child workflows

Rows 0043–0047 compare full outputs for object routes, a supplied host decision,
and each subflow mode without an `inputs` mapping. Both subflow ports are
declared explicitly, so the cases do not depend on a runtime's kind fallback.
The edge entering the subflow has no target handle: PHP and TypeScript agree
that its value is available by `in` and by the source node ID. Child entry nodes
receive that complete map. No model is called.

Run from this checkout after installing its committed development tools:

```sh
php scripts/flow-routing-php.php <php-runtime-root>
node --import tsx scripts/flow-routing-node.mjs <typescript-runtime-root>
python scripts/flow-routing-python.py <python-runtime-root>
```

The Python driver imports this checkout's loader. The PHP and Node drivers do
the same. Every driver requires all five new rows and compares against their
stored expected values. The Rust runtime's `graph_conformance` example reads
this checkout when `FANCY_CONFORMANCE_ROOT` names it and compares the entire
table, including these five rows.

`flow-routing-php.php --capture` was used to capture the expected values from
the PHP runtime. Capture only accepts the original 42-row table and appends the
five new rows without rewriting any original bytes. It refuses on this final
table; use the ordinary read-only verification mode here. Do not regenerate
established expected values to make a runtime pass.
