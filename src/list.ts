import { createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit';

export type ShoppingItem = {
  id: string;
  name: string;
  quantity: number;
  purchased: boolean;
};

const initialState: ShoppingItem[] = [];

// This slice owns the items. Draft input and form feedback live in the screen.
const list = createSlice({
  name: 'list',
  initialState,
  reducers: {
    restoreItems: (_state, action: PayloadAction<ShoppingItem[]>) => action.payload,
    addItem: {
      // Generate the ID before the reducer runs so replaying an action is deterministic.
      prepare(name: string, quantity: number) {
        return { payload: { id: nanoid(), name, quantity, purchased: false } };
      },
      reducer(state, action: PayloadAction<ShoppingItem>) {
        state.push(action.payload);
      },
    },
    // Update only editable fields so the item keeps its identity and purchase status.
    editItem(state, action: PayloadAction<Pick<ShoppingItem, 'id' | 'name' | 'quantity'>>) {
      const { id, name, quantity } = action.payload;
      const item = state.find(item => item.id === id);
      if (item) {
        item.name = name;
        item.quantity = quantity;
      }
    },
    // Remove the selected ID and keep the remaining items in their current order.
    deleteItem(state, action: PayloadAction<string>) {
      const index = state.findIndex(item => item.id === action.payload);
      if (index !== -1) state.splice(index, 1);
    },
    togglePurchased(state, action: PayloadAction<string>) {
      const item = state.find(({ id }) => id === action.payload);
      if (item) item.purchased = !item.purchased;
    },
  },
});

export const { restoreItems, addItem, editItem, deleteItem, togglePurchased } = list.actions;
export default list.reducer;
