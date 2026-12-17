// The browser preview pretends to sell Pro, so the screens can be checked.
import { PRO_SKUS } from '@/config';
import { useStore } from './store';

export type Plan = { id: 'year' | 'month'; price: string; amount?: number; offerToken?: string };
export const useProCheck = () => {};

const PLANS: Plan[] = [{ id: 'year', price: '₹999', amount: 999 }, { id: 'month', price: '₹129', amount: 129 }];
export function useBilling() {
  const { dispatch } = useStore();
  const set = (sku: string | null) => dispatch({ type: 'pro', pro: { active: !!sku, sku: sku ?? undefined } });
  return {
    plans: PLANS as Plan[] | null, busy: false, message: null as string | null,
    buy: async (p: Plan) => set(PRO_SKUS[p.id]), restore: async () => {}, manage: () => set(null),
  };
}
