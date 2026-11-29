# PostHog event tracking

This inventory lists explicit browser and server captures in application source. PostHog may add its standard event properties. “None” means the call supplies no custom properties.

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
| `create_review_validation_failed` | `field` (`landlord`, `city`, or `postal`) | [`ReviewForm.tsx`](../src/components/createReview/ReviewForm.tsx) |
| `create_review_submission_attempted` | `landlord`, `country`, `state`, `city` | [`ReviewForm.tsx`](../src/components/createReview/ReviewForm.tsx) |
| `create_review_submission_failed` | `stage` (`recaptcha` or `submission`), HTTP `status_code` when available, `landlord`, `country`, `state`, `city` | [`ReviewForm.tsx`](../src/components/createReview/ReviewForm.tsx) |
| `create_review_submission_succeeded` | `landlord`, `country`, `state`, `city` | [`ReviewForm.tsx`](../src/components/createReview/ReviewForm.tsx) |
| `spam_review_detected` | `method`, `landlord`, `state`, `country`, `city` | [`ReviewForm.tsx`](../src/components/createReview/ReviewForm.tsx#L67) |
| `spam_modal_viewed` | `landlord`, `method` | [`SpamReviewModal.tsx`](../src/components/modal/SpamReviewModal.tsx) |
| `review_spam_blocked` | `similar_review_detected` and `landlord_spam_detected` (booleans) | [`createReview.ts`](../src/lib/review/mutations/createReview.ts), server |
| `review_saved` | `ai_flagged` (boolean) | [`createReview.ts`](../src/lib/review/mutations/createReview.ts), server |

### Review browsing, filters, and map

| Event | Custom properties | Location |
|---|---|---|
| `landlord_search_completed` | `result_count`, including `0` for an empty response | [`Search.tsx`](../src/components/home/Search.tsx) |
| `landlord_search_result_selected` | None | [`Search.tsx`](../src/components/home/Search.tsx) |
| `landlord_search_create_review_clicked` | None | [`Search.tsx`](../src/components/home/Search.tsx) |
| `reviews_location_selected` | `country`, `state`, `source` (`initial` or `change`) | [`Hero.tsx`](../src/components/reviews/components/Hero.tsx) |
| `reviews_filter_applied` | `source` (`desktop` or `mobile`), `filter_types` (array containing changed `city` and/or `zip`), `active_filter_count` (number) | [`Review.tsx`](../src/components/reviews/Review.tsx) |
| `reviews_filter_cleared` | `source` (`desktop` or `mobile`), `filter_types` (array containing cleared `city`, `zip`, `search`, and/or `sort`) | [`Review.tsx`](../src/components/reviews/Review.tsx) |
| `reviews_search_performed` | `source` (`desktop` or `mobile`), `search_type` (`reviews`) | [`Review.tsx`](../src/components/reviews/Review.tsx) |
| `reviews_search_completed` | `result_count` for the initial page request, including `0` for an empty result | [`Review.tsx`](../src/components/reviews/Review.tsx) |
| `reviews_search_results_failed` | None | [`Review.tsx`](../src/components/reviews/Review.tsx) |
| `reviews_sort_changed` | `source` (`desktop` or `mobile`), `sort_option` | [`Review.tsx`](../src/components/reviews/Review.tsx) |
| `reviews_map_viewed` | `source` (`reviews`), `tab` (`map`) | [`Review.tsx`](../src/components/reviews/Review.tsx) |
| `reviews_map_loaded` | `marker_count` (number) | [`Map.tsx`](../src/components/map/Map.tsx) |
| `reviews_map_load_error` | `stage` (`zip_options` or `marker_locations`) | [`Map.tsx`](../src/components/map/Map.tsx) |
| `reviews_map_marker_clicked` | `source` (`reviews_map`) | [`CustomMarker.tsx`](../src/components/map/CustomMarker.tsx#L18) |

### Analytics

| Event | Custom properties | Location |
|---|---|---|
| `reviews_analytics_viewed` | `source` (`reviews` or `city`), `tab` (`analytics`) | [`Analytics.tsx`](../src/components/analytics/Analytics.tsx) |
| `reviews_analytics_metric_selected` | `source`, `metric` (`rating` or `median`) | [`Analytics.tsx`](../src/components/analytics/Analytics.tsx) |
| `reviews_analytics_load_error` | `source`, `main_request_failed`, `chart_request_failed`, HTTP `main_status_code` and/or `chart_status_code` when available | [`Analytics.tsx`](../src/components/analytics/Analytics.tsx) |
| `reviews_analytics_loaded` | `source`, `has_rating_data` and `has_rent_data` (booleans) | [`Analytics.tsx`](../src/components/analytics/Analytics.tsx) |
| `analytics_side_bar_toggled` | `open` (boolean) | [`Sidebar.tsx`](../src/components/analytics/components/Sidebar.tsx#L17) |

### Review management and sharing

| Event | Custom properties | Location |
|---|---|---|
| `user_code.incorrect_code_entry` | `landlord`, `message` | [`UserEditReviewModal.tsx`](../src/components/modal/UserEditReviewModal.tsx#L95), [`UserRemoveReviewModal.tsx`](../src/components/modal/UserRemoveReviewModal.tsx#L75) |
| `user_code.review_edited` | `landlord` | [`UserEditReviewModal.tsx`](../src/components/modal/UserEditReviewModal.tsx#L90) |
| `user_code.review_deleted` | `landlord` | [`UserRemoveReviewModal.tsx`](../src/components/modal/UserRemoveReviewModal.tsx#L69) |
| `user_clicked_share` | `share` (`email`, `facebook`, `pinterest`, `reddit`, `tumblr`, `twitter`, or `bluesky`) | [`SuccessModal.tsx`](../src/components/modal/SuccessModal.tsx#L43), also emitted for the other six share buttons in the same file |
| `review_report_submission_attempted` | `category` (`address`, `fake`, `language`, `sensitive`, or `other`) | [`ReportModal.tsx`](../src/components/modal/ReportModal.tsx) |
| `review_report_submitted` | `category` | [`ReportModal.tsx`](../src/components/modal/ReportModal.tsx) |
| `review_report_submission_failed` | `category`, `stage` (`recaptcha` or `submission`), HTTP `status_code` when available | [`ReportModal.tsx`](../src/components/modal/ReportModal.tsx) |

## Tracking setup

The browser initializes PostHog with `NEXT_PUBLIC_POSTHOG_KEY` and `NEXT_PUBLIC_POSTHOG_HOST`. `$pageview` captures initial loads and client-side route changes. Cookie consent switches persistence between `localStorage+cookie` and `memory`. [Browser setup](../src/components/postHog/PHProvider.tsx#L8) · [Cookie consent](../src/components/postHog/CookieBanner.tsx#L32)

Production submits `review_saved` and `review_spam_blocked` through the Node SDK after the response, using the same project configuration. The SDK generates a distinct ID for each event and skips person profiles. Use event counts for server outcomes and the browser events for the user funnel. Search results and report outcomes carry counts or predefined categories. [Server setup](../src/lib/analytics/captureServerEvent.ts)
