# Application architecture

Rate The Landlord is a single full-stack Next.js application using the App Router. Pages and API route entry points live under `app/`. Application and domain code lives under `src/`.

## Top-level boundaries

- `app/`: Next.js App Router layouts and page entry points. Localized pages live under `app/[locale]/` and share its locale-aware layout and providers.
- `proxy.ts` combines the Auth0 SDK request handler with next-intl locale routing. Auth0 handles `/auth/*` and the localized pages and API routes read the session server-side.
- `instrumentation.ts` validates runtime configuration at startup and logs errors captured by Next.js as JSON. It also schedules the review purge and expired API rate-limit cleanup on the production-mode Node.js server.
- `src/`: Application source code. Runtime application modules belong here rather than in new root-level source directories.
- `migrations/`: Ordered database schema/data migrations. Keep these at the root so database tooling and operational workflows can find them consistently.
- `messages/` contains the locale dictionaries that the localized layout reads from disk. Standalone deployments need these files under the server's working directory.
- `public/`: Static assets served directly by Next.js.
- `docs/`: Project and architecture documentation.

## Source directories

### `src/components/`

React UI grouped by feature and shared purpose. Existing feature folders such as `reviews/`, `landlord/`, `create-review/`, `city/`, and `admin/` should own UI that is specific to those areas.

Shared UI belongs in the existing shared-purpose folders, such as `ui/`, `layout/`, `modal/`, and `svg/`. Do not move a component into a shared folder solely because reuse might be possible later.

Keep component tests beside the component they exercise.

### `src/lib/`

Application and domain logic lives in folders such as `review/`, `tenantResource/`, `landlordTools/`, and `suspiciousLandlords/`. Review mutations and moderation live in `review/mutations/` and `review/moderation/`. Public review queries share the visibility predicate and, where they return complete reviews, the column list in `review/publicReviewSql.ts`.

Database access and other server-only code must only be imported from server-side entry points. Do not import database modules, secrets, or Node-only dependencies into browser components.

### `src/redux/`

The Redux Toolkit store, typed hooks, and slices. Keep this directory for store composition and cross-feature state infrastructure. When a slice becomes tightly coupled to one feature, consider colocating it with that feature in a separate, reviewed change rather than moving state as part of an unrelated UI change.

### `src/util/`

Small, broadly reusable helpers, hooks, and static location datasets. Utilities should remain genuinely generic; feature-specific business rules belong with the owning domain in `src/lib/` or its feature.

### `src/types/`

Types that are genuinely shared across unrelated parts of the application. Prefer keeping feature-specific types beside their feature or domain implementation.

### `src/styles/`

Global styles and shared styling entry points. Component-specific styling should remain close to the component where practical.

### `src/i18n/`

The next-intl routing configuration and localized navigation wrappers. The router uses unprefixed English URLs and a `/fr-CA` prefix for French.

## Import conventions

- Use the `@/` alias for application source imports (for example, `@/components/reviews/ReviewComponent` or `@/lib/db`).
- Use relative imports for nearby files within the same cohesive folder.
- Avoid reaching across unrelated feature folders with long relative paths.
- Do not add new application source directories at the repository root.
- Keep framework and tooling configuration files at the root where their tools expect them.

## Router conventions

All current pages and API routes use the App Router. Localized public pages belong under `app/[locale]/`, and API endpoints belong under `app/api/`. Keep route modules focused on composing UI or handling HTTP concerns. Put reusable logic under `src/`. Routes that need a database read can call the corresponding server-side service directly.

## Scope of the source layout

Application source remains under `src/`, while framework route entry points remain under `app/`. Preserve public URLs and locale behavior when adding or changing routes.

## Naming conventions

Use consistent casing for application source files and directories:

| Item | Convention | Example |
|---|---|---|
| React components | PascalCase | `ReviewComponent.tsx` |
| Component tests | Match the component filename | `ReviewComponent.test.tsx` |
| Hooks | camelCase | `useInfiniteScroll.ts` |
| Utilities, services, and helpers | camelCase | `fetchReviews.ts` |
| Type-only modules | PascalCase | `ReviewTypes.ts` |
| Source directories | camelCase | `createReview/`, `postHog/` |

Use descriptive names; avoid abbreviations unless they are established project or technology names (for example, `SEO`, `Map`, or `PH`).

### Names that must remain stable

Do not blindly rename files or directories whose names are part of an external contract:

- App Router files and folders define public page and API URLs. Preserve their current paths and locale behavior when changing routes.
- Files under `public/` are served by URL. Preserve paths referenced by HTML, CSS, metadata, sitemap/robots conventions, external integrations, or existing links.
- Localization message filenames are namespaces consumed by the i18n setup. Rename them only alongside every namespace reference and test.
- Database migration filenames and their numeric ordering are part of migration discovery and execution.
- Framework and tool configuration filenames must retain the names expected by their tools.

When renaming an application source module, update every static and dynamic import, test mock, alias, and documentation reference in the same change. Treat case-only renames carefully because they can be missed on case-insensitive development filesystems.
