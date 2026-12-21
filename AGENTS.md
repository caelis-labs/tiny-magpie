# tiny-magpie implementation boundary

Read `docs/tiny-scope.md`, `UPSTREAM.md` and `UPSTREAM.json` first. Preserve retained model and plugin protocols. Do not reintroduce removed products during upstream merges, use upstream app update channels, or test against live Agent/Magpie state. Follow the inherited engineering guidance below; upstream release destinations are historical, not this fork's release instructions.

## Low-maintenance maintenance policy

Tiny is now maintained independently. Do not perform routine upstream merges or keep an upstream-sync inventory workflow. Use upstream only as implementation reference when a Tiny issue needs a compatible fix; reimplement or port the smallest needed behavior against Tiny's current product contract, then validate Tiny boundaries. Do not reintroduce removed products, upstream release/update channels, or upstream-only tests. Keep only `tiny_*_test.go` / `tiny-*.test.cjs` checks for Tiny behavior and demonstrated effects of a cut. See [test scope](docs/test-scope.md). Any future deliberate upstream-derived port must be reviewed as a standalone Tiny change with explicit scope and security review.

## Release completion and bandwidth

A release is complete when the release workflow succeeds and publishes the requested version. Report the workflow result and release URL, then stop. The maintainer has limited bandwidth: do not download release assets for additional post-release checksum, signature, notarization, mounted-DMG or binary-execution checks unless explicitly requested. Keep the workflow's existing build, integrity, signing and notarization gates. This rule takes precedence over inherited instructions that require independent downloads after publication.

# Notes for coding agents

## Subsystem design and review

Before changing a documented subsystem, read its
[design reference](docs/subsystems/README.md) and verify the linked source.
When preparing or reviewing a PR, follow the same page's documentation update,
semantic change description, and review rules.

## Code standards

Write and review changes against the [code standards](docs/code-standards.md).

## Community PRs

Before reviewing a community PR, read [contributors](docs/contributors.md):
what stops a review for possible harm, what is closed unreviewed, and the
authors whose PRs are closed on sight.

## Lessons

Before changing code, read [LESSONS.md](LESSONS.md): what recent merged
work got wrong and the rule that would have caught it.

## Built-in subscriptions that a plugin serves

These built-in subscriptions are retired. Reaching them can break their
vendors' terms, so they moved out of magpie into community OpenCode plugins,
which keeps magpie itself from being banned. Each one has a plugin that does
the same job:

| Subscription | id | Plugin (npm) | Mover |
| --- | --- | --- | --- |
| Antigravity | `antigravity` | `@magpie-community/opencode-antigravity-auth` | `internal/provider/migrate_antigravity.go` |
| Command Code | `commandcode-plan` | `@magpie-community/opencode-commandcode-auth` | `internal/provider/migrate_side.go` |
| Cursor | `cursor` | `@magpie-community/opencode-cursor-auth` | `internal/provider/migrate_side.go` |
| Devin | `devin` | `@magpie-community/opencode-devin-auth` | `internal/provider/migrate_side.go` |
| Factory | `factory` | `@magpie-community/opencode-factory-auth` | `internal/provider/migrate_factory.go` |
| Grok | `grok` | `@magpie-community/opencode-grok-auth` | `internal/provider/migrate_side.go` |
| Kiro | `kiro` | `@magpie-community/opencode-kiro-auth` | `internal/provider/migrate_kiro.go` |
| Xiaomi MiMo | `mimo-app` | `@magpie-community/opencode-mimo-auth` | `internal/provider/migrate_mimo.go` |
| Qoder, Qoder CN | `qoder`, `qoder-cn` | `@magpie-community/opencode-qoder-auth` | `internal/provider/migrate_qoder.go` |
| WorkBuddy, WorkBuddy AI | `workbuddy`, `workbuddy-ai` | `@magpie-community/opencode-workbuddy-auth` | `internal/provider/migrate_workbuddy.go` |
| ZCode | `zcode` | `@magpie-community/opencode-zcode-auth` | `internal/provider/migrate_zcode.go` |
| Zed | `zed` | `@magpie-community/opencode-zed-auth` | `internal/provider/migrate_zed.go` |

The `movers` map in `internal/provider/migrate*.go` is the source of truth.
`TestMovedBuiltinsSayTheirPlugin` fails when a mover has no notice in its
code.

### Which code actually runs

Two cases decide it:

