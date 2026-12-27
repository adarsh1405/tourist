# Puri Tours | Odisha, at heart

A responsive Odisha travel discovery and estimation platform built with Next.js 15, React 19, TypeScript and Tailwind CSS 4.

## What this release does

- Editorial, Odisha-inspired visual design: stone and coastal photography, terracotta, forest green, warm ivory, sun and arch motifs.
- Responsive navigation, reduced-motion support, keyboard focus states and a real-photo journal with credits.
- Filter journeys by destination, category and per-adult reference budget.
- Compare four stay categories and four cab categories; filter by reference price and passenger capacity.
- Browse a dedicated cab photo section for Sedan, SUV, Innova and Minibus, with seating, features, indicative daily rates and links to the selected planner category.
- Save favourite journeys locally on the current browser.
- Start from a ready day-by-day itinerary, then remove or add sights and change the stay, ride and meals. Each option shows its exact effect on the trip total.
- Build cost-based itemised estimates with actual rooms, extra beds, vehicles, route mileage/hours, meals, experiences, coordination, seasonal adjustments and protected discounts.
- Save/restore an estimate on the current device and download an itemised text summary.
- Dedicated package pages use the same pricing source as discovery and estimates.

**This is not a live booking system.** There is no supplier inventory, customer account, enquiry submission, payment gateway or reservation backend. Hotel and cab entries are indicative categories, not contracted inventory. No fabricated reviews, ratings or customer counts are displayed.

## Start locally

Use Node.js 22+ and npm.

```sh
make install
make dev
# http://localhost:3000
```

`make setup` combines dependency installation with development startup. Dependencies are locked with `npm ci`; commands do not install system software or silently alter the lockfile.

```sh
make verify       # data validation, ESLint, TypeScript, unit tests, production build
make browsers     # one-time Chromium installation for browser tests
make test-e2e     # production smoke tests on desktop and mobile
make start        # serve the production build on port 3000
make help
```

Browser tests start their own production server on **127.0.0.1:3100** and stop it afterwards. Build first. Do not run builds and a development server against the same `.next` directory simultaneously. `make clean` removes only generated build and test output, preserving dependencies and the lockfile.

## Updating content frequently

No component edits are needed for routine content or rate updates:

| File | Edit here |
|---|---|
| [travel-catalog.json](src/data/travel-catalog.json) | Hero image/caption, destinations, package display names, categories, destination associations, images, daily itinerary, stay descriptions, cab photos/display names/attribution, cultural features, FAQs and content update date |
| [ground-costs.json](config/ground-costs.json) | Operator-side estimated supplier costs, coordination allocation, route usage, meal-day/activity allowances, margin targets, contingency and payment allowance |
| [pricing-config.json](src/data/pricing-config.json) | Public descriptions/inclusions, package duration, cab allowances/capacities/features, extra units/capacities, seasonal adjustments, group offers and coupons. Numeric rate bands, display-rate aliases and package reference prices are generated; do not hand-edit them |

### Safe publishing workflow

1. Edit the appropriate JSON; update the cost `reviewedAt` or catalog `updatedAt` date as appropriate. Record negotiated, tax-aware procurement costs rather than customer selling prices.
2. Keep package IDs identical between `packages` and `destinations.puri.availablePackages`. Every package needs one itinerary entry and one `days` title per day. Sights are listed per day in `dailyActivities` (included) and `dailyOptions` (extras) in the cost file; their IDs must match `activities` in the catalog, which holds names, descriptions and usual closing days.
3. Keep stay IDs identical between `stays` and `accommodationOptions`.
4. Put licensed images in [public/images/](public/images/) and use paths beginning `/images/`. Supply descriptive destination copy; destination images also use it as alternative text. Credit Creative Commons photos (stored in `public/images/places/`) in `photoCredits`; they are listed on the gallery page.
5. Run `make prices`, then `make pricing-report`. Inspect both the proposed tariffs and margin report. Run `make verify && make test-e2e` before publishing.
6. Deploy the new production build. JSON imports are bundled at build time: **changes require a rebuild/redeployment**, not a runtime restart alone. Development mode hot-reloads changes.

