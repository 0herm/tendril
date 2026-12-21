<div align="center">

<img src="frontend/public/images/logo/logo.svg" alt="Tendril logo" width="80" height="80" />

<h1>Tendril</h1>

<p>
  <sub><code>/ˈtɛn.drɪl/</code> &nbsp;·&nbsp; <i>TEN-dril</i>. The slender shoot a climbing plant sends out to reach,<br/>
  find, and latch onto support, just as the app reaches out to track what's worth holding onto.</sub>
</p>

<p>
  <b>A self-hosted tracker for movies &amp; TV shows.</b><br/>
  Track every episode, see what's coming up, and find what to watch next.
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-599459?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-599459?style=flat-square&logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-599459?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-599459?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Bun-599459?style=flat-square&logo=bun&logoColor=white" alt="Bun" />
  <img src="https://img.shields.io/badge/Hono-599459?style=flat-square&logo=hono&logoColor=white" alt="Hono" />
  <img src="https://img.shields.io/badge/Cloudflare_Workers-599459?style=flat-square&logo=cloudflareworkers&logoColor=white" alt="Cloudflare Workers" />
  <img src="https://img.shields.io/badge/Cloudflare_D1-599459?style=flat-square&logo=cloudflare&logoColor=white" alt="Cloudflare D1" />
  <img src="https://img.shields.io/badge/TMDB-599459?style=flat-square&logo=themoviedatabase&logoColor=white" alt="TMDB" />
</p>

<br/>

<img src="docs/screenshots/home.png" alt="Tendril's home page on desktop and on a phone" width="100%" />

</div>

<br/>

Tendril is a movie and TV tracker that runs on your own Cloudflare account. It records what you watch down to the episode, tells you when something you follow has a new episode or release, and suggests what to watch next. Home shows what's trending, the next episode of each show you're watching, what's coming up this month, and your watchlist with where each title streams. It works on phones and desktops and can be installed as an app.

## 🎬 Features

### Discover and search

Browse by genre and sort by popular, top rated, newest or A to Z. My services limits results to the streaming services you pay for, and Surprise me picks a well rated title you haven't seen. Search shows results as you type, and <kbd>Ctrl</kbd> <kbd>K</kbd> (<kbd>⌘</kbd> <kbd>K</kbd> on a Mac) opens it from any page.

<p align="center">
  <img src="docs/screenshots/find.png" alt="Discover's genre tiles on desktop, and search results for Dune on a phone" width="100%" />
</p>

### Title pages

Each movie or show page has the trailer, cast, where it streams in your region, your rating and your progress. Episodes are listed by season with a tick for each one. Below them are the rest of the collection and similar titles.

<p align="center">
  <img src="docs/screenshots/title.png" alt="Severance's show page on desktop and on a phone" width="100%" />
</p>

### Library

The library has your total watch time, Continue watching, your watchlist and lists, and a month-by-month history of what you've watched. The Rate page shows one unrated title at a time.

<p align="center">
  <img src="docs/screenshots/library.png" alt="Library on desktop and the Rate page on a phone" width="100%" />
</p>

### Upcoming

Upcoming lists new episodes and releases for everything you track by date, along with films coming to cinemas and what's airing this week. If you follow a collection, its next film appears here too.

<p align="center">
  <img src="docs/screenshots/upcoming.png" alt="Upcoming on desktop and on a phone" width="100%" />
</p>

### For you

For you builds recommendations from what you've watched and how you rated it: top picks, hidden gems, new releases, your most watched genres, and a row of similar titles for each one you rated highly.

<p align="center">
  <img src="docs/screenshots/foryou.png" alt="For you recommendations on desktop and on a phone" width="100%" />
</p>

### Stats

Hours watched, genres, release decades, your ratings and your favourites.

<p align="center">
  <img src="docs/screenshots/stats.png" alt="Stats on desktop and on a phone" width="100%" />
</p>

### Also included

- Notifications for new episodes, releases and new films in followed collections, with optional push notifications. Each kind can be turned off.
- Passkey sign-in, with no passwords.
- Settings for region, language, time zone, original or translated titles, streaming services and adult content.
- Export and import of all your data as JSON.
- Installable as a PWA.
- Runs on the Cloudflare free plan: static assets, one Worker and a D1 database.

## 🚀 Run your own

### How it runs

The UI is a Next.js static export served as Cloudflare Workers static assets. A small Hono Worker in `frontend/worker` handles everything under `/api`: passkey login, a passthrough to TMDB that keeps the token server side, and the database calls. Data lives in Cloudflare D1. A Cron Trigger runs every 5 minutes and checks a slice of your titles for notifications, so every title gets checked once every 6 hours.

### Deploy to Cloudflare

From `frontend/`, install and create the database:

~~~
bun install
bunx wrangler d1 create tendril --jurisdiction eu
~~~

Put the printed `database_id` in `wrangler.jsonc`, set the [secrets](#worker-secrets), then create the tables and deploy:

~~~
bunx wrangler d1 execute tendril --remote --file ../db/init.sql
bun run deploy
~~~

Add your domain under **Workers & Pages, tendril, Settings, Domains & Routes**, open it and create your passkey.

When you update Tendril, run the `d1 execute` line again before deploying. It skips anything that already exists, so it is safe to run again.

### Worker secrets

Set each one with `bunx wrangler secret put <NAME>` from `frontend/`.

| Name              | Notes                                                                     |
|-------------------|---------------------------------------------------------------------------|
| TMDB_ACCESS_TOKEN | API read access token for The Movie Database                              |
| SESSION_SECRET    | Any long random string, used to sign the session cookie                   |
| VAPID_PUBLIC_KEY  | Public key for push notifications                                         |
| VAPID_PRIVATE_KEY | Private key for push notifications                                        |
| ORIGIN            | The full site URL, for example `https://tendril.example.com`              |
| RP_ID             | The site's hostname, for example `tendril.example.com`, used for passkeys |

Generate a VAPID key pair with `bunx web-push generate-vapid-keys`.

<details>
<summary><b>Automatic deploys from GitHub</b></summary>

<br/>

Every push to `main` that touches `frontend/` runs `.github/workflows/deploy.yml`, which tests and deploys the Worker. It needs a `production` environment limited to `main` with two secrets:

| Name                  | Notes                                                |
|-----------------------|------------------------------------------------------|
| CLOUDFLARE_API_TOKEN  | API token with Workers Scripts: Edit for this Worker |
| CLOUDFLARE_ACCOUNT_ID | Your Cloudflare account ID                           |

</details>

## 🧪 Local development

Create `frontend/.dev.vars` with the [secrets](#worker-secrets) above, using `ORIGIN=http://localhost:8787` and `RP_ID=localhost`. Then from `frontend/`:

~~~
bunx wrangler d1 execute tendril --local --file ../db/init.sql
bun run build
bunx wrangler dev
~~~

Then go to http://localhost:8787. After each `bun run build`, restart `wrangler dev` so it picks up the new files.
