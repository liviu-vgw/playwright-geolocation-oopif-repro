# Emulated geolocation is lost after removing a cross-origin iframe (`channel: 'chromium'`)

Minimal reproduction for a Playwright / Chromium issue: with the full Chromium build (`channel: 'chromium'`, new
headless mode), **removing a cross-origin iframe from a page makes the page lose the emulated geolocation** set via the
`geolocation` context option. Every following `navigator.geolocation.getCurrentPosition()` call in that page times out
(`GeolocationPositionError` code 3). The default `chromium-headless-shell` is not affected.

## Steps

```sh
pnpm install
pnpm exec playwright install chromium chromium-headless-shell
pnpm test
```

The test (`tests/geolocation-oopif.spec.ts`) runs without any network: both origins are served with `context.route`.

1. Open `https://top.example/` with `geolocation` granted and emulated → `getCurrentPosition` returns the position.
2. Append an iframe pointing at a **cross-origin** URL (`https://other.example/`), wait for it to load →
   `getCurrentPosition` still returns the position.
3. Remove the iframe → `getCurrentPosition` **times out**.

A control test does the same with a same-origin iframe, and geolocation keeps working there.

## Expected

`getCurrentPosition` keeps returning the emulated position after the iframe is removed, in both projects.

## Actual

```
Running 4 tests using 2 workers
  ✓  [headless-shell]   › emulated geolocation survives removing a cross-origin iframe
  ✓  [headless-shell]   › control: same-origin iframe removal does not affect geolocation
  ✘  [channel-chromium] › emulated geolocation survives removing a cross-origin iframe
  ✓  [channel-chromium] › control: same-origin iframe removal does not affect geolocation

    Expected: "ok 51.5,-0.12"
    Received: "error code=3 Timeout expired"
```

## Environment

- `@playwright/test` 1.65.0 (Chromium 158.0.8127.18, both `chromium` and `chromium-headless-shell`)
- macOS 26.7.1 (arm64), Node 24.22.1
- The same iframe add/remove sequence also loses geolocation on Playwright 1.64.1 (Chromium 156.0.8078.4), checked with
  an equivalent standalone script
- The real-world symptom that led to this repro also showed up on Linux CI (`mcr.microsoft.com/playwright:v1.65.0`)

## Why it matters

Ad and analytics pixels (for example ones loaded through a tag manager) commonly add and then remove cross-origin
iframes. In an app whose flow depends on the browser's location, such as a geolocation compliance check, one pixel
firing is enough to make every later location request in the test hang until it times out. In the app where this was
found, a mobile device profile combined with `channel: 'chromium'` behaved the same way, so device emulation doesn't
avoid it.

## Workarounds

- Use the default headless shell (don't set `channel: 'chromium'`) for the affected projects.
- Block the scripts that create the cross-origin iframes, e.g. `page.route(/your-ad-pixel-host/, (r) => r.abort())`.
