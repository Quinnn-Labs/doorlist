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
2. Copy `.env.example` to `.env.local` and fill it in. `DOORLIST_SECRET` must be at least 32 random characters: `openssl rand -base64 32`.
3. Install and set up:

```sh
npm install
npm run setup   # creates the tables and constraints; safe to re-run
npm run seed    # optional: a demo organiser with three events
npm run dev     # http://localhost:3010
```

In production, set `APP_URL` to the public origin so that ticket and RSVP links point at it.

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

The tests run against a real Interlude, using the project in `.env.local`. Between them they show:

- 50 concurrent scans of one ticket produce exactly one admission;
- 12 concurrent RSVPs for 5 seats produce 5 tickets;
- forged, revoked and other-event tickets are refused;
- one organiser can't see another's events;
- rotated staff codes and forged staff cookies are rejected;
- CSV export escapes spreadsheet formulas.
