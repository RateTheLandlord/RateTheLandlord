# PostHog event tracking

This inventory lists explicit `posthog.capture(...)` calls in application source. PostHog may add its standard event properties. “None” means the call supplies no custom properties.

### Cookie consent and navigation

| Event | Custom properties | Location |
|---|---|---|
| `cookies_accepted` | None | [`CookieBanner.tsx`](../src/components/postHog/CookieBanner.tsx#L39) |
| `cookies_declined` | None | [`CookieBanner.tsx`](../src/components/postHog/CookieBanner.tsx#L45) |
| `language_changed` | `locale` | [`AppRouterChangeLanguage.tsx`](../src/components/ui/AppRouterChangeLanguage.tsx#L24) |

### Review submission and spam detection

| Event | Custom properties | Location |
|---|---|---|
| `create_review_started` | None | [`ReviewForm.tsx`](../src/components/createReview/ReviewForm.tsx#L85) |
| `create_review_submission_attempted` | `landlord`, `country`, `state`, `city` | [`ReviewForm.tsx`](../src/components/createReview/ReviewForm.tsx#L152) |
| `create_review_submission_failed` | Both branches set `stage` (`recaptcha` or `submission`), `landlord`, `country`, `state`, and `city`. The `submission` branch also sets `error`. | [`ReviewForm.tsx`](../src/components/createReview/ReviewForm.tsx#L169), [`ReviewForm.tsx`](../src/components/createReview/ReviewForm.tsx#L239) |
| `create_review_submission_succeeded` | `landlord`, `country`, `state`, `city` | [`ReviewForm.tsx`](../src/components/createReview/ReviewForm.tsx#L220) |
| `spam_review_detected` | `method`, `landlord`, `state`, `country`, `city` | [`ReviewForm.tsx`](../src/components/createReview/ReviewForm.tsx#L67) |
| `spam_modal_viewed` | `landlord` | [`SpamReviewModal.tsx`](../src/components/modal/SpamReviewModal.tsx#L19) |
| `review_spam_detectect_BE` | None | [`createReview.ts`](../src/lib/review/mutations/createReview.ts#L30). Event name is spelled this way in the source. |
| `review_created_BE` | `ai_flagged` (boolean) | [`createReview.ts`](../src/lib/review/mutations/createReview.ts#L101) |

### Review browsing, filters, and map

| Event | Custom properties | Location |
|---|---|---|
| `reviews_filter_applied` | `source` (`desktop` or `mobile`), `filter_types` (array containing changed `city` and/or `zip`), `active_filter_count` (number) | [`Review.tsx`](../src/components/reviews/Review.tsx#L188) |
| `reviews_filter_cleared` | `source` (`desktop` or `mobile`), `filter_types` (array containing cleared `city`, `zip`, `search`, and/or `sort`) | [`Review.tsx`](../src/components/reviews/Review.tsx#L225) |
| `reviews_search_performed` | `source` (`desktop` or `mobile`), `search_type` (`reviews`) | [`Review.tsx`](../src/components/reviews/Review.tsx#L197) |
| `reviews_sort_changed` | `source` (`desktop` or `mobile`), `sort_option` | [`Review.tsx`](../src/components/reviews/Review.tsx#L204) |
| `reviews_map_viewed` | `source` (`reviews`), `tab` (`map`) | [`Review.tsx`](../src/components/reviews/Review.tsx#L151) |
| `reviews_map_loaded` | `marker_count` (number) | [`Map.tsx`](../src/components/map/Map.tsx#L131) |
| `reviews_map_marker_clicked` | `source` (`reviews_map`) | [`CustomMarker.tsx`](../src/components/map/CustomMarker.tsx#L18) |

### Analytics

| Event | Custom properties | Location |
|---|---|---|
| `reviews_analytics_viewed` | `source` (`reviews`), `tab` (`analytics`) | [`Review.tsx`](../src/components/reviews/Review.tsx#L158) |
| `reviews_analytics_metric_selected` | `metric` (`rating` or `median`) | [`Analytics.tsx`](../src/components/analytics/Analytics.tsx#L86) |
| `reviews_analytics_load_error` | `main_request_failed` (boolean), `chart_request_failed` (boolean) | [`Analytics.tsx`](../src/components/analytics/Analytics.tsx#L94) |
| `reviews_analytics_loaded` | `has_rating_data` (boolean), `has_rent_data` (boolean) | [`Analytics.tsx`](../src/components/analytics/Analytics.tsx#L102) |
| `analytics_side_bar_toggled` | `open` (boolean) | [`Sidebar.tsx`](../src/components/analytics/components/Sidebar.tsx#L17) |

### Review management and sharing

| Event | Custom properties | Location |
|---|---|---|
| `user_code.incorrect_code_entry` | `landlord`, `message` | [`UserEditReviewModal.tsx`](../src/components/modal/UserEditReviewModal.tsx#L95), [`UserRemoveReviewModal.tsx`](../src/components/modal/UserRemoveReviewModal.tsx#L75) |
| `user_code.review_edited` | `landlord` | [`UserEditReviewModal.tsx`](../src/components/modal/UserEditReviewModal.tsx#L90) |
| `user_code.review_deleted` | `landlord` | [`UserRemoveReviewModal.tsx`](../src/components/modal/UserRemoveReviewModal.tsx#L69) |
| `user_clicked_share` | `share` (`email`, `facebook`, `pinterest`, `reddit`, `tumblr`, `twitter`, or `bluesky`) | [`SuccessModal.tsx`](../src/components/modal/SuccessModal.tsx#L43), also emitted for the other six share buttons in the same file |

## Tracking setup

The browser initializes PostHog with `NEXT_PUBLIC_POSTHOG_KEY` and `NEXT_PUBLIC_POSTHOG_HOST`. Cookie consent switches persistence between `localStorage+cookie` and `memory`. The two `_BE` entries record server-side call sites that use the browser SDK. This repository initializes that SDK only in the browser, so those entries do not establish server-side event delivery. [Browser setup](../src/components/postHog/PHProvider.tsx#L8) · [Cookie consent](../src/components/postHog/CookieBanner.tsx#L32) · [Server call sites](../src/lib/review/mutations/createReview.ts#L30)
