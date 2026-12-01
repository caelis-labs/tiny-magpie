# Upstream sync for issue 23

The merge incorporates 1,180 commits from the previous pin
`1b360f08c208d75da393f083f667a57bac8f9772` through
`272fec97e3d0c251bb3b8d26f888f1b27f52f799`.
[Issue 23](https://github.com/caelis-labs/tiny-magpie/issues/23) tracks this
[upstream interval](https://github.com/yetone/magpie/compare/1b360f08c208d75da393f083f667a57bac8f9772...272fec97e3d0c251bb3b8d26f888f1b27f52f799).

At the pin, upstream's [Test workflow](https://github.com/yetone/magpie/actions/runs/46401115724)
was cancelled. Its [Release workflow](https://github.com/yetone/magpie/actions/runs/46401153854)
and [Docker build](https://github.com/yetone/magpie/actions/runs/46401154185) succeeded.

## Feature decisions

- Retain upstream improvements to model requests, provider authentication,
  plugin handling, quota reporting and ordinary routing within the Tiny
  surface. Gateway and client protocol identifiers remain compatible.
- Extend existing offline routing-group import and export with a preview
  and local member selection. Preview saves nothing. Import applies those
  choices. Public galleries, links, ratings and publication are excluded.
- Add Passkey sign-in to browser management. A signed-in browser can enroll
  or remove its credential in Settings → Network and sharing. Enrollment
  and sign-in retain the existing network restrictions. A persistent key
  keeps its Passkeys across restarts. A fresh run key needs fresh enrollment.
- Leave manual plugin quota-card actions out. Keep automatic Agent catalog
  writes within explicitly managed configurations. Agent-tool installation,
  Library, public MCP, media services, telemetry and remote updater controls
  remain outside the Tiny product.

## Tray and verification

The previous Tiny stylesheet omitted the Windows caption rules. WebKit and
Chromium reproduced the three stray caption glyphs on the tray. The packaged
stylesheet now hides the group except in the Windows native main window,
where its three buttons are aligned at the upper right. A second tray defect
showed the selection sliding from the former Allowances position after an
empty quota response had already selected Agents. The selected button now
paints its own background, aligned with the label on the first frame.

Tiny tests exercise the reduced provider editor, tray/window/browser caption
visibility, offline import preview and member mapping, and rejection of
classifier-dependent groups. A settings refresh preserves a Passkey button
under the pointer and ignores list responses that predate a completed change. A localhost browser check registered a
virtual Chromium authenticator through Settings, cleared its session,
signed back in through WebAuthn, and removed the credential. All checks
used isolated homes, stand-in services and fixture accounts. Physical
authenticators, signed-in vendor accounts and installed desktop windows
were outside this validation.

The local scope check, Go vet, the Tiny Go suite, all 65 Chromium and
WebKit cases, the macOS arm64 app build and all four release-tool fixture
suites passed. The Tiny PR workflows run the corresponding native Linux,
macOS and Windows builds as well as Docker smoke checks.
