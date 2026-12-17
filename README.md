<div align="center">

<img src="frontend/public/images/logo/logo.svg" alt="Tendril logo" width="80" height="80" />

<h1>Tendril</h1>

<p>
  <sub><code>/ˈtɛn.drɪl/</code> &nbsp;·&nbsp; <i>TEN-dril</i>. The slender shoot a climbing plant sends out to reach,<br/>
  find, and latch onto support, just as the app reaches out to track what's worth holding onto.</sub>
</p>

<p>
  <b>A self-hosted media tracker for movies &amp; TV shows.</b><br/>
  Search, explore recommendations, browse categories, track upcoming releases,<br/>
  and stay on top of what you're watching.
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

</div>

---

### ✨ Features

- **Find something to watch.** A hero carousel puts trending and featured titles front and centre. Browse trending, popular, top rated, new, and upcoming titles for both movies and TV shows, or just search for the one you already have in mind.
- **Made for you.** A personal **For You** page learns from what you've watched and how you've rated it, then builds recommendation rows (top picks, hidden gems, fresh releases, more like the genres you lean into, and rows for the titles you loved) that get sharper the more you watch and rate.
- **Dig into the details.** Every title gets its own page with the trailer, cast and crew, the studios and networks behind it, and a "More Like This" rail for when one good film turns into a whole evening.
- **Keep track of what you've seen.** Mark things watched, and for shows it goes season by season and episode by episode, so "Continue Watching" actually knows where you left off.
- **Make it yours.** Build your own lists and organize titles however makes sense to you.
- **See your habits.** Stats add up how many movies and shows you've finished and how many hours you've poured into them. (No judgement.)
- **Can't decide?** Hit **Surprise me** and let it pick for you.
- **Get a nudge.** Opt into push notifications and Tendril will tell you when something you're tracking lands, or when a new entry shows up in a collection you follow.
- **No passwords.** Sign in with a passkey. Nothing to remember, nothing to leak.
- **Set it up your way.** Region, language, timezone, original vs. localized titles, and whether to include adult content are all yours to configure.
- **Install it like an app.** It's a PWA, so it lives on your home screen and works like a native app.
- **Yours, on your own account.** Runs on your own Cloudflare account and fits the free plan: a static site, one small Worker and a D1 database.

### 📸 Screenshots

<table>
  <tr>
    <td colspan="2"><img src="docs/screenshots/home.png" alt="Home" width="100%" /></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/screenshots/for_you.png" alt="For You, personalized recommendations" width="100%" /></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/continue_watching.png" alt="Continue Watching" width="100%" /></td>
    <td width="50%"><img src="docs/screenshots/search.png" alt="Search" width="100%" /></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/show_stranger_things.png" alt="Show detail" width="100%" /></td>
    <td width="50%"><img src="docs/screenshots/discover.png" alt="Discover" width="100%" /></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/discover_action.png" alt="Browse by genre" width="100%" /></td>
    <td width="50%"><img src="docs/screenshots/stats.png" alt="Watching stats" width="100%" /></td>
  </tr>
</table>

### 🧱 How it runs

The UI is a Next.js static export served as Cloudflare Workers static assets. A small Hono Worker in `frontend/worker` handles everything under `/api`: passkey login, a passthrough to TMDB that keeps the token server side, and the database calls. Data lives in Cloudflare D1. A Cron Trigger runs every 5 minutes and checks a slice of your titles for push notifications, so every title gets checked once every 6 hours.

### ⚙️ Worker Secrets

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

### 🚀 Deploy to Cloudflare

From `frontend/`:

~~~
bun install
bunx wrangler d1 create tendril --jurisdiction eu
~~~

Put the printed `database_id` in `wrangler.jsonc`, then create the tables, set the secrets above and deploy:

~~~
bunx wrangler d1 execute tendril --remote --file ../db/init.sql
bun run deploy
~~~

Add your domain under **Workers & Pages, tendril, Settings, Domains & Routes**, open it and create your passkey.

### 🔁 Automatic Deploys

Every push to `main` that touches `frontend/` runs `.github/workflows/deploy.yml`, which tests and deploys the Worker. It needs a `production` environment limited to `main` with two secrets:

| Name                  | Notes                                                |
|-----------------------|------------------------------------------------------|
| CLOUDFLARE_API_TOKEN  | API token with Workers Scripts: Edit for this Worker |
| CLOUDFLARE_ACCOUNT_ID | Your Cloudflare account ID                           |

### 🧪 Local Development

Create `frontend/.dev.vars` with the secrets above, using `ORIGIN=http://localhost:8787` and `RP_ID=localhost`. Then from `frontend/`:

~~~
bunx wrangler d1 execute tendril --local --file ../db/init.sql
bun run build
bunx wrangler dev
~~~

Then go to: http://localhost:8787

