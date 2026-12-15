# Rate The Landlord

[![Website](https://img.shields.io/badge/website-ratethelandlord.org-blue)](https://ratethelandlord.org)
[![License](https://img.shields.io/badge/license-GPL--3.0-blue)](LICENSE.md)

**Rate The Landlord** is a community-driven platform that helps renters share their experiences with landlords and discover information about rental housing.

The application is a full-stack [Next.js](https://nextjs.org/) application. It provides the user interface, server-side functionality, API routes, authentication, and database access within a single repository.

**Website:** https://ratethelandlord.org

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [Database](#database)
- [Available Commands](#available-commands)
- [Testing and Code Quality](#testing-and-code-quality)
- [Authentication and Security](#authentication-and-security)
- [Internationalization](#internationalization)
- [Production Deployment](#production-deployment)
- [Contributing](#contributing)
- [License](#license)

## Features

- **Landlord reviews:** Submit and discover reviews of landlords.
- **Search and discovery:** Find landlord information and existing reviews.
- **Review moderation:** Support for managing inappropriate or spam submissions.
- **User authentication:** Authenticated functionality powered by Auth0.
- **Administration:** Administrative features with role-based access.
- **Database integration:** PostgreSQL-backed application data.
- **Internationalization:** Canadian English (`en-CA`) and French (`fr-CA`).
- **Location-based functionality:** Map integrations for supported features.
- **Spam protection:** Google reCAPTCHA integration for review submissions.
- **Analytics:** Product analytics using PostHog.
- **SEO:** Search engine metadata, sitemap generation, and environment-specific indexing.
- **Responsive interface:** React components styled with Tailwind CSS.
- **Accessibility testing:** Automated component accessibility checks.

See [docs/posthog-events.md](docs/posthog-events.md) for the current PostHog event inventory.

## Technology Stack

| Area | Technology |
| --- | --- |
| Full-stack framework | Next.js 16 |
| UI library | React |
| Language | TypeScript |
| Routing | Next.js App Router |
| Styling | Tailwind CSS 4 |
| State management | Redux Toolkit and React Redux |
| Data fetching | SWR |
| Database | PostgreSQL |
| Database client | `postgres` |
| Authentication | Auth0 |
| Review code hashing | bcrypt |
| Internationalization | next-intl |
| Maps | Mapbox GL and react-map-gl |
| Analytics | PostHog |
| CAPTCHA | Google reCAPTCHA |
| Package manager | Bun 1.4.5 |
| Unit and component testing | Jest and React Testing Library |
| Accessibility testing | jest-axe |
| Linting | ESLint |
| Formatting | Prettier |
| Git hooks | Husky |
| Production runtime | Node.js 24 |
| Containerization | Docker |

## Architecture

Rate The Landlord is maintained in a **single full-stack repository**. The former standalone backend is no longer part of the active application architecture.

Next.js handles both the frontend and server-side application functionality, including API routes and database operations.

The application uses the Next.js App Router. Localized pages live under `app/[locale]/`, and API routes live under `app/api/`.

### Repository structure

```text
.
├── .github/           # GitHub workflows and repository automation
├── app/               # Next.js App Router layouts, pages, and API routes
│   ├── [locale]/      # Localized pages
│   └── api/           # API endpoints
├── docs/              # Architecture and project documentation
├── migrations/        # Ordered database migrations
├── messages/          # Localization messages
├── proxy.ts           # Auth0 and locale request handling
├── public/            # Static assets
├── src/               # Application source code
│   ├── components/    # UI, grouped by feature and shared purpose
│   ├── lib/           # Domain logic and application services
│   ├── redux/         # Redux store and state slices
│   ├── styles/        # Global styles
│   ├── types/         # Shared TypeScript types
│   └── util/          # Utilities, hooks, and location data
├── Dockerfile         # Production container image
├── compose.yml        # Docker Compose configuration
├── next.config.ts     # Next.js configuration
├── package.json       # Dependencies and scripts
└── bun.lock           # Bun dependency lockfile
```

Route modules should stay focused and delegate reusable work to `src/`. See [docs/architecture.md](docs/architecture.md) for directory responsibilities, placement rules, and naming conventions.

## Prerequisites

For local development, you will need:

- [Git](https://git-scm.com/)
- [Bun 1.4.5](https://bun.sh/)
- [Node.js 24](https://nodejs.org/) (see `.node-version`)
- PostgreSQL
- Access to the credentials for any external services required by the features you are developing

Auth0, Google reCAPTCHA, map services, and PostHog require their respective configurations when working on functionality that depends on them.

Docker is optional for local development but useful for validating the production container.

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/RateTheLandlord/RateTheLandlord.git
cd RateTheLandlord
```

### 2. Use the development branch

`develop` is the primary branch for day-to-day development.

```bash
git switch develop
```

### 3. Configure environment variables

Create a local environment file from the example:

```bash
cp .env.example .env
```

Populate the values required for your local environment. See [Environment Configuration](#environment-configuration).

Never commit credentials, production secrets, or populated local environment files.

### 4. Install dependencies

```bash
bun install --frozen-lockfile
```

Use Bun 1.4.5 and the committed lockfile to keep dependency resolution consistent across development environments. The production build and runtime use Node.js 24, matching CI and the Docker image.

### 5. Configure PostgreSQL

Create a development database and set `DATABASE_URL` in `.env`.

Apply the migrations using the command in [Database](#database).

### 6. Start the development server

```bash
bun run dev
```

The application will be available at:

http://localhost:3000

Next.js provides hot reloading during development.

## Environment Configuration

Copy `.env.example` for local development. The server checks `DATABASE_URL` on startup. During `bun run dev`, you may leave all five Auth0 variables empty. If you set any of them, supply the complete set. A production-mode server, including the staging Docker container, requires the complete Auth0 configuration and `CAPTCHA_SECRET_KEY`.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_ENVIRONMENT` | `production` enables indexing and ads. `development` disables indexing and skips AI moderation for new submissions. |
| `PORT` | Application server port |
| `ORIGIN_URL` | Origin allowed by the routes that set CORS headers |
| `DATABASE_URL` | PostgreSQL connection string |
| `RATE_LIMIT_CLIENT_IP_HEADER` | Optional override for the request header overwritten by the trusted reverse proxy. Production-mode servers default to `x-rtl-client-ip`. |
| `AUTH0_DOMAIN` | Auth0 tenant domain, such as `example.us.auth0.com` |
| `AUTH0_CLIENT_ID` | Auth0 application client ID |
| `AUTH0_CLIENT_SECRET` | Auth0 application client secret |
| `APP_BASE_URL` | Application base URL used by Auth0 |
| `AUTH0_SECRET` | Secret used for Auth0 session handling |
| `NEXT_PUBLIC_CAPTCHA_SITE_KEY` | Site key for the browser reCAPTCHA integration |
| `CAPTCHA_SECRET_KEY` | Server-side reCAPTCHA secret |
| `OPENAI_API_KEY` | Enables AI review moderation. Reviews that cannot be checked are flagged for manual review. User edits run moderation in every environment. |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Mapbox integration |
| `NEXT_PUBLIC_POSTHOG_HOST` | PostHog host |
| `NEXT_PUBLIC_POSTHOG_KEY` | PostHog project key |
| `ADSENSE_COOKIEBOT_DOMAIN_GROUP_ID` | Cookiebot domain group UUID used at runtime for AdSense consent in production builds |
| `GAM_LIMITED_AD_UNIT_PATH` | Optional public Google Ad Manager path for [Limited Ads without a TC string](#limited-ads-without-a-tc-string). Leave empty until inventory is ready. |

Set `NEXT_PUBLIC_` variables before building because Next.js embeds their values in the build. Keep secrets in the runtime environment. See [Authentication](#authentication) for Auth0 claims and callback URLs.

## Database

The application uses PostgreSQL through the `postgres` package.

Configure the connection with `DATABASE_URL`:

```dotenv
DATABASE_URL="postgresql://username:password@localhost:5432/database"
```

Create the database, then run this command from the repository root after installing dependencies. It passes the application's connection URL to Ley and applies pending TypeScript migrations in filename order. Ley records applied filenames in the `migrations` table.

```bash
bun --env-file=.env -e '
const url = process.env.DATABASE_URL;
if (!url) throw new Error("Set DATABASE_URL");
const { default: postgres } = await import("postgres");
const ley = require("ley");
const driver = require("ley/lib/clients/postgres");
const applied = await ley.up({
  dir: "migrations",
  driver: { ...driver, connect: () => postgres(url, { max: 1 }) },
});
console.log(applied.length ? applied.join("\n") : "No pending migrations");
'
```

Migration `016-review-indexes.ts` requires a role that can create missing indexes on `public.review` and install `pg_trgm` if the extension is absent. The migration reuses equivalent valid indexes. It creates missing indexes inside the migration transaction, which can block review writes while the indexes are built.

Migrations create the schema. A fresh database starts with empty tenant resources, reviews, and map location tables. Use development fixtures or an approved staging snapshot to exercise pages and features that need data. Add a numbered migration for schema changes.

## Available Commands

Use Bun for development commands and Node.js 24 for the production build and server.

| Command | Description |
| --- | --- |
| `bun run dev` | Start the development server |
| `npm run build` | Build the production application |
| `node .next/standalone/server.js` | Start the built standalone server after supplying its assets and locale files |
| `bun run lint` | Run ESLint and automatically fix supported issues |
| `bun run lint:merge` | Run ESLint without automatically fixing files |
| `bun run format` | Format TypeScript and TSX files under `app/` and `src/`, plus `proxy.ts` |
| `bun run tsc` | Run TypeScript type checking |
| `bun run test` | Run Jest in watch mode |
| `bun run test:merge` | Run Jest tests related to changed files without watch mode |
| `bun run test:ci` | Run the full Jest suite once, serially |
| `bun run knip` | Check for unused production files, exports, and dependencies |

Next.js serves `/sitemap.xml` from `app/sitemap.ts`. It reads public review data at request time and uses production URLs in both locales.

## Testing and Code Quality

The project uses Jest and React Testing Library for unit and component tests.

Run tests related to changed files during local development:

```bash
bun run test:merge
```

Run the full test suite once:

```bash
bun run test:ci
```

For interactive test development:

```bash
bun run test
```

Run type checking:

```bash
bun run tsc
```

Run the non-fixing lint command:

```bash
bun run lint:merge
```

Format supported files:

```bash
bun run format
```

### Testing expectations

When adding or changing functionality:

- Add or update tests for relevant behavior.
- Test important success, failure, and validation states.
- Mock external services where appropriate.
- Include accessibility assertions for relevant UI components.
- Run the applicable tests, type checks, and lint checks before opening a pull request.

The project uses `jest-axe` to help detect accessibility violations in component tests.

### Git hooks

The Husky pre-commit hook runs `check-tests.sh`, tests related to changed files, `lint-staged`, formatting, and Knip. Pull-request CI runs lint, the full Jest suite, TypeScript, and the production build.

Dependency installation initializes Husky through the package's `prepare` script.

## Authentication and Security

### Authentication

Authentication is implemented with Auth0 using `@auth0/nextjs-auth0`.

The Auth0 SDK handles `/auth/login`, `/auth/callback`, and the other `/auth/*` endpoints. The localized `/login` page redirects to `/auth/login`; successful login lands on the localized `/login/complete` page. That page redirects users with the `ADMIN` role to the admin area and other users to the homepage. Register `${APP_BASE_URL}/auth/callback` as an allowed callback URL in Auth0 and use the current environment's app URL for its allowed logout and web origin settings.

Configure an Auth0 Action to set `https://ratethelandlord.org/roles` to the string `ADMIN` for admins, and set `https://ratethelandlord.org/admin_id` to the moderator's string ID. Flagged-keyword and suspicious-landlord changes require the ID `rtl-001`. The app copies both claims into the session. Use the same claim namespace in each environment and start a new session after changing the claims.

### Application security

The Next.js configuration includes security response headers, including:

- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: SAMEORIGIN`

Review the existing security conventions when modifying authentication, API routes, user input handling, or response headers.

Never commit secrets or expose server-only credentials to client-side code.

### CAPTCHA

Google reCAPTCHA protects review submission. Self-service edits and removals also use it for an extra verification step after failed review-code attempts reach the retry limit.

Configure the public site key and server-side secret to test the relevant functionality locally. Ensure the CAPTCHA provider permits the hostname used by your development environment.

## Internationalization

The application supports:

- `en-CA` — English (Canada)
- `fr-CA` — French (Canada)

Canadian English (`en-CA`) is the default locale and uses unprefixed URLs. Canadian French uses `/fr-CA`. The request language and `NEXT_LOCALE` cookie can redirect an unprefixed request to the French locale.

Translation resources are maintained in `messages/`, and the application uses its existing next-intl integration.

When introducing or modifying user-facing text, use the established localization system rather than hard-coding strings into components.

Both supported locales should be considered when changing UI text, validation messages, or user-facing errors.

## Production Deployment

The application is containerized with Docker and configured to use Next.js standalone output.

The production image is built using a multi-stage Dockerfile. It installs dependencies with Bun, builds the application, and copies the standalone output into a smaller Node.js runtime image. The application runs as a non-root user and listens on port `3000`.

### Build and run with Docker

Build a production-mode image for local testing with development behavior. Export the public integration values you need before building.

```bash
docker build -t rate-the-landlord \
  --build-arg NEXT_PUBLIC_ENVIRONMENT=development \
  --build-arg NEXT_PUBLIC_CAPTCHA_SITE_KEY \
  --build-arg NEXT_PUBLIC_MAPBOX_TOKEN \
  --build-arg NEXT_PUBLIC_POSTHOG_HOST \
  --build-arg NEXT_PUBLIC_POSTHOG_KEY .
```

Apply pending migrations separately. Then run the image with the required runtime values in `.env`. Use a database hostname the container can reach and set `APP_BASE_URL` to the browser-facing origin.

```bash
docker run --rm -p 3000:3000 --env-file .env rate-the-landlord
```

The included Compose file provides an alternative way to run the application. Pass the same public build arguments to `docker compose build` before starting it with `docker compose up -d`.

The sample commands expose the app at `http://localhost:3000`.

### Production configuration

The Next.js configuration uses:

```typescript
output: 'standalone'
```

The Dockerfile includes the standalone output, static assets, public assets, locale message files, and the Linux x64/glibc `bcrypt` binary. Include these files when running the standalone server outside Docker.

The production-mode Node.js server schedules the review purge at startup. Reviews due for deletion are purged daily at midnight in the server's time zone. `GET /api/cron` remains available for health checks.

A push to `develop` publishes the `dev` image and dispatches the E2E monitoring workflow. A stable GitHub release runs the E2E release gate before publishing the production image. These workflows publish images. Apply database migrations and configure runtime credentials in the hosting environment separately.

### Shared API rate limits

Before rolling out the rate limiter to staging or production, configure the trusted reverse proxy to overwrite `X-RTL-Client-IP` with one verified client IP address. If the proxy already overwrites another single-address header, set `RATE_LIMIT_CLIENT_IP_HEADER` to that header name. Restrict origin access to the proxy so public requests can reach the app only through the hop that overwrites the header. For a CDN in front of the proxy, use the CDN's client address only after verifying the proxy connection came from that CDN. Apply the same configuration when testing a production-mode Docker image locally. Local `bun run dev` defaults to Next.js's `X-Forwarded-For` header and uses loopback for direct requests without that header.

Apply `019-api-rate-limits.ts` with the [database migration command](#database) before restarting the app. Point all replicas at the same writable PostgreSQL database. The runtime database role needs `SELECT`, `INSERT`, `UPDATE`, and `DELETE` on `api_rate_limit`. Deploy and verify staging before rolling out to production. An application rollback can leave the additive table and index in place.

| Budget | Requests per client IP |
| --- | --- |
| Browsing and read APIs | 60 per minute |
| Review submission | 2 per seven days in production and 1,000 per seven days in development builds |
| Review reports | 10 per minute |
| Review-code edits and removals | 20 per minute, shared by both actions |
| Revalidation | 20 per minute |

Each window starts with its first request. CORS preflights run without using a budget. PostgreSQL updates counters atomically, and exhausted budgets return `429`. The server treats expired counters as fresh immediately and deletes expired rows in batches every five minutes. Counter rows hold the client IP, scope, request count, and expiration time.

If the rate-limit check cannot get a verified client IP or reach the counter store, browsing can proceed to the route's normal data read. Submission, reporting, review-code actions, and revalidation return `503` until the check is available. Test the ingress configuration and shared state using both replicas when validating the rollout.

### Advertising consent rollout

Prepare and test the publisher configuration before releasing the AdSense consent integration. The application waits for the consent manager and leaves ad slots empty while there is no usable advertising decision.

1. In [Cookiebot](https://www.cookiebot.com/en/developer/), create a domain group for the correct staging and production hostnames. Use its Google-certified TCF banner worldwide, enable explicit consent, include Google Advertising Products as a vendor, and publish English and French. Use a multilevel banner with **Reject All / Selection / Allow All**. Explain that **Statistics** controls PostHog analytics storage and that the advertising controls apply to Google AdSense. The footer's **Cookie settings** button reopens the same prompt. If the domain group previously presented an advertising-only notice, renew consent before using its Statistics choice for PostHog.
2. In [AdSense ad serving settings](https://support.google.com/adsense/answer/3234887), disable **Programmatic limited ads** so the declined path uses no invalid-traffic storage. Disable Auto ads for these hosts so Ads are requested through the gated in-page slots. Configure any regional messages or signals needed for the site in the same consent manager and avoid running conflicting TCF banners. [AdSense Limited Ads](https://support.google.com/adsense/answer/14210870)
3. Run an image built with `NEXT_PUBLIC_ENVIRONMENT=production` on the authorized staging hostname. Supply the Cookiebot domain group UUID as `ADSENSE_COOKIEBOT_DOMAIN_GROUP_ID` at runtime. An unset or invalid UUID leaves ad slots inactive. Use the [PostHog rollout instructions](docs/posthog-events.md#tracking-setup) for analytics.
4. In fresh browser profiles, verify that only the Cookiebot prompt appears. Test pending, accept, decline, and accept-then-withdraw in both locales. Test opposite Statistics and advertising choices, and repeat after reload and navigation. Check that browser analytics and AdSense are idle before Cookiebot resolves consent. Declining Statistics uses cookieless PostHog, and declining advertising allows eligible Limited Ads on the restricted TC signal. Check Canada and other supported regions, including the EEA, UK, Switzerland, and US. Inspect network requests and storage, and confirm saved review codes remain available. Slot fill varies with inventory.

The app disables the [floating Cookiebot button](https://support.cookiebot.com/hc/en-us/articles/4406571299346) with `data-widget-enabled="false"`. Verify that **Cookie settings** in the footer reopens the same banner after both acceptance and rejection. No Cookiebot dashboard change is required.

When the advertising choice changes after ads have loaded, the app reloads with the saved preference. Verify that withdrawing Marketing clears first-party ad cookies and prevents further requests that require consent.

#### Limited Ads without a TC string

Cookiebot can omit the TC string when it and its TCF API both report `gdprApplies: false`, including in Canada and the US. An explicit **Marketing** opt-in enables the existing AdSense slots. An explicit decline can use [Google Publisher Tag in Limited Ads mode](https://developers.google.com/publisher-tag/samples/display-limited-ad) if a Google Ad Manager unit is configured. **Statistics** controls PostHog independently.

1. In Ad Manager, open **Admin → Global settings → Network settings**. Review the network-wide impact and turn off **Programmatic limited ads** before enabling this path. Google uses fraud-detection storage for programmatic demand. Arrange [eligible non-programmatic inventory](https://support.google.com/admanager/answer/9882911) such as a direct sponsorship with creatives that use no tracking or browser storage. An AdSense account alone cannot supply this inventory.
2. Create a multi-size Ad Manager display unit for 728×90, 468×60, 320×100 and 300×50. Target it with the eligible line items. Verify that the banner describes Google Ad Manager as well as AdSense.
3. Set `GAM_LIMITED_AD_UNIT_PATH` at runtime to the full public path from the generated tag, for example `/1234567/rtl_limited`. Recreate the app container. An empty value or an AdSense slot ID leaves these declined slots inactive.
4. In a fresh browser, decline Marketing. Check for `pagead2.googlesyndication.com/tag/js/gpt.js`, a limited request (`ltd=1`) and no `adsbygoogle.js`, ad cookies or ad storage. Repeat after a reload and after changing the selection in the footer. With Marketing accepted, verify the reverse tag selection. A blocked tag or missing eligible creative can leave a slot empty.

To disable this path, unset `GAM_LIMITED_AD_UNIT_PATH` and recreate the container. The TC-string and opt-in paths work independently of this setting.

## Contributing

Contributions are welcome!

Read [CONTRIBUTING.md](CONTRIBUTING.md) before starting work.

The standard development workflow is:

1. Find or create an issue describing the proposed change.
2. Create a feature branch from `develop`.
3. Implement the change and add or update tests.
4. Run the relevant test, lint, and type-check commands.
5. Open a pull request targeting `develop`.
6. Address review feedback and resolve any failing checks.

**Branching conventions:**

- `develop` is the primary development branch.
- Pull requests for ordinary development should target `develop`.
- Follow the repository's release process for production changes.

Keep changes consistent with the router used by the affected route, the shared localization conventions, TypeScript practices, and application patterns.

## License

Rate The Landlord is licensed under the **GNU General Public License v3.0**.

See [LICENSE.md](LICENSE.md) for the complete license text.
