# YOURENERGY Pages Functions

These Cloudflare Pages Functions are an honest server boundary for optional
address lookup, PVGIS yield data and lead delivery. They do not log request
payloads, fabricate a location or solar result, or acknowledge a lead before
both configured Telegram chats and Cloudflare Email Service accept it. The
browser's production calculator uses an opt-in address-search plus manual
map-point confirmation flow; `/api/geocode` never silently interprets an
address as a property location.

They are intentionally independent of Vite. `vite dev` does not execute Pages
Functions; use `wrangler pages dev` (or the Cloudflare deployment preview) when
testing the API locally.

## Routes and response envelope

Every successful response is `{ "ok": true, "data": ... }`; every failure is:

```json
{
  "ok": false,
  "error": {
    "code": "INVALID_INPUT",
    "message": "One or more request fields are invalid.",
    "retryable": false
  }
}
```

All routes accept `POST` with `Content-Type: application/json`, return
`Cache-Control: no-store`, and are same-origin only (no permissive CORS header).

### `POST /api/geocode`

Request:

```json
{ "query": "26/33 Zovuni, Yerevan", "locale": "en" }
```

`address` is accepted as a backward-compatible alias for `query`. The response
contains `data.location.candidates` (provider-returned label, latitude,
longitude and optional provider confidence), `selectionRequired: true`, and a
source ledger. The calculator sends a query only after the visitor explicitly
submits it, shows the returned choices, and requires a separate map-point
confirmation. A text query or search result is never a confirmed property.

### `POST /api/potential`

Request:

```json
{
  "property": { "latitude": 40.2, "longitude": 44.5, "confirmed": true }
}
```

This is the fast, location-level PVGIS step. It accepts only points within the
Armenia service-area guard and returns `scope: "site-benchmark"`,
`data.potential.annualYieldKwhPerKwp`, a 12-month 1 kWp yield profile and the
PVGIS optimum fixed tilt/orientation for a free-standing system at the confirmed
point. The Function fixes the query at 1 kWp and 14% system losses, sends
`optimalangles=1`, and never accepts a client roof angle or system price.

The response is deliberately not a roof survey: it contains no roof area,
panel layout, system size, savings, price or shading claim. The browser must
say that the PVGIS optimum is a free-standing benchmark; the real roof face,
usable area, obstacles, shading and structural suitability need the detailed
workflow and an engineer.

Every PVGIS request requires the `PVGIS_CACHE` KV binding and the secret
`PVGIS_CACHE_SALT`. The seven-day cache key is a salted hash of only the
normalized PVGIS query. The cache contains normalized PVGIS output and provider
timestamps — never an address, consumption, tariff, roof outline or lead data.
When either cache prerequisite is missing, the endpoint returns
`PVGIS_CACHE_NOT_CONFIGURED` rather than calling a free provider without a
protective limit.

### `POST /api/quick-analysis`

Request:

```json
{
  "regionId": "yerevan",
  "consumption": { "averageMonthlyKwh": 1000 }
}
```

This endpoint powers the consumer Quick Calculator. `regionId` must be one of
the eleven versioned Armenian regional benchmarks in
`src/data/regions/armenia.js`. Its coordinate is a product-configured regional
reference for the yield model. It is never returned as a visitor's address or
confirmed property point. The endpoint uses the same server-side PVGIS adapter,
cache, 1 kWp/14% normalisation, PriceBook and pure `buildSolarAnalysis` engine
as the detailed endpoint, returning `scope: "regional-preliminary"`.

The Function automatically resolves the standard residential bracket from known
kWh using `src/data/tariffs/armenia.js`; browser-supplied registry IDs, rates,
categories and day/night periods are ignored. For an AMD bill, it makes a
deterministic, labelled consumption estimate using the standard residential
daytime rate as a preliminary reference assumption. Around the 200/400 kWh
rate discontinuities it chooses the nearest valid bracket boundary (lower on a
tie), so resolution cannot oscillate. An optional `{ "tariff": {
"rateAmdPerKwh": 45 } }` is the only override accepted; it remains labelled
user-provided effective tariff. For provider timeout, outage or invalid response only, Quick uses the
matching annual and monthly PVOUT values in `src/data/regions/solar-atlas.js`.
The source is identified as an estimate. The Atlas output already includes modeled
losses. Applying the PVGIS loss again would understate production. Missing cache
bindings and invalid configuration remain errors. Property-specific requests
always require the requested provider data.

