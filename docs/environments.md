# Environments

The Theorist runs in three separate copies.

| | Local | Staging | Live |
| --- | --- | --- | --- |
| What it is for | writing code | looking at a change before readers do | readers |
| Where it runs | `npm run dev`, http://localhost:3000 | Vercel preview of the `main` branch and of every pull request | www.the-theorist.com |
| Git | any branch | `main` | `production` |
| Database | live content, read-only | live content, read-only | live, read and write |
| Paid services (OpenAI, Brave, Stripe, X) | whatever your own env file holds | off | on |
| Email | never sent | never sent | sent |
| Visitor statistics | not counted | not counted | counted |
| Scheduled jobs | never run | never run | run |
| Search engines | not reachable | blocked | allowed |

A "STAGING" or "LOCAL" label in the bottom left corner says which copy you are looking at.
The live site has no label.

## How a change goes live

1. Branch from `main`, open a pull request. **Checks** runs types, lint, tests, a build and
   every database migration on an empty database.
2. Merge to `main`. Vercel updates staging. The live site does not change.
3. Look at staging (you need to be signed in to Vercel).
4. GitHub → Actions → **Élesítés** → Run workflow → type `ELES`. This moves `production` to
   the commit on `main` and Vercel builds the live site from it.

Step 4 happens only when the owner asks for it. Nobody pushes to `production` by hand.

### When the change contains a database migration

Staging and live share one database for now (see below), so a migration is a live change.

1. The migration must work with the code that is live now *and* with the new code.
2. Apply it after the pull request is merged and before the release:
   `supabase db push --linked`
3. Start **Élesítés** and also type `KESZ` in the second field. Without it the release stops.

### Going back

Vercel → Deployments → the previous production deployment → **Instant Rollback**. Then
revert the commit on `main` and release again, otherwise the next release brings it back.

## Why staging cannot write

Staging has no database of its own yet. Its `SUPABASE_SERVICE_KEY` is the public visitor
key, so row level security gives it exactly what an anonymous reader gets: published
content, no accounts, no drafts, no scheduler, no writes.

This only holds while every table refuses visitor writes. `tests/database-invariants.sql`
checks that on every pull request, so a new table or policy that lets visitors write fails
the build. Writes belong in an API route that uses the service key.

What this means when you test there:

- Reading works: feed, articles, boards, documents, topic pages.
- The admin console, new Oracle runs, votes and comments do not. Test those locally
  against a throwaway database (`supabase start`, needs Docker).
- Accounts are the exception: signing up on staging creates a real account.

To give staging its own database later: create the Supabase project, run
`supabase db push` against it, and change the three `SUPABASE` variables in Vercel's
Preview scope. No code changes.

## Local setup

Copy `.env.local.example` to `.env.local`. Then keep the live service key out of day to day
work with a second file, `.env.development.local`, which wins over `.env.local` in
`npm run dev`:

```
SUPABASE_SERVICE_KEY=<same value as NEXT_PUBLIC_SUPABASE_ANON_KEY>
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
CRON_SECRET=
```

Import scripts in `scripts/` read `.env.local` directly, so they still write to the live
database. Run them on purpose.

This repository is public. No key, password or customer data belongs in it, or in a pull
request, a workflow log or a screenshot.