- **Moved:** the user moved the subscription onto its plugin, from the
  editor's "Move to plugin" (or `provider.Adopt`). Its `migrations.json`
  state is `plugin` (`provider.Moved(id)`). A new user never sees a
  deprecated built-in: the Add sheet leaves one with no account out
  (`unusedSub` in app.js), so it is installed from the Plugins page. A user
  who installs the plugin themselves is moved too
  (`provider.HandOver`): at once when the built-in has no accounts, from the
  gateway's hourly loop (`KeepRetiringMoved`) when it has, unless the
  plugin is signed in under its own `-plugin` id already. Until
  then the Add sheet shows the plugin's tile only (`replacedSub` in app.js).
  Since 10-16 the built-ins are being retired: the hourly loop's
  `MoveRetiring` moves every subscription with a mover that still has
  built-in accounts, a user who moved back included, and there is no way
  back. Turning the plugin off turns the subscription off with it; removing
  it records `removed` (accounts kept with the plugin's sign-ins), and
  installing it again gives the subscription back.
- **Not moved:** the user still has accounts from the built-in: the move
  hasn't run yet, or it failed (tried again after six hours). Nothing
  serves them until it runs.
- **Retired:** the built-in's code is gone (`retiredBuiltins` in
  `internal/provider/migrate.go`; `provider.BuiltinRetired(id)`). The
  plugin serves it, moved or not. Accounts not moved yet are served by
  nothing; a line over the Providers list says so, with why and a Move
  (`providers.unmoved`, `unmovedLine` in app.js). With no row of its own,
  the Add sheet leaves it to the Plugins page (`unusedSub`). Every
  subscription in the table above is retired (10-17; Antigravity 11-15);
  gates ask `provider.PluginServes(id)` (moved or retired). Tiny no longer
  exposes Gemini CLI or Antigravity as built-in subscriptions. The Gemini CLI
  and agy agent integrations that wire local applications are separate from
  subscription sign-in and remain supported.
- **Antigravity's plugin is withdrawn for anyone new** (the owner, 11-15:
  正在使用的继续正常，加个提示，新用户不让下载): Google bans accounts it
  sees on Code Assist through Antigravity's own client. The built-in's code
  is still in the tree, but `googleLogins` lists nothing once the plugin
  serves it, so it asks Google for nothing; the mover reads
  `googleSavedLogins`. The plugin (0.2.1, the mover's min) serves as
  before for whoever has it, and the Providers page tells them the risk
  and points to Antigravity (local agy CLI),
  `@magpie-community/opencode-agy-cli-auth`, which runs the user's own agy
  over ACP (`withdrawn` in `/api/providers`). `plugin.Add` turns it away
  for anyone who doesn't have it listed (`plugin.RefuseWithdrawn`); the
  mover installs it for the user's own accounts under
  `plugin.KeepWithdrawn`, and it left the registry. Don't offer it to
  anyone new. The built-in route's tests serve it again through
  `provider.AntigravityBuiltinForTest()` until its code is taken out
  (#6723).

A plugin owns sign-in, refresh, models, requests, usage and errors for a
subscription it serves. It runs in the plugin host (`internal/plugin`). Tiny's
Gemini CLI and Antigravity subscription paths are not offered or routed by the
built-in provider list; retained migration code may read legacy state only to
complete existing account transitions. Local Gemini CLI and agy application
wiring is separate and does not proxy either subscription through Tiny.

So a bug report about one of these subscriptions is usually about the
plugin:

1. Check whether the user's subscription is moved. A moved provider's row in
   `/api/providers` has `move.state == "plugin"`; the provider id is in
   `onPlugins`.
2. Fix the plugin in the community repo,
   [magpie-community/plugins](https://github.com/magpie-community/plugins)
   (`packages/<name>`, provider id = the built-in's id; checked out locally
   at `~/workspace/projects/magpie-commuity-plugins`). Publish a new version.
3. Raise the mover's `min` to that version. `keepMovedCurrent` then updates
   every moved user's plugin.

This magpie-side code still runs for moved subscriptions:

- the plugin host: `internal/plugin`, `host.js`;
- `internal/provider/plugins.go`, `plugin_usage.go` (`movedCards`) and
  `pluginsignin.go`;
- the move itself: `internal/provider/migrate*.go`;
- the GUI's plugin paths in `internal/gui/assets/app.js`: `subOf`,
  `pluginSubs` and `startPluginSignIn`.

The parity tests, `internal/gateway/plugin_*_test.go`, hold each plugin to
what its built-in did.
