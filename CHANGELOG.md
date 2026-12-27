# Updates

## 2026-12-27 - Customisable day-by-day itinerary

- The planner now opens a ready itinerary for the chosen journey. Travellers can remove or add sights each day, change the stay, ride and meals, add extras or join another journey. Every option shows its exact effect on the total.
- Split each package's activity allowance into individually priced sights. The included sights add up to the previous allowances, so package prices are unchanged. Costs for optional sights are new planning estimates and need checking against real suppliers.
- Limit days with added sights to 13 hours, and flag sights that are usually closed on the chosen date.
- One room now sleeps three by default, with a charged extra bed for the third guest.
- Traveller and room boxes are steppers that no longer accept leading zeros, letters or an empty value.
- Show a typical normal-season price before a date is chosen; saving and downloading need a date.
- Saved estimates and the downloaded summary include itinerary changes.

## 2026-12-27 - Real photographs of Puri

- Replaced the AI-generated scenes with Creative Commons photographs: Jagannath Temple (homepage), Rath Yatra, Puri fishing boats, Lingaraj Temple and a painted Raghurajpur house.
- Added photographer and license credits to the gallery, linked from the footer. Removed the AI illustration labels.

## 2026-12-27 - Readability and mobile usability

- Raised small print to at least 12px and descriptions to 14px. The logo tagline is 10px.
- Added a live price bar to the mobile planner, linking to the itemised breakdown.
- Enlarged tap areas for back links, the footer terms link and homepage search fields.
- Stay and cab cards are swipeable rows on phones, shortening the homepage.
- Strengthened the photo overlay behind tour page headings.
- Added desktop/mobile browser checks for the price bar, text size, tap areas and page overflow.

## 2026-12-27 - Booking flow fixes

- Rooms now follow the group size in both directions. Previously, lowering the traveller count kept the extra rooms and inflated the estimate.
- Links and the planner form suggest the same rooms: two adults per room, with children using third-guest beds first. A room count chosen by the traveller is kept while the group still fits.
- Homepage search dates and travellers now carry through package pages and stay/cab links to the planner.
- The Saved page shows the saved trip estimate, with links to reopen it in the planner (`/plan?restore=1`) or remove it.
- Legacy `/#booking` links redirect before hydration, so they also work while the homepage is still loading.
- Added unit and desktop/mobile browser coverage for each fix.

## 2026-10-31 - Cost-based trip pricing and protected contribution

