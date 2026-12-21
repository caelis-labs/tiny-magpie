# Upstream reference policy

Tiny is an independent reduction fork of [yetone/magpie](https://github.com/yetone/magpie), with its complete Git history and MIT notices. `UPSTREAM.json` records the last integrated reference SHA and retained built-in assembly for provenance; it is not a synchronization target. Tiny's binary, OS registrations and data directories remain independent.

Tiny is no longer routinely synchronized with upstream. The upstream repository is implementation reference only. When a Tiny issue needs behavior that exists upstream, reimplement or port the smallest compatible change against Tiny's current code and product contract. Do not merge upstream intervals, cherry-pick unrelated upstream commits, or restore removed products to resolve conflicts. Every upstream-derived port is reviewed as a standalone Tiny change, including its scope, security impact, protocol compatibility and tests.

The retained contract is defined by [docs/tiny-scope.md](docs/tiny-scope.md). Tiny-specific behavior takes precedence over upstream behavior. Removed products, public MCP surfaces, upstream application-update channels, upstream release destinations and retired-product tests stay out. New upstream features are not candidates by default.

`UPSTREAM.json` is updated only when a maintainer deliberately records a new reference point for provenance; changing it does not imply code synchronization. There is no automated upstream inventory or sync issue workflow. Provider-plugin and Bun mechanisms remain only where Tiny's product contract explicitly retains them.

Use the normal Tiny validation and release gates for every change. Record the upstream commit or source consulted when it materially informed an implementation, and state what was not ported. Do not test against live Agent/Magpie state or real credentials.
