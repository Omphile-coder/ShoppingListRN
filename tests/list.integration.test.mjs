import assert from 'node:assert/strict';
import { test } from 'node:test';
import { configureStore } from '@reduxjs/toolkit';
import { filterItems } from '../src/purchaseFilter.ts';
import list, { addItem, deleteItem, editItem, restoreItems, togglePurchased } from '../src/list.ts';

// Each test starts with a fresh Redux store and exercises the real action creators.
function createTestStore() {
  return configureStore({ reducer: { list } });
}

test('adding items assigns unique IDs and starts each item as unpurchased', () => {
  const store = createTestStore();
  store.dispatch(addItem('Apples', 2));
  store.dispatch(addItem('Bread', 1));

  const [apples, bread] = store.getState().list;
  assert.ok(apples.id);
  assert.ok(bread.id);
  assert.notEqual(apples.id, bread.id);
  assert.deepEqual(store.getState().list, [
    { id: apples.id, name: 'Apples', quantity: 2, purchased: false },
    { id: bread.id, name: 'Bread', quantity: 1, purchased: false },
  ]);
});

test('editing a purchased item preserves its ID and purchased status', () => {
  const store = createTestStore();
  const add = store.dispatch(addItem('Apples', 2));
  const { id } = add.payload;

  store.dispatch(togglePurchased(id));
  store.dispatch(editItem({ id, name: 'Pears', quantity: 4 }));

  assert.deepEqual(store.getState().list, [{ id, name: 'Pears', quantity: 4, purchased: true }]);
  store.dispatch(togglePurchased(id));
  assert.equal(store.getState().list[0].purchased, false);
});

test('deleting an item preserves the order of the others and supports an empty list', () => {
  const store = createTestStore();
  const first = store.dispatch(addItem('Apples', 1)).payload;
  const middle = store.dispatch(addItem('Bread', 1)).payload;
  const last = store.dispatch(addItem('Milk', 1)).payload;

  store.dispatch(deleteItem(middle.id));
  assert.deepEqual(store.getState().list, [first, last]);
  store.dispatch(deleteItem(first.id));
  store.dispatch(deleteItem(last.id));
  assert.deepEqual(store.getState().list, []);
});

test('actions for unknown IDs leave the current list unchanged', () => {
  const store = createTestStore();
  store.dispatch(addItem('Apples', 1));
  const before = store.getState().list;

  store.dispatch(editItem({ id: 'missing', name: 'Pears', quantity: 4 }));
  store.dispatch(togglePurchased('missing'));
  store.dispatch(deleteItem('missing'));

  assert.strictEqual(store.getState().list, before);
});

test('restored items keep saved IDs and can be edited and deleted', () => {
  const store = createTestStore();
  const savedItem = { id: 'saved-item', name: 'Milk', quantity: 2, purchased: true };

  store.dispatch(restoreItems([savedItem]));
  assert.deepEqual(store.getState().list, [savedItem]);
  store.dispatch(editItem({ id: savedItem.id, name: 'Oat milk', quantity: 3 }));
  assert.deepEqual(store.getState().list, [{ ...savedItem, name: 'Oat milk', quantity: 3 }]);
  assert.equal(savedItem.name, 'Milk');
  store.dispatch(deleteItem(savedItem.id));
  assert.deepEqual(store.getState().list, []);
});

test('purchase filters preserve list order and follow Redux purchase toggles', () => {
  const store = createTestStore();
  const apples = store.dispatch(addItem('Apples', 2)).payload;
  const bread = store.dispatch(addItem('Bread', 1)).payload;
  const milk = store.dispatch(addItem('Milk', 1)).payload;

  assert.deepEqual(filterItems(store.getState().list, 'purchased'), []);
  store.dispatch(togglePurchased(bread.id));

  const items = store.getState().list;
  assert.strictEqual(filterItems(items, 'all'), items);
  assert.deepEqual(filterItems(items, 'to-buy'), [apples, milk]);
  assert.deepEqual(filterItems(items, 'purchased'), [{ ...bread, purchased: true }]);

  store.dispatch(togglePurchased(bread.id));
  assert.deepEqual(filterItems(store.getState().list, 'purchased'), []);
  assert.deepEqual(filterItems(store.getState().list, 'to-buy'), [apples, bread, milk]);
});
