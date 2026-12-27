import { expect, test, type Page } from '@playwright/test';
import { catalog, destination } from '../../src/utils/travel';

async function choose(page: Page, part: 'stay' | 'ride' | 'meals', option: string) {
  await page.getByRole('button', { name: `Change ${part}, day 1`, exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: `Select ${option}`, exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

async function startJourney(page: Page, title = 'The Odisha Golden Triangle') {
  await page.getByRole('button', { name: `Start with ${title}`, exact: true }).click();
}

const dayOne = (page: Page) => page.getByRole('region', { name: 'Day 1', exact: true });

test('homepage loads real images without runtime errors or horizontal overflow', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Odisha is one.');
  await expect(page.locator('.hero-image')).toBeVisible();
  await expect.poll(() => page.locator('.hero-image').evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
  await page.locator('#comfort').scrollIntoViewIfNeeded();
  await page.locator('.site-footer').scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath('homepage.png'), fullPage: true, animations: 'disabled' });
});

test('search filters journeys and transfers dates and travellers to planner', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Destination', { exact: true }).selectOption('chilika');
  await page.getByLabel('Travel date', { exact: true }).fill('2030-11-10');
  await page.getByLabel('Travellers', { exact: true }).selectOption('4');
  await page.getByRole('button', { name: 'Explore journeys' }).click();
  await expect(page.locator('.package-card')).toHaveCount(2);
  await page.getByRole('link', { name: 'Use these details in your estimate' }).click();
  await expect(page.getByLabel('Travel date', { exact: true })).toHaveValue('2030-11-10');
  await expect(page.getByLabel('Adults', { exact: true })).toHaveValue('4');
});

test('journey filters support empty results and reset', async ({ page }) => {
  await page.goto('/#packages');
  await page.getByRole('button', { name: 'Nature', exact: true }).click();
  await page.getByLabel('Package budget').selectOption('3000');
  await expect(page.getByRole('heading', { name: 'A different path, perhaps?' })).toBeVisible();
  await page.getByRole('button', { name: 'Reset filters', exact: true }).click();
  await expect(page.locator('.package-card')).toHaveCount(3);
  await page.getByRole('button', { name: 'Discover all 7 journeys' }).click();
  await expect(page.locator('.package-card')).toHaveCount(7);
});

