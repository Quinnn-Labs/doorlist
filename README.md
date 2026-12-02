# Doorlist

Event tickets with QR check-in, built on [Interlude](https://useinterlude.com).

Organisers create an event, share the RSVP link, and hand door staff a code. Staff open `/scan` on their phones, enter the code, and scan tickets. A ticket gets in once, however many phones scan it at the same moment.

## What Interlude does here

- **Auth.** Organisers sign in with Interlude end-user auth in the browser. The server checks each token with `auth/me`.
- **Data.** There are three private tables: `events`, `tickets` and `checkins`. Only the server's secret key can read or write them.
- **Correctness lives in Postgres, not in JavaScript:**
  - `checkins.ticket_id` is UNIQUE, so a second scan is a 409 and reads as "already used".
  - `tickets.seat_key` (`event:n`) is UNIQUE, so capacity holds under concurrent RSVPs.
  - `tickets.rsvp_key` (`event:email`) is UNIQUE, so each email gets one RSVP.
  - `events.staff_code_hash` is UNIQUE. Staff codes are stored hashed, expire after 24 hours, and stop working when rotated.

## Run it

1. In the Interlude dashboard, create a project, then:
   - a **secret key** with the DEVELOPER role, which goes in `INTERLUDE_API_KEY`;
   - a **publishable key**, which goes in `NEXT_PUBLIC_INTERLUDE_PUBLISHABLE_KEY`;
   - email sign-in, switched on under Auth;
   - optionally, Google and Apple sign-in (see below).
2. Copy `.env.example` to `.env.local` and fill it in. Every setting is read at runtime, so the same values work locally and on Cloudflare. `DOORLIST_SECRET` must be at least 32 random characters: `openssl rand -base64 32`.
3. Install and set up:

```sh
npm install
npm run setup   # creates the tables and constraints; safe to re-run
npm run dev     # http://localhost:3010
```

`npm run seed` adds a demo organiser with three events to the project. Don't run it against a project real people use.

## Deploy to Cloudflare

Doorlist runs on Cloudflare Workers through [OpenNext](https://opennext.js.org/cloudflare). The Worker is called `doorlist` (see `wrangler.jsonc`).

### From GitHub (Workers Builds)

1. In Cloudflare, go to **Workers & Pages → Create → Import a repository** and pick this repo. The default commands work: `npm run build` builds the Worker, and `npx wrangler deploy` deploys it.
2. Under the Worker's **Settings → Variables and secrets**, add these. Every value is read when a request comes in, never at build time, so build variables aren't needed.
   - `INTERLUDE_PROJECT_ID`
   - `INTERLUDE_API_KEY`, as a secret
   - `NEXT_PUBLIC_INTERLUDE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_AUTH_PROVIDERS`, for example `google,apple`
   - `DOORLIST_SECRET`, as a secret
   - `APP_URL` (optional): the public origin, for example `https://doorlist.example.com`. Ticket and RSVP links are built from it. Without it, they use the address of the request.
3. If you use Google or Apple sign-in, add your site's origin followed by `/auth/callback` as a redirect URL on the project's Authentication screen in Interlude.

The publishable key and the provider list still reach the browser. The server sends them when each page loads, instead of baking them into the build. The publishable key is meant to be public.

### From your machine

```sh
npm run deploy    # build, then deploy using the Worker's settings in Cloudflare
npm run preview   # the same build, run locally on Cloudflare's runtime with .dev.vars
```

For `preview`, copy `.env.local` to `.dev.vars`.

### Version note

Next is pinned to 16.4.6. With Next 16.5, OpenNext 1.20.19 builds a Worker that fails every request: it tries to `require` `functions-config-manifest.json`. Upgrade Next only once OpenNext supports 16.5.

The sign-in and RSVP rate limits are kept in memory, so on Workers each isolate counts separately. Interlude's own per-IP limits still apply to every sign-in.

A Free Interlude project has 5 MB of database space, which is enough for a few thousand tickets. When the project is full, Interlude refuses new rows, and that includes check-ins. Upgrade the plan before a large event.

## Google and Apple sign-in

Organisers can sign in with Google or Apple as well as email. Each Interlude project uses its own provider credentials.

1. In the Interlude dashboard, open the project's Authentication screen and start enabling Google or Apple. The screen shows a **callback URL** with a copy button.
2. **Google.** In Google Cloud, create an OAuth client of type *Web application*. Paste the callback URL as an authorised redirect URI.
3. **Apple.** In Apple Developer, create a Services ID with Sign in with Apple. Paste the callback URL as its return URL, then create a Sign in with Apple key (`.p8`).
4. Back on the Authentication screen, finish enabling each provider:
   - For Google, enter the client ID and secret.
   - For Apple, enter the Services ID, Team ID, Key ID and `.p8` key.
   - For both, add Doorlist's callback page as a redirect URL: `https://your-doorlist-domain/auth/callback`, plus `http://localhost:3010/auth/callback` for local work.
5. Set `NEXT_PUBLIC_AUTH_PROVIDERS=google,apple`, or list only the providers you enabled. A provider that isn't listed gets no button. This keeps people from clicking into a provider the project hasn't configured.

## Pages

| Path | Who | What |
| --- | --- | --- |
| `/events` | organiser | your events |
| `/events/:id` | organiser | live numbers, guest list, door code, issue tickets, CSV export |
| `/e/:slug` | public | event page and RSVP |
| `/t/:token` | guest | the ticket and its QR code |
| `/scan` | door staff | join with a code, then scan |
| `/auth/callback` | organiser | finishes a Google or Apple sign-in |

## Tests

```sh
npm test
```

The tests run against a real Interlude, using the project in `.env.local`. They create organisers and events, so point `.env.local` at a test project before running them, never at production. Between them they show:

- 50 concurrent scans of one ticket produce exactly one admission;
- 12 concurrent RSVPs for 5 seats produce 5 tickets;
- forged, revoked and other-event tickets are refused;
- one organiser can't see another's events;
- rotated staff codes and forged staff cookies are rejected;
- CSV export escapes spreadsheet formulas.
