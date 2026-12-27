import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { PricingConfig } from '../src/types/booking';
import { buildPricingConfig } from './pricing-model';

const file = fileURLToPath(new URL('../src/data/pricing-config.json', import.meta.url));
const current = readFileSync(file, 'utf8');
const config: PricingConfig = JSON.parse(current);
const next = `${JSON.stringify(buildPricingConfig(config), null, 2)}\n`;
if (current !== next) writeFileSync(file, next);
console.log(current === next ? 'Selling rates are up to date.' : 'Selling rates and minimum-price limits regenerated from ground-cost assumptions.');