### `POST /api/analysis`

Request (PVGIS numeric inputs are deliberately required; the rest becomes the
transparent source ledger):

```json
{
  "property": {
    "address": "Optional engineer label",
    "latitude": 40.2,
    "longitude": 44.5,
    "confirmed": true,
    "source": "manual"
  },
  "consumption": { "averageMonthlyKwh": 1000 },
  "tariff": { "rateAmdPerKwh": 45 },
  "roof": {
    "areaMethod": "map-projected",
    "mountingMode": "roof-parallel",
    "projectedAreaSqm": 70,
    "polygonComplete": true,
    "tiltDegrees": 30,
    "azimuthDegrees": 180
  },
  "system": { "capacityKwp": 1, "lossPercent": 14 }
}
```

`address` is optional and remains a label only. `tariff` is optional: without
it, the server derives the automatic standard residential tariff from known or
bill-estimated consumption. A single user-provided `rateAmdPerKwh` is accepted
as an effective-rate override; registry IDs, category and day/night selections
are not API inputs. The source ledger records automatic tariff, effective-rate
override, and bill-estimated consumption provenance. `azimuthDegrees` is
compass bearing (0 north, 180 south). The function converts it to PVGIS aspect
and returns `data.analysis` with `scope: "manual-roof-plane"` and a maximum
`dataCompleteness.level` of `"preliminary"`. It is never an exact roof,
shading, construction or tariff claim.

For `areaMethod: "map-projected"`, the manual outline is a top-view area and is
converted provisionally to roof-face area using `projectedArea / cos(tilt)`.
At 75° or steeper the endpoint rejects the request with
`ROOF_AREA_REQUIRES_MEASURED_PLANE`; callers must use
`areaMethod: "measured-plane"` with `planeAreaSqm`. `mountingMode:
"roof-parallel"` requests PVGIS for the visitor's entered roof plane with
`mountingplace=building`: array tilt and azimuth equal roof tilt and azimuth.
For `"elevated"`, roof/surface geometry remains separate from PV-array
geometry. The service first obtains the free-standing PVGIS optimum, selects
the nearest supported catalog inclination for the preliminary array tilt, and
then requests PVGIS with that array tilt/azimuth and `mountingplace=free`.
Professional callers may send `roof.arrayTiltDegrees` and
`roof.arrayAzimuthDegrees`; an unmatched user-entered angle is retained and
flagged for engineering verification rather than silently rounded. Neither
mode measures local obstacles or structural capacity.

The server independently selects the active dated YOURENERGY PriceBook for a
standard grid-tied residential preliminary budget. That owner-managed price range
is not an offer and is returned until YOURENERGY replaces it. Client
`capex`, price, price-book version or other commercial fields are ignored. The
browser requests a transparent `1 kWp` PVGIS yield, then the server scales that
provider result from confirmed consumption. The endpoint accepts only that
`1 kWp` / `14%` loss normalization query, so a caller cannot distort the
specific-yield calculation. The loss assumption appears in the visible Passport
ledger.

For roof-parallel systems, the preliminary capacity applies the separately
labelled usable-roof ratio to the roof-plane area. For conventional,
single-direction elevated rows on a level horizontal plan, preliminary module
area is `plan area × GCR`, where
`GCR = 1 / (cos(array tilt) + sin(array tilt) / tan(limit angle))` and the
transparent preliminary limit/profile-angle assumption is 20°. This is not a
setback/obstacle allowance or a final panel layout. Elevated arrays on sloped
roofs return an engineering-layout limitation instead of a numeric panel limit.
Structural capacity, wind/snow loading, ballast and attachment design remain
outside the calculator.

### `POST /api/lead`

Request:

```json
{
  "name": "Anna Example",
  "phone": "+374 91 000 000",
  "email": "anna@example.com",
  "message": "Optional note",
  "locale": "en",
  "analysisId": "optional-safe-id",
  "turnstileToken": "required when Turnstile is configured"
}
```

