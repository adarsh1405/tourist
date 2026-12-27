import pricingData from '../src/data/pricing-config.json';
import type { PricingConfig } from '../src/types/booking';
import { referenceSelection } from '../src/utils/pricing-calculator';
import { buildPricingConfig, groundCosts, marginReport } from './pricing-model';

const config = buildPricingConfig(pricingData as PricingConfig);
console.log(`ESTIMATED CONTRIBUTION REPORT | Cost review: ${groundCosts.reviewedAt}`);
console.log('Normal season, 2 adults, 1 double room, sedan. INR before customer GST. Costs are assumptions, not supplier contracts.');
console.log('Preview from current costs; run make prices to publish updated public tariffs.');
console.table(Object.entries(config.destinations.puri.availablePackages).map(([id, pkg]) => {
  const result = marginReport(config, referenceSelection(id));
  return {
    Package: pkg.name,
    'Supplier + operations': Math.round(result.supplierAndOperations),
    Contingency: Math.round(result.contingency),
    Selling: result.quote.finalTotal,
    'Payment allowance': Math.round(result.paymentAllowance),
    Contribution: Math.round(result.contribution),
    'Margin %': (result.margin * 100).toFixed(1),
    'Minimum selling': result.quote.minimumTotal,
    'Floor margin %': ((result.quote.minimumTotal * (1 - groundCosts.policy.paymentFeeRate) -
      result.supplierAndOperations - result.contingency) / result.quote.minimumTotal * 100).toFixed(1),
  };
}));
console.log('Contribution is after modeled expenses, contingency and payment fees, but before unallocated overhead/income tax. Reconfirm supplier costs before accepting a booking.');
