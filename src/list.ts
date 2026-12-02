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
    addItem: {
      // Generate the ID before the reducer runs so replaying an action is deterministic.
      prepare(name: string, quantity: number) {
        return { payload: { id: nanoid(), name, quantity, purchased: false } };
      },
      reducer(state, action: PayloadAction<ShoppingItem>) {
        state.push(action.payload);
      },
    },
    togglePurchased(state, action: PayloadAction<string>) {
      const item = state.find(({ id }) => id === action.payload);
      if (item) item.purchased = !item.purchased;
    },
  },
});

export const { addItem, togglePurchased } = list.actions;
export default list.reducer;
