# YOURENERGY production checklist

Run these checks in the Cloudflare Pages dashboard and on the deployed custom
domain. Do not put any secret, KV identifier, Telegram token, Email Service credential or provider key in
the repository or a `VITE_*` variable.

## PVGIS cache

- [ ] Bind the production Cloudflare KV namespace to Pages Functions as
      `PVGIS_CACHE`.
- [ ] Add a non-empty encrypted Pages secret named `PVGIS_CACHE_SALT`.
- [ ] Confirm the binding and secret are configured for the production
      environment, not only Preview.
- [ ] Confirm Pages Functions are enabled for the same deployment that serves
      `yourenergy.am`.

## Live calculator checks

- [ ] On `/calculator/`, select a region and enter either monthly kWh or a
      monthly bill. Confirm Quick returns a preliminary regional estimate, identifies
      its source and preserves the estimate when opening the monthly breakdown.
      Check that the Atlas fallback works for an upstream outage while a
      property-level failure remains visible.
- [ ] If the cache binding or salt is absent, confirm the page says analysis is
      unavailable and does not show example PVGIS figures.
- [ ] Switch to Professional on `/calculator/?mode=pro`, select a point or
      enter coordinates, set an outlined or measured roof area, and confirm the
      roof-specific request works.
- [ ] Open historic `/calculator/refine/` and `/calculator/pro/` URLs and
      confirm both migrate to the unified Professional mode without losing the
      compatible session values.

## Optional lead delivery

- [ ] Before enabling the Quick “Get a proposal” form for real leads, set
      `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`,
      `CF_EMAIL_API_TOKEN`, `CF_ACCOUNT_ID`, `CONTACT_EMAIL` and
      `EMAIL_FROM=website@yourenergy.am` as Pages secrets/variables. Confirm
      the bot can post to the owner chat and `CONTACT_EMAIL` is a confirmed
      Cloudflare Email Service destination.
- [ ] If Turnstile is required, configure both its public integration and the
      server-side secret before setting `LEAD_REQUIRE_TURNSTILE=true`.
- [ ] Submit one test lead and confirm the same normalized details arrive in
      the owner Telegram chat and email. It must contain only lead contact details
      and the permitted calculation summary—never an address, coordinates,
      roof polygon, tariff or uploaded bill file.

## Commercial data renewal

- [ ] When YOURENERGY prices change, provide an owner-approved replacement in
      `src/data/pricebooks/armenia.js` with its source, revision and rates.
      The owner-managed price book remains active until that replacement is
      published.

## Final browser check

- [ ] Confirm `https://yourenergy.am/` responds with the generated `_headers`.
- [ ] Confirm Web Analytics loads without a CSP error and that
      `www.yourenergy.am` redirects to the canonical non-`www` domain.
