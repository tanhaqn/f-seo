# Contributing

Contributions, bug reports, and rule proposals are welcome.

## Design Constraints

1. **Zero runtime dependencies**: `f-seo` runs on Node.js 20+ built-ins (`fetch`, `node:fs`, `node:crypto`, `node:test`) so it can execute instantly in CI runners and sandboxed MCP environments without native build steps or supply-chain bloat.
2. **Deterministic, evidence-backed rules**: Every scoring deduction (`P0`, `P1`, `P2`) must correspond to a verifiable specification (RFC 9309, W3C HTML/ARIA, Schema.org, Google Search Central documentation, CrUX Core Web Vitals thresholds) or reproducible retrieval behavior.
3. **Strict plugin validity**: Changes to `plugin.json`, `mcp_config.json`, `skills/`, `agents/`, or `rules/` must pass `npm run validate:plugin` with zero errors and zero warnings.

## Running Checks Locally

```bash
npm run check
```

Please include unit or integration test coverage in `test/` for any new parser rule, crawler diagnostic, or MCP tool change.