Both attempts start independently and settle before the endpoint responds.
The response is successful when at least one channel accepts the normalized
lead, preventing a visitor from resubmitting an already received request. Its
safe, status-only summary identifies completed attempts without exposing a
provider error, recipient, lead data or secret:

```json
{
  "data": {
    "accepted": true,
    "delivery": {
      "telegram": "succeeded",
      "email": "succeeded"
    }
  }
}
```

The endpoint returns an error only if both attempts fail. No submitted
name, phone, email, message, calculator context, coordinates or provider URL
is echoed back in an error response.

Each channel receives the same readable plain-text lead containing name, phone,
email (or `Not provided`), locale, optional message and the strictly normalized
Quick Calculator context. The email is sent from `EMAIL_FROM` (set this to
`website@yourenergy.am`) to the confirmed `CONTACT_EMAIL`; a submitted client
email is used only as `Reply-To`.

## Cloudflare configuration

### Required PVGIS preflight in Cloudflare Dashboard

Before enabling the public calculator, open the Pages project that serves the
production branch and complete these exact checks for both Preview and
Production environments:

1. Create or select a Cloudflare KV namespace, then bind it to the Pages
   project with the variable name **`PVGIS_CACHE`** (type: KV namespace).
2. Add a non-empty encrypted Pages secret named **`PVGIS_CACHE_SALT`**. Use a
   newly generated random value; do not reuse a public `VITE_*` value.
3. Redeploy the project, then request `/api/potential` with a confirmed point
   in Armenia. A missing binding or secret intentionally returns
   `PVGIS_CACHE_NOT_CONFIGURED`; it must be fixed in Dashboard, never by a
   browser-to-PVGIS request.

The repository cannot safely declare a Pages KV namespace ID because that ID
belongs to the owner account. The runtime validates the binding shape before a
provider request, and the browser translates its internal code into a normal
service-availability message.

Set these in the Cloudflare dashboard / `wrangler secret put`, never in
`VITE_*` variables or committed files:

| Binding                                                                    | Required for                                             | Notes                                                                                                                                                                                                                                                                      |
| -------------------------------------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GEOCODING_ENDPOINT`                                                       | `/api/geocode`                                           | HTTPS provider endpoint. With `GEOCODING_PROVIDER=nominatim`, it receives `q`, `format=jsonv2`, `countrycodes=am`, `accept-language`, and `limit=5`. Other providers receive `q`, `language`, and `limit` by default; `{query}` and `{locale}` placeholders are supported. |
| `GEOCODING_PROVIDER`                                                       | Optional                                                 | Set to `nominatim` for the Nominatim parameter mapping; otherwise it is the human-readable source name returned to the browser.                                                                                                                                            |
| `GEOCODING_USER_AGENT`                                                     | Public Nominatim                                         | Required when the endpoint is `nominatim.openstreetmap.org`; identifies YOURENERGY server-side and is never a browser value.                                                                                                                                               |
| `GEOCODING_API_KEY`                                                        | Optional                                                 | Sent in a header, never as a browser value.                                                                                                                                                                                                                                |
| `GEOCODING_API_KEY_HEADER` / `GEOCODING_API_KEY_PREFIX`                    | Optional                                                 | Header defaults to `authorization`; use prefix such as `Bearer `.                                                                                                                                                                                                          |
| `GEOCODING_QUERY_PARAM`, `GEOCODING_LOCALE_PARAM`, `GEOCODING_LIMIT_PARAM` | Optional                                                 | Use only for a provider with matching query parameter names.                                                                                                                                                                                                               |
| `PVGIS_CACHE`                                                              | `/api/quick-analysis`, `/api/potential`, `/api/analysis` | Cloudflare KV namespace binding. It is mandatory; use exactly this binding name.                                                                                                                                                                                           |
| `PVGIS_CACHE_SALT`                                                         | `/api/quick-analysis`, `/api/potential`, `/api/analysis` | Secret used only to salt cache keys. Never expose it in `VITE_*`, logs or source control.                                                                                                                                                                                  |
| `PVGIS_ENDPOINT`                                                           | Optional override                                        | HTTPS PVGIS `PVcalc` endpoint. If absent, the Function uses the documented public PVGIS endpoint server-side; no URL or key is sent by the browser.                                                                                                                        |
| `TELEGRAM_BOT_TOKEN`                                                       | `/api/lead`                                              | Telegram bot token used only by the Function to call `sendMessage`.                                                                                                                                                                                                        |
| `TELEGRAM_CHAT_ID`                                                         | `/api/lead`                                              | Mandatory Telegram chat ID for the site owner. The bot must have permission to post there.                                                                                                                                                                                 |
| `CF_EMAIL_API_TOKEN`                                                       | `/api/lead`                                              | Cloudflare API token with Email Sending permission. Never expose it to the browser.                                                                                                                                                                                        |
| `CF_ACCOUNT_ID`                                                            | `/api/lead`                                              | Cloudflare account ID used with the Email Service REST endpoint.                                                                                                                                                                                                           |
| `CONTACT_EMAIL`                                                            | `/api/lead`                                              | Required, confirmed Email Service destination for lead notifications.                                                                                                                                                                                                      |
| `EMAIL_FROM`                                                               | `/api/lead`                                              | Required verified sending address; set to `website@yourenergy.am`.                                                                                                                                                                                                         |
| `TURNSTILE_SECRET_KEY`                                                     | Optional                                                 | Enables server verification. When set, a token is required for each lead.                                                                                                                                                                                                  |
| `LEAD_REQUIRE_TURNSTILE`                                                   | Optional                                                 | Set to `true` to reject leads until Turnstile is configured. Default is `false`.                                                                                                                                                                                           |
| `API_FETCH_TIMEOUT_MS`                                                     | Optional                                                 | Server fetch timeout, clamped to 5–20 seconds; default 12 seconds. Values below 5 seconds are raised because a valid PVGIS request can take longer.                                                                                                                        |
| `ALLOW_INSECURE_PROVIDER_URLS`                                             | Local dev only                                           | Set `true` only for `http://localhost`, `127.0.0.1` or `[::1]` test adapters.                                                                                                                                                                                              |

