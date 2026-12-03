import type { ShoppingItem } from './list';

export type PurchaseFilter = 'all' | 'to-buy' | 'purchased';

// Derive the visible rows without changing the order or contents of the saved list.
export function filterItems(items: ShoppingItem[], filter: PurchaseFilter): ShoppingItem[] {
  if (filter === 'all') return items;
  return items.filter(item => item.purchased === (filter === 'purchased'));
}