- Replaced flat per-person packages and upgrade supplements with actual room, extra-bed, vehicle, daily route, meal, activity and coordination charges.
- Added operator-editable ground-cost assumptions with 25% target / 20% minimum contribution margins, 5% contingency and 2% payment allowance. These are modeled margins, not guaranteed profit or verified supplier quotations.
- Generate public selling/minimum bands and normal-season two-adult reference prices without importing procurement costs or margin settings into the browser.
- Charge every requested overnight room; count children as full seat/room occupants; scale boats, guides and experiences by group capacity; replace included meals when selecting a full meal plan.
- Apply seasonal changes only to accommodation/transport. Cap combined group and coupon savings against the same minimum-price floor, with visible limited/zero-savings explanations.
- Updated cab/stay comparisons, package reference labels, estimate breakdown/download, FAQs and terms. Explicitly exclude GST and require confirmation of festival costs, supplier minimum mileage and usage beyond planned allowances.
- Version saved estimates; reject the old flat-price model with an explicit rebuild message. Removed unsupported legacy vehicle downgrade credits.
- Added `make prices` and `make pricing-report`; synchronize rates on development/build startup and validate data before production builds. Documented cost maintenance, formulas, current reference tariffs and limitations in README.
- Expanded automated coverage with independently checked totals, malformed cost inputs, quantity/capacity boundaries, regeneration, versioned drafts and 6,048 margin scenarios. Added browser checks for real room charges, meal replacement and exhausted coupon savings.
- Verified data generation/validation, pricing report, ESLint, TypeScript, all 20 unit tests and the production build. All 30 desktop/mobile browser checks pass (including the targeted rerun after correcting a test's cab display-name expectation).
- Confirmed operator cost/margin fields are absent from production browser chunks. Visually checked the itemised planner on desktop/mobile and verified no horizontal overflow at 320, 390, 768, 1024 and 1440 pixels. Restarted the development preview and confirmed HTTP 200.

## 2026-10-31 - Cab photo showcase

- Added a dedicated `/#cabs` homepage section featuring Sedan, SUV, Innova and Minibus photos.
- Show seating, configured features, indicative daily rates and links that preselect each cab in the planner.
- Reused the same photos in the existing cab comparison tab without changing pricing or capacity.
- Added four locally hosted, resized WebP photographs with verified Creative Commons licensing, source/author attribution and on-page image-license links.
- Made cab display names, photos, alternative text and credits editable in the travel catalog; validate cab/photo references and attribution with the existing data check.
- Added desktop/mobile browser coverage for image loading, all four planner handoffs, attribution links and horizontal overflow.
- Existing Makefile validation and browser-test targets cover this change; no new target required.
- Verified catalog validation, targeted lint, TypeScript, all 13 unit tests, the production build and four targeted desktop/mobile browser checks. Confirmed the responsive photo grid and image dimensions visually, and restarted the local development preview to refresh cached styles.

## 2026-10-31 - Odisha travel platform redesign

### Experience

- Replaced the old homepage with an Odisha-inspired editorial layout, responsive navigation and shared footer.
- Added destination/category/budget discovery filters, real destination imagery, culture features and expandable travel FAQs.
- Added stay-category comparisons and cab ranges with budget/capacity filters and planner handoff.
- Added device-local saved journeys, an itemised trip planner, estimate restoration and downloadable summaries.
- Rebuilt package pages around one source of prices and editable day-by-day itineraries; preserved all existing package URLs.
- Replaced placeholder gallery tiles with existing local photos and a native keyboard-accessible image dialog.
- Added restrained entrance and hover animations, reduced-motion support, visible focus, skip navigation and responsive layouts.

### Data and correctness

- Separated editorial content into `src/data/travel-catalog.json`; kept prices in `src/data/pricing-config.json`.
- Removed the duplicate TypeScript package data source that disagreed with the pricing configuration.
- Added typed cab capacities, reference rental rates and package upgrade rates.
- Preserved seasonal/group/children pricing and existing package upgrade semantics.
- Added explicit invalid-selection/date/occupancy checks and coupon expiry/minimum validation.
- Derive season from the travel date; prevent duplicate packages, duplicate extras and simultaneous legacy/cab transport adjustments.
- Removed nonfunctional booking/payment promises and unsupported review/availability claims from the redesigned experience.

### Maintenance and validation

- Added catalog validation, unit tests and repeatable desktop/mobile Playwright checks.
- Updated Makefile with data validation, lint, typecheck, unit/browser testing and full verification targets.
- Replaced automatic system-software installation with explicit prerequisite guidance; use locked dependency installation.
- Preserve package lockfile during cleanup.
- Updated Next.js and React within their existing minor release lines to address advisories reported by dependency validation.
- Set explicit Next.js build roots so unrelated parent lockfiles do not affect build tracing.
- Documented publishing workflow, rate semantics, local storage, route parameters and launch prerequisites in README.

### Scope

This release is a discovery and estimate platform. Live availability, payment processing, booking confirmation, business contact verification, asset-license verification and CMS integration remain future production-launch work, not implemented services.

### Verification

- Catalog validation, ESLint, TypeScript and the production build pass.
- 13 unit tests cover exact pricing, content consistency, dates and saved-state validation.
- 24 production browser checks cover desktop and mobile flows, including blocked browser storage and corrupt saved estimates.
- Manually inspected desktop/mobile screenshots and the integrated-browser preview. Home and planner have no horizontal page overflow at 320, 768, 1024 and 1440 pixels; keyboard navigation reaches the skip link first.
- `npm audit --omit=dev`: no reported production dependency vulnerabilities after compatible patch updates and the tested PostCSS override.
- 14 moderate development-tool advisories remain in the ESLint/minimatch dependency chain; no unsafe forced major upgrades or downgrades were applied.
