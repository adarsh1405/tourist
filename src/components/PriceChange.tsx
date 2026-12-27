import { formatPrice } from '@/utils/travel';

/** The effect of a choice on the whole trip total. */
export default function PriceChange({ amount }: { amount: number | null }) {
  if (amount === null) return null;
  if (amount === 0) return <span className="price-change">No price change</span>;
  return <span className={`price-change ${amount < 0 ? 'saving' : ''}`}>{amount > 0 ? '+' : '−'}{formatPrice(Math.abs(amount))}</span>;
}