Cab photos live in `public/images/cabs/`. Keep `cabs[].id` aligned with `transportOptions` in the pricing file. The same photo data powers the dedicated `/#cabs` section and cab comparison cards. Images are representative, not proof of owned fleet inventory. Photos from Wikimedia Commons have individual source, author and Creative Commons license links in the catalog and the on-page credits. Resizing/WebP conversion and display cropping are disclosed; maintain attribution and the respective image license when replacing or reusing these assets.

Removing a package also removes it from restored favourites. Removed/invalid estimate options are rejected with an explicit error. Saved estimates are recalculated with current rates, never treated as frozen quotes. Estimates saved under the old flat-package model must be rebuilt; the planner explicitly rejects that older version.

For staff editing without Git, a future authenticated CMS/API can replace these data imports. This release intentionally does not expose a public data-editing endpoint.

### Pricing policy and realistic cost assumptions

The starting ground costs are **planning assumptions, not contracted or verified supplier quotes**. Market links in the cost file provide context only. Replace assumptions with dated supplier quotations, especially for festivals, outstation minimum-mileage contracts and hotel availability. Procurement costs should include non-recoverable supplier taxes. Customer GST is excluded; confirm the correct tax treatment with the operating business before accepting payment.

The defaults target **25% contribution margin** and protect a **20% minimum**, after modeled procurement, coordination, **5% contingency** and **2% payment-cost allowance**. This is not a guaranteed net profit: unallocated overhead, acquisition costs and income tax still matter.

For each supplier/operations cost `C`:

```text
Target selling rate  = round_up(C * 1.05 / (1 - 0.25 - 0.02))
Minimum selling rate = round_up(C * 1.05 / (1 - 0.20 - 0.02))
Contribution margin = (selling - procurement/operations - contingency - payment allowance) / selling
```

This uses margin, not markup: multiplying costs by 1.25 would not produce a 25% margin. Rates round upward in INR 5 increments; rooms, cab days, group activities and extras use INR 50 increments. The final estimate rounds upward to INR 50. Combined group/coupon savings round downward in INR 50 increments and cannot cross the summed minimum-price floor.

`make prices` generates retail/minimum bands and package reference prices from costs. Development startup and production builds sync them automatically; production builds also validate the data. `make validate-data` detects stale generated prices. `make pricing-report` previews costs, selling totals, contribution and floor margins from the current assumptions without publishing changes.

Supplier costs and the margin policy are not imported into browser code. Public selling bands are not a security boundary: before adding payments, implement authoritative server-side repricing and keep confidential supplier data in access-controlled storage. Do not treat a client estimate as an enforceable booking price.

### Quantity and reference-price rules

- Package `basePricePerPerson` is a generated **normal-season, two-adult reference**: one standard double room and one private sedan. It is not multiplied by every party size. A solo guest still pays for their room/vehicle.
- Combining packages adds days sequentially; nights = total days minus one, including connecting nights. Confirm route transfers separately.
- All requested rooms are charged for every overnight, including standard accommodation. One room sleeps three: a double bed plus a charged extra bed for the third guest. The planner suggests the fewest rooms that fit the group. Day-only trips have no room/bed/driver-overnight charge.
- Children count as full occupants for rooms and vehicles. Configured child rates apply only to meals and activities, not a blanket 50% trip discount.
- Required vehicles = ceiling of all travellers / seating capacity. Transport includes base days, excess daily kilometres/hours, driver overnight allowances and per-vehicle estimated tolls/parking.
- Current cab day allowances are 80 km / 8 hours, including fuel and a daytime driver allowance. Unused mileage/hours cannot offset another day's excess. Additional hours and kilometres can both apply.
- Each sight has its own adult, child and group cost, visit hours and any detour. Removing one credits its price (rounded down) and hours; adding one charges its price, hours and kilometres. A day with added sights is limited to 13 hours.
- Included meals charge only package-included meal days. Full-trip vegetarian/mixed plans **replace**, not add to, included meals. Stays are room-only.
- Boats, guides and experiences scale in whole groups by their configured capacities. Coordination covers a per-trip and per-traveller/day allocation.
- Peak (Oct-Feb): rooms +25%, transport +10%. Normal (Mar-Jun, Sep): no adjustment. Off-season (Jul-Aug): rooms -10%; transport unchanged. Meals/activities/coordination/extras do not receive a blanket seasonal multiplier. Season comes from the travel date.
- Group offers request 0%, 3%, 5%, 7% at the configured group boundaries. Coupons validate activity, expiry, minimum after group savings and maximum savings; both offers share one remaining discount allowance. Legacy code names do not guarantee their nominal percentage. The planner explains reduced or zero additional savings.
- Displayed prices exclude GST. Extra use, foreign-national entry fees, supplier minimums and festival surcharges require a fresh supplier quote.