The generic geocoder normalizes GeoJSON `features`, Nominatim-style arrays, and
objects with `results` or `data` arrays. For Nominatim, use a submit-only
address search — never autocomplete — and keep the endpoint switchable. The
public OSM endpoint is limited to one request per second per application,
requires an identifying `User-Agent`, caching where possible, attribution, and
must not receive personal or confidential information. For production home
addresses, use a self-hosted Nominatim instance or an approved contract
provider. A provider with another wire format needs a small adapter change in
`functions/_lib/geocoding.js`, not client-side parsing or a browser secret.

## Error codes

Shared validation: `METHOD_NOT_ALLOWED`, `INVALID_CONTENT_TYPE`, `INVALID_JSON`,
`PAYLOAD_TOO_LARGE`, `INVALID_INPUT`, `REQUEST_ABORTED`, `INTERNAL`.

Geocode: `GEOCODER_NOT_CONFIGURED`, `GEOCODER_TIMEOUT`,
`GEOCODER_UNAVAILABLE`, `GEOCODER_RESPONSE_INVALID`.

Potential and analysis: `PVGIS_NOT_CONFIGURED`, `PVGIS_TIMEOUT`,
`PVGIS_UNAVAILABLE`, `PVGIS_RESPONSE_INVALID`,
`PVGIS_CACHE_NOT_CONFIGURED`, `PVGIS_CACHE_UNAVAILABLE`,
`OUTSIDE_SERVICE_AREA`, `ROOF_AREA_REQUIRES_MEASURED_PLANE`.

Lead: `LEAD_DELIVERY_NOT_CONFIGURED`, `LEAD_DELIVERY_TIMEOUT`,
`LEAD_DELIVERY_UNAVAILABLE`, `LEAD_DELIVERY_REJECTED`,
`TURNSTILE_NOT_CONFIGURED`, `BOT_VERIFICATION_REQUIRED`,
`BOT_VERIFICATION_FAILED`, `BOT_VERIFICATION_UNAVAILABLE`.

## Local testability

The handlers export pure validation, URL construction, response normalization and
adapter factories. Unit tests can import them directly and inject `fetchImpl`;
no network call or Cloudflare account is needed. For an end-to-end Pages test,
bind a local KV namespace as `PVGIS_CACHE`, set a non-production
`PVGIS_CACHE_SALT` in ignored `.dev.vars`, and keep all local credentials out
of source control.