test('saved trips persist across navigation and reload and can be removed', async ({ page }) => {
  await page.goto('/#packages');
  await page.getByRole('button', { name: 'Save The Odisha Golden Triangle', exact: true }).click();
  await page.getByRole('link', { name: 'Saved trips, 1 saved' }).click();
  await expect(page.locator('.package-card')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('.package-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Unsave The Odisha Golden Triangle', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Leave room for a little wonder.' })).toBeVisible();
});

test('storage failures and corrupt estimates are reported instead of pretending to save', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Storage blocked', 'QuotaExceededError'); };
  });
  await page.goto('/#packages');
  await page.getByRole('button', { name: 'Save The Odisha Golden Triangle', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'could not be saved' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save The Odisha Golden Triangle', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await page.goto('/plan?package=golden-triangle&date=2030-03-15');
  await page.getByRole('button', { name: 'Save my estimate' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Your estimate could not be saved' })).toBeVisible();
});

test('corrupted saved estimates do not replace the current valid selection', async ({ page }) => {
  await page.goto('/plan?package=golden-triangle&date=2030-03-15');
  await page.evaluate(() => localStorage.setItem('puri-tours:estimate:v1', '{"pricingVersion":2,"selection":{"selectedPackages":["deleted"]}}'));
  await page.getByRole('button', { name: 'Restore saved estimate' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'unsupported format' })).toBeVisible();
  await expect(page.getByTestId('estimate-total')).toHaveText('₹20,650');
});

test('cab and stay filters show ranges and selected choices reach planner', async ({ page }) => {
  await page.goto('/#comfort');
  await page.getByRole('button', { name: 'Cabs', exact: true }).click();
  await page.getByLabel('Minimum cab seats').selectOption('12');
  await expect(page.locator('.comfort-card')).toHaveCount(1);
  await page.getByLabel('Comfort budget').selectOption('2500');
  await expect(page.getByRole('heading', { name: 'No options in this range' })).toBeVisible();
  await page.getByRole('button', { name: 'Reset filters', exact: true }).click();
  await page.locator('.comfort-card').filter({ hasText: 'Premium MPV' }).getByRole('link', { name: 'Choose this ride' }).click();
  await startJourney(page);
  await expect(dayOne(page)).toContainText('Premium MPV');
  await page.goto('/#comfort');
  await page.getByLabel('Comfort budget').selectOption('4000');
  await expect(page.locator('.comfort-card')).toHaveCount(2);
  await page.locator('.comfort-card').filter({ hasText: 'A little extra comfort' }).getByRole('link', { name: 'Choose this comfort' }).click();
  await startJourney(page);
  await expect(dayOne(page)).toContainText('Deluxe Premium');
});

test('cab photo section displays four loaded vehicle photos and selects each ride', async ({ page }, testInfo) => {
  await page.goto('/#cabs');
  const fleet = page.getByRole('region', { name: 'The right ride for your Odisha.' });
  await expect(fleet.locator('.fleet-card')).toHaveCount(4);
  await expect(fleet.locator('.fleet-grid')).toHaveCSS('display', 'grid');
  const swipes = await fleet.locator('.fleet-grid').evaluate(element => element.scrollWidth > element.clientWidth);
  expect(swipes).toBe(testInfo.project.name === 'mobile');
  for (const cab of catalog.cabs) {
    const card = fleet.locator('.fleet-card').filter({ has: page.getByRole('heading', { name: cab.title, exact: true }) });
    await card.scrollIntoViewIfNeeded();
    const photoBounds = await card.locator('.fleet-photo').boundingBox();
    expect(photoBounds?.width).toBeGreaterThan(150);
    expect(photoBounds?.height).toBeGreaterThan(150);
    await expect(card.getByRole('img')).toBeVisible();
    await expect.poll(() => card.getByRole('img').evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
    await expect(card).toContainText(`Up to ${destination.transportOptions[cab.id].capacity} travellers`);
    await card.getByRole('link', { name: `Plan with ${cab.title}` }).click();
    await startJourney(page);
    await expect(dayOne(page)).toContainText(destination.transportOptions[cab.id].name);
    await page.goto('/#cabs');
  }
  await fleet.locator('summary').filter({ hasText: 'Vehicle photo credits & licenses' }).click();
  for (const cab of catalog.cabs) {
    await expect(fleet.getByRole('link', { name: `${cab.title} photo`, exact: true })).toHaveAttribute('href', cab.photoSource);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await fleet.screenshot({ path: testInfo.outputPath('cab-section.png'), animations: 'disabled' });
});

test('estimate calculates, applies coupons, persists and downloads', async ({ page }) => {
  await page.goto('/plan?package=golden-triangle&date=2030-03-15');
  await expect(page.getByTestId('estimate-total')).toHaveText('₹20,650');
  await choose(page, 'stay', 'Deluxe Premium');
  await choose(page, 'ride', 'Family SUV');
  await expect(page.getByTestId('estimate-total')).toHaveText('₹25,400');
  await page.getByLabel('Coupon code').fill('WELCOME10');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(page.getByTestId('estimate-total')).toHaveText('₹23,850');
  await expect(page.getByRole('status').filter({ hasText: 'Offers are capped' })).toBeVisible();
  await page.getByRole('button', { name: 'Save my estimate' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Estimate saved' })).toBeVisible();
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download trip summary' }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe('odisha-trip-2030-03-15.txt');
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream!) chunks.push(Buffer.from(chunk));
  const text = Buffer.concat(chunks).toString('utf8');
  expect(text).toContain('TOTAL ESTIMATE: ₹23,850');
  expect(text).toContain('Total excludes customer GST');
  expect(text).toContain('Accommodation: ₹6,400');
  expect(text).toContain('This is not a reservation');
  await page.goto('/plan');
  await page.getByRole('button', { name: 'Restore saved estimate' }).click();
  await expect(page.getByTestId('estimate-total')).toHaveText('₹23,850');
  await expect(dayOne(page)).toContainText('Family SUV');
});

test('room counts change the actual quote and full meal plans replace package meals', async ({ page }) => {
  await page.goto('/plan?package=golden-triangle&date=2030-03-15');
  await page.getByRole('spinbutton', { name: /^Rooms/ }).fill('2');
  await expect(page.getByTestId('estimate-total')).toHaveText('₹25,050');
  await choose(page, 'meals', 'Vegetarian meal plan');
  await expect(page.getByTestId('estimate-total')).toHaveText('₹25,050');
  await page.getByRole('spinbutton', { name: /^Rooms/ }).fill('1');
  await page.getByRole('spinbutton', { name: /^Children under 11/ }).fill('1');
  await expect(page.locator('.estimate-meta')).toContainText('1 extra bed');
  await expect(page.getByRole('button', { name: 'Save my estimate' })).toBeEnabled();
});

test('large groups get valid room counts, enough vehicles and an explicit exhausted-offer notice', async ({ page }) => {
  await page.goto('/plan?package=golden-triangle&date=2030-03-15&adults=50');
  await expect(page.getByRole('spinbutton', { name: /^Rooms/ })).toHaveValue('17');
  await expect(page.getByRole('button', { name: 'Save my estimate' })).toBeEnabled();
  await expect(page.locator('.estimate-meta')).toContainText(`13 ${destination.transportOptions.sedan.name} vehicle(s)`);
  await page.getByLabel('Coupon code').fill('WELCOME10');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'This coupon adds no further saving' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('invalid selections and coupon errors are explicit', async ({ page }) => {
  await page.goto('/plan?package=invalid&date=2000-01-01&cab=invalid');
  await expect(page.getByRole('alert').filter({ hasText: 'unavailable' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save my estimate' })).toBeDisabled();
  await page.goto('/plan?package=golden-triangle&date=2030-03-15');
  await page.getByLabel('Coupon code').fill('NOTREAL');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'invalid' })).toBeVisible();
  await page.getByLabel('Adults', { exact: true }).fill('0');
  await expect(page.getByRole('alert').filter({ hasText: 'traveller' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save my estimate' })).toBeDisabled();
});

test('all package routes have matching prices and functional planner links', async ({ page }) => {
  for (const trip of catalog.packages) {
    const response = await page.goto(`/tour-package/${trip.id}`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(trip.title);
    await expect(page.locator('.detail-sidebar strong')).toHaveText(`₹${destination.availablePackages[trip.id].basePricePerPerson.toLocaleString('en-IN')}`);
    await expect(page.getByRole('link', { name: 'Customise this journey' })).toHaveAttribute('href', `/plan?package=${trip.id}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  expect((await page.goto('/tour-package/not-real'))?.status()).toBe(404);
});

test('gallery uses working images and keyboard-accessible modal', async ({ page }) => {
  await page.goto('/gallery');
  const photo = page.getByRole('button', { name: 'View Puri', exact: true });
  await photo.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(page.getByRole('button', { name: 'Close photo' })).toBeFocused();
  await expect.poll(() => dialog.locator('img').evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(photo).toBeFocused();
});

test('navigation and legacy booking link work on desktop and mobile', async ({ page }, testInfo) => {
  await page.goto('/');
  if (testInfo.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: 'Plan my trip' }).click();
    await expect(page).toHaveURL(/\/plan$/);
  }
  await page.goto('/#booking');
  await expect(page).toHaveURL(/\/plan$/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect(await page.locator('.hero-image').evaluate(element => getComputedStyle(element).animationName)).toBe('none');
});

test('lowering the group size removes the rooms it added and keeps a chosen room count', async ({ page }) => {
  await page.goto('/plan?package=golden-triangle&date=2030-03-15');
  const adults = page.getByLabel('Adults', { exact: true });
  const rooms = page.getByRole('spinbutton', { name: /^Rooms/ });
  await adults.fill('24');
  await expect(rooms).toHaveValue('8');
  await adults.fill('2');
  await expect(rooms).toHaveValue('1');
  await expect(page.getByTestId('estimate-total')).toHaveText('₹20,650');
  await rooms.fill('2');
  await adults.fill('3');
  await adults.fill('2');
  await expect(rooms).toHaveValue('2');
  await expect(page.getByTestId('estimate-total')).toHaveText('₹25,050');
});

test('the same group gets the same price from a link and from the form', async ({ page }) => {
  for (const [adults, total] of [['3', '₹24,450'], ['6', '₹46,950']]) {
    await page.goto(`/plan?package=golden-triangle&date=2030-03-15&adults=${adults}`);
    await expect(page.getByTestId('estimate-total')).toHaveText(total);
    await page.goto('/plan?package=golden-triangle&date=2030-03-15');
    await page.getByLabel('Adults', { exact: true }).fill(adults);
    await expect(page.getByTestId('estimate-total')).toHaveText(total);
  }
});

test('search details survive the tour page, cab and stay links', async ({ page }) => {
  async function search() {
    await page.goto('/');
    await page.getByLabel('Travel date', { exact: true }).fill('2030-11-10');
    await page.getByLabel('Travellers', { exact: true }).selectOption('6');
    await page.getByRole('button', { name: 'Explore journeys' }).click();
  }
  async function expectDetails() {
    await expect(page).toHaveURL(/\/plan\?/);
    await expect(page.getByLabel('Travel date', { exact: true })).toHaveValue('2030-11-10');
    await expect(page.getByLabel('Adults', { exact: true })).toHaveValue('6');
  }
  await search();
  await page.getByRole('link', { name: 'The Odisha Golden Triangle', exact: true }).click();
  await page.getByRole('link', { name: 'Customise this journey' }).click();
  await expectDetails();
  await expect(page.getByTestId('estimate-total')).toBeVisible();
  await search();
  await page.locator('.comfort-card').getByRole('link', { name: 'Choose this comfort' }).nth(1).click();
  await expectDetails();
  await startJourney(page);
  await expect(dayOne(page)).toContainText(destination.accommodationOptions[catalog.stays[1].id].name);
  await search();
  await page.locator('.fleet-card').getByRole('link', { name: `Plan with ${catalog.cabs[1].title}` }).click();
  await expectDetails();
  await startJourney(page);
  await expect(dayOne(page)).toContainText(destination.transportOptions[catalog.cabs[1].id].name);
});

test('a saved estimate appears on the Saved page, reopens in the planner and can be removed', async ({ page }, testInfo) => {
  await page.goto('/plan?package=golden-triangle&date=2030-03-15');
  await page.getByRole('spinbutton', { name: /^Rooms/ }).fill('2');
  await page.getByRole('button', { name: 'Save my estimate' }).click();
  await page.getByRole('link', { name: 'See it on your Saved page' }).click();
  const estimate = page.getByRole('region', { name: 'Saved trip estimate' });
  await expect(estimate).toContainText('The Odisha Golden Triangle');
  await expect(estimate).toContainText('2030-03-15 · 2 travellers · ₹25,050');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('saved-estimate.png'), animations: 'disabled' });
  await estimate.getByRole('link', { name: 'Open in planner' }).click();
  await expect(page.getByTestId('estimate-total')).toHaveText('₹25,050');
  await expect(page.getByRole('spinbutton', { name: /^Rooms/ })).toHaveValue('2');
  await page.goto('/saved');
  await estimate.getByRole('button', { name: 'Remove estimate' }).click();
  await expect(estimate).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Leave room for a little wonder.' })).toBeVisible();
  await expect(estimate).toHaveCount(0);
});

test('an unusable saved estimate is explained on the Saved page', async ({ page }) => {
  await page.goto('/plan?package=golden-triangle&date=2030-03-15');
  await page.getByRole('button', { name: 'Save my estimate' }).click();
  await page.evaluate(() => {
    const key = 'puri-tours:estimate:v1';
    localStorage.setItem(key, localStorage.getItem(key)!.replace('2030-03-15', '2020-03-15'));
  });
  await page.goto('/saved');
  const estimate = page.getByRole('region', { name: 'Saved trip estimate' });
  await expect(estimate.getByRole('alert')).toContainText('in the past');
  await page.evaluate(() => localStorage.setItem('puri-tours:estimate:v1', '{broken'));
  await page.reload();
  await expect(estimate.getByRole('alert')).toContainText('unsupported format');
  await estimate.getByRole('button', { name: 'Remove estimate' }).click();
  await expect(estimate).toHaveCount(0);
});

test('legacy booking links work directly, before scripts load and after the page settles', async ({ page }) => {
  await page.goto('/#booking');
  await expect(page).toHaveURL(/\/plan$/);
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => { location.hash = 'booking'; });
  await expect(page).toHaveURL(/\/plan$/);
  await page.route('**/_next/static/**/*.js', async route => {
    await new Promise(resolve => setTimeout(resolve, 600));
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'commit' });
  await page.locator('.hero').waitFor();
  await page.evaluate(() => { location.hash = 'booking'; });
  await expect(page).toHaveURL(/\/plan$/);
  // The router resets the address during hydration, sometimes before hashchange is delivered.
  await page.goto('/', { waitUntil: 'commit' });
  await page.locator('.hero').waitFor();
  await page.evaluate(() => { location.hash = 'booking'; history.replaceState(null, '', '/'); });
  await expect(page).toHaveURL(/\/plan$/);
});

test('planner keeps the live price in view on mobile and links to the breakdown', async ({ page }, testInfo) => {
  await page.goto('/plan');
  const bar = page.locator('.price-bar');
  if (testInfo.project.name !== 'mobile') {
    await expect(bar).toBeHidden();
    return;
  }
  await expect(bar).toContainText('Choose a journey');
  await startJourney(page);
  await expect(bar).toContainText('Typical price');
  await page.getByLabel('Travel date', { exact: true }).fill('2030-03-15');
  await expect(bar).toContainText('₹20,650');
  await choose(page, 'ride', 'Family SUV');
  await expect(bar).toBeInViewport();
  await expect(bar).toContainText((await page.getByTestId('estimate-total').textContent())!);
  await bar.click();
  await expect(page.getByRole('complementary', { name: 'Trip estimate' })).toBeInViewport();
  await page.getByTestId('estimate-total').scrollIntoViewIfNeeded();
  await expect(bar).not.toBeInViewport();
});

test('visible text stays readable and standalone links are easy to tap', async ({ page }) => {
  for (const path of ['/', '/plan?package=golden-triangle&date=2030-03-15', '/tour-package/golden-triangle', '/gallery', '/saved']) {
    await page.goto(path);
    const small = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main *, footer *')]
      .filter(element => element.getClientRects().length && !element.closest('[aria-hidden="true"]') &&
        [...element.childNodes].some(node => node.nodeType === 3 && node.textContent?.trim()) &&
        parseFloat(getComputedStyle(element).fontSize) < 12)
      .map(element => element.textContent));
    expect(small, path).toEqual([]);
    for (const link of await page.locator('.back-link, .footer-bottom a').all()) {
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true);
  }
});

test('number boxes never show leading zeros, letters or an empty value', async ({ page }) => {
  await page.goto('/plan?package=golden-triangle&date=2030-03-15');
  const rooms = page.getByRole('spinbutton', { name: 'Rooms', exact: true });
  const adults = page.getByLabel('Adults', { exact: true });
  await rooms.press('Home');
  await rooms.pressSequentially('0');
  await expect(rooms).toHaveValue('1');
  await rooms.fill('02');
  await expect(rooms).toHaveValue('2');
  await adults.fill('');
  await adults.pressSequentially('04');
  await expect(adults).toHaveValue('4');
  await adults.fill('-3abc');
  await expect(adults).toHaveValue('3');
  await adults.fill('');
  await adults.blur();
  await expect(adults).toHaveValue('3');
  await adults.fill('99');
  await adults.blur();
  await expect(adults).toHaveValue('50');
});

test('one room sleeps three before another room is needed', async ({ page }) => {
  await page.goto('/plan?package=golden-triangle&date=2030-03-15');
  const rooms = page.getByRole('spinbutton', { name: 'Rooms', exact: true });
  await page.getByRole('button', { name: 'More adults' }).click();
  await expect(page.getByLabel('Adults', { exact: true })).toHaveValue('3');
  await expect(rooms).toHaveValue('1');
  await expect(page.locator('.estimate-meta')).toContainText('1 room(s) · 1 extra bed(s)');
  await expect(page.getByRole('button', { name: 'Fewer rooms' })).toBeDisabled();
  await page.getByRole('button', { name: 'More adults' }).click();
  await expect(rooms).toHaveValue('2');
});

test('the ready itinerary can be customised and every price change matches the total', async ({ page }) => {
  await page.goto('/plan?package=golden-triangle&date=2030-03-15');
  const amount = async () => Number((await page.getByTestId('estimate-total').textContent())!.replace(/\D/g, ''));
  await expect(page.locator('.day-card[id^="day-"]')).toHaveCount(3);
  await expect(dayOne(page)).toContainText('Fri, 15 Mar');
  await dayOne(page).locator('summary').click();
  for (const name of ['Remove Golden Beach, day 1', 'Add Old Town heritage walk, day 1', 'Add Expert Local Guide']) {
    const button = page.getByRole('button', { name, exact: true });
    const text = (await button.locator('.price-change').textContent())!;
    const expected = await amount() + Number(text.replace(/\D/g, '')) * (text.startsWith('−') ? -1 : 1);
    await button.click();
    await expect.poll(amount).toBe(expected);
  }
  const panel = page.getByRole('complementary', { name: 'Trip estimate' });
  await expect(panel).toContainText('Removed Golden Beach');
  await expect(panel).toContainText('Added Old Town heritage walk');
  const customised = await amount();
  await page.getByRole('button', { name: 'Save my estimate' }).click();
  await panel.getByRole('button', { name: 'Reset to the original itinerary' }).click();
  await expect(page.getByTestId('estimate-total')).toHaveText('₹20,650');
  await page.goto('/plan?restore=1');
  await expect.poll(amount).toBe(customised);
  await expect(page.getByRole('button', { name: 'Add back Golden Beach, day 1', exact: true })).toBeVisible();
});

test('planner starts from a journey, shows a typical price without a date and can be extended', async ({ page }) => {
  await page.goto('/plan');
  await startJourney(page, 'Chasing the sun in Konark');
  await expect(page.getByTestId('estimate-total')).toHaveText('₹9,800');
  await expect(page.getByText('This is a typical price')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save my estimate' })).toBeDisabled();
  await page.getByLabel('Travel date', { exact: true }).fill('2030-03-15');
  await expect(page.getByRole('button', { name: 'Save my estimate' })).toBeEnabled();
  await expect(dayOne(page)).toContainText('Usually closed on Fridays');
  await page.locator('.more-journeys summary').click();
  await page.getByRole('button', { name: 'Add A little pause in Puri', exact: true }).click();
  await expect(page.locator('.day-card[id^="day-"]')).toHaveCount(4);
  await page.getByRole('button', { name: 'Change journey' }).click();
  await startJourney(page, 'A day in the temple city');
  await expect(page.locator('.day-card[id^="day-"]')).toHaveCount(1);
  await expect(page.getByRole('spinbutton', { name: 'Rooms', exact: true })).toBeDisabled();
});
