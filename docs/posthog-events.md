# PostHog event tracking

This inventory lists explicit browser and server captures in application source. PostHog may add its standard event properties. “None” means the call supplies no custom properties.

### Cookie consent and navigation

| Event | Custom properties | Location |
|---|---|---|
| `cookies_accepted` | None | [`browserAnalytics.ts`](../src/components/postHog/browserAnalytics.ts) |
| `cookies_declined` | None | [`browserAnalytics.ts`](../src/components/postHog/browserAnalytics.ts) |
| `language_changed` | `locale` | [`AppRouterChangeLanguage.tsx`](../src/components/ui/AppRouterChangeLanguage.tsx#L24) |

### Review submission and spam detection

| Event | Custom properties | Location |
|---|---|---|
| `create_review_started` | None | [`ReviewForm.tsx`](../src/components/createReview/ReviewForm.tsx#L85) |
| `create_review_validation_failed` | `field` (`landlord`, `city`, or `postal`) | [`ReviewForm.tsx`](../src/components/createReview/ReviewForm.tsx) |
| `create_review_submission_attempted` | None | [`ReviewForm.tsx`](../src/components/createReview/ReviewForm.tsx) |
| `create_review_submission_failed` | `stage` (`recaptcha` or `submission`), HTTP `status_code` when available | [`ReviewForm.tsx`](../src/components/createReview/ReviewForm.tsx) |
| `create_review_submission_succeeded` | None | [`ReviewForm.tsx`](../src/components/createReview/ReviewForm.tsx) |
| `spam_review_detected` | `method` | [`ReviewForm.tsx`](../src/components/createReview/ReviewForm.tsx#L67) |
| `spam_modal_viewed` | `method` | [`SpamReviewModal.tsx`](../src/components/modal/SpamReviewModal.tsx) |
| `review_spam_blocked` | `similar_review_detected` and `landlord_spam_detected` (booleans) | [`createReview.ts`](../src/lib/review/mutations/createReview.ts), server |
| `review_saved` | `ai_flagged` (boolean) | [`createReview.ts`](../src/lib/review/mutations/createReview.ts), server |

### Review browsing, filters, and map

| Event | Custom properties | Location |
|---|---|---|
| `landlord_search_completed` | `result_count`, including `0` for an empty response | [`Search.tsx`](../src/components/home/Search.tsx) |
| `landlord_search_result_selected` | None | [`Search.tsx`](../src/components/home/Search.tsx) |
| `landlord_search_create_review_clicked` | None | [`Search.tsx`](../src/components/home/Search.tsx) |
| `reviews_location_selected` | `country`, `source` (`initial` or `change`) | [`Hero.tsx`](../src/components/reviews/components/Hero.tsx) |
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
| `user_code.incorrect_code_entry` | None | [`UserEditReviewModal.tsx`](../src/components/modal/UserEditReviewModal.tsx#L95), [`UserRemoveReviewModal.tsx`](../src/components/modal/UserRemoveReviewModal.tsx#L75) |
| `user_code.review_edited` | None | [`UserEditReviewModal.tsx`](../src/components/modal/UserEditReviewModal.tsx#L90) |
| `user_code.review_deleted` | None | [`UserRemoveReviewModal.tsx`](../src/components/modal/UserRemoveReviewModal.tsx#L69) |
| `user_clicked_share` | `share` (`email`, `facebook`, `pinterest`, `reddit`, `tumblr`, `twitter`, or `bluesky`) | [`SuccessModal.tsx`](../src/components/modal/SuccessModal.tsx#L43), also emitted for the other six share buttons in the same file |
| `review_report_submission_attempted` | `category` (`address`, `fake`, `language`, `sensitive`, or `other`) | [`ReportModal.tsx`](../src/components/modal/ReportModal.tsx) |
| `review_report_submitted` | `category` | [`ReportModal.tsx`](../src/components/modal/ReportModal.tsx) |
| `review_report_submission_failed` | `category`, `stage` (`recaptcha` or `submission`), HTTP `status_code` when available | [`ReportModal.tsx`](../src/components/modal/ReportModal.tsx) |

## Tracking setup

The browser initializes PostHog once with `NEXT_PUBLIC_POSTHOG_KEY` and `NEXT_PUBLIC_POSTHOG_HOST`. It waits for a saved or new analytics choice before capturing browser events. Allowing cookies enables SDK persistence. Declining keeps pageviews and coarse interaction metrics in cookieless mode. The SDK clears its tracking storage when a visitor withdraws consent. The analytics choice is kept separately from saved review codes.

Enable **Cookieless tracking** under **PostHog → Project settings → Web analytics** before deploying. Confirm events after a decline in a clean browser profile. [PostHog setup](https://posthog.com/tutorials/cookieless-tracking)

Pageview and event URLs identify the localized page category. Dynamic landlords, cities and postal codes, queries and hashes are omitted. Browser capture permits a short list of coarse properties and disables session replay, autocapture and person profiles. [Browser setup](../src/components/postHog/browserAnalytics.ts)

The filter sets `$host` from the current site and uses the same coarse path for `$pathname` and `$current_url`. Only cookieless events include `$raw_user_agent`. PostHog needs the host and user agent to process these events. For referral attribution, an empty browser referrer maps to `$direct`. Recognized public sources map to a domain and root URL. Other referrers are omitted. The SDK does not persist the referrer.

After deployment, decline analytics in a clean browser, navigate to another page and reload. Verify that `cookies_declined` and `$pageview` appear in Trends, then check [ingestion warnings](https://eu.posthog.com/project/27084/health/ingestion) for new `cookieless_missing_user_agent` or `cookieless_missing_host` occurrences. Live events alone cannot confirm successful ingestion.

Production submits `review_saved` and `review_spam_blocked` through the Node SDK after the response, using the same project configuration. The SDK generates a distinct ID for each event and skips person profiles. Use event counts for server outcomes and the browser events for the user funnel. Search results and report outcomes carry counts or predefined categories. [Server setup](../src/lib/analytics/captureServerEvent.ts)