Example generated normal-season cab day rates: Sedan INR 2,600; SUV INR 3,250; Innova INR 4,200; Minibus INR 6,050, before GST and route extras. Standard/deluxe room-only rates start at INR 2,200 / INR 3,200 per double room/night.

The three-day Golden Triangle reference is **INR 20,650 for two adults**, or INR 10,325 per adult. Modeled procurement/operations is INR 14,190, contingency INR 709.50 and payment allowance INR 413, leaving INR 5,337.50 contribution (25.8%) before unallocated overhead/tax. The protected minimum selling total is INR 19,400. These examples change when inputs change.

Legacy transport downgrade credits have been removed because they did not represent actual vehicle costs. Old `/#booking` links still redirect to `/plan`.

## Routes

| Route | Purpose |
|---|---|
| `/` | Discovery, filters, stays, cabs, cultural stories and FAQs |
| `/tour-package/[id]` | Package details, itinerary and shared base price |
| `/plan` | Custom trip estimate, save/restore and download |
| `/saved` | Device-local favourite journeys and the saved trip estimate |
| `/gallery` | Filterable local photography with accessible modal |
| `/payment-details` | Honest planning/payment guidance |
| `/terms-conditions` | Planning limitations and local-storage privacy |

Planner links accept `package`, `stay`, `cab`, `date` (YYYY-MM-DD) and `adults` (1-50). Invalid values show a visible error instead of silently appearing as accepted selections. Homepage search dates and group size carry through package pages, stays and cabs to the planner. `restore=1` reopens the estimate saved on this device.

## Tests and checks

- [Unit tests](tests/travel.test.ts): independent itemised cost fixtures, rooms/beds, seats, daily route overages, meal replacement, group capacities, seasonal adjustments, capped offers, versioned drafts, regeneration and 6,048 scenarios asserting both the 25% target and 20% floor, and every single itinerary change against the 20% floor.
- [Browser tests](tests/e2e/travel.spec.ts): desktop/mobile discovery, no page overflow, real image loading, saved trips, filters, option handoff, exact displayed totals, downloadable summary contents, restored estimates, route prices, error messages, gallery focus/escape, mobile navigation, legacy links and reduced motion.
- [Data validator](scripts/validate-data.ts): ground-cost schema, generated-price consistency, IDs, cross-references, itinerary length, local assets/licensing metadata, rate bands, capacities and coupons. Invalid or missing costs fail before tariff generation.

## Before public launch

- Verify all reference prices, package inclusions and commercial terms with the actual operator. Replace indicative cab/stay categories with contracted offerings if needed.
- Review legal/privacy wording with the operating business; provide verified business identity and contact details.
- Verify usage rights and accuracy of existing repository photos. The redesign reuses local assets and does not establish their licensing.
- Audit and update dependencies and configure HTTPS, hosting, backups and monitoring.
- If live booking is required, add server-side price validation, inventory, enquiry delivery, payments and confirmation workflows. Do not relabel an estimate as a booking.
- Consider a CMS and authenticated publishing workflow if nontechnical staff need frequent changes.

See [CHANGELOG.md](CHANGELOG.md) for the recorded update.

Next.js remains on the 15.5 release line. Its nested PostCSS is overridden to a patched 8.x release because the framework pins an older version; production build checks cover this override. Development-only ESLint/minimatch advisories still require upstream-compatible fixes. Do not use `npm audit fix --force` blindly, as its suggested downgrades break the lint setup.
