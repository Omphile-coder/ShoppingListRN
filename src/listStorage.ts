import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ShoppingItem } from './list';

const storageKey = '@retro-shopping-list/items/v1';
let pendingWrite = Promise.resolve();

function isShoppingItem(value: unknown): value is ShoppingItem {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Partial<ShoppingItem>;
  return typeof item.id === 'string' && item.id.length > 0
    && typeof item.name === 'string' && item.name.trim().length > 0
    && typeof item.quantity === 'number' && Number.isSafeInteger(item.quantity) && item.quantity > 0
    && typeof item.purchased === 'boolean';
}

// Validate saved data before it reaches Redux, including the IDs used by list actions.
export async function loadItems(): Promise<ShoppingItem[]> {
  const value = await AsyncStorage.getItem(storageKey);
  if (value === null) return [];

  const items: unknown = JSON.parse(value);
  if (!Array.isArray(items) || !items.every(isShoppingItem)
    || new Set(items.map(item => item.id)).size !== items.length) {
    throw new Error('Invalid saved shopping list');
  }
  return items;
}

// Serialize writes so rapid changes cannot leave an older snapshot on disk.
export function saveItems(items: ShoppingItem[]): Promise<void> {
  const snapshot = JSON.stringify(items);
  const write = pendingWrite.then(() => AsyncStorage.setItem(storageKey, snapshot));
  pendingWrite = write.catch(() => undefined);
  return write;
}
