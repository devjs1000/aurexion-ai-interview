import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { CartItem, Product } from "../static";

interface CartState {
    items: CartItem[];
}

const initialState: CartState = {
    items: [],
};

export const cartSlice = createSlice({
    name: "cart",
    initialState,
    reducers: {
        // Adding an item already in the cart bumps its qty instead of duplicating it.
        addItem: (state, action: PayloadAction<Product>) => {
            const existing = state.items.find((item) => item.id === action.payload.id);
            if (existing) {
                existing.qty += 1;
                return;
            }
            const { id, name, price } = action.payload;
            state.items.push({ id, name, price, qty: 1 });
        },
        removeItem: (state, action: PayloadAction<{ id: Product["id"] }>) => {
            state.items = state.items.filter((item) => item.id !== action.payload.id);
        },
        // qty <= 0 removes the item; non-integer / NaN input is ignored.
        updateQty: (state, action: PayloadAction<{ id: Product["id"]; qty: number }>) => {
            const { id, qty } = action.payload;
            if (!Number.isInteger(qty)) return;
            if (qty <= 0) {
                state.items = state.items.filter((item) => item.id !== id);
                return;
            }
            const item = state.items.find((i) => i.id === id);
            if (item) item.qty = qty;
        },
        clearCart: (state) => {
            state.items = [];
        },
    },
    selectors: {
        cartItems: (state) => state.items,
        cartCount: (state) => state.items.reduce((acc, item) => acc + item.qty, 0),
        cartTotal: (state) =>
            state.items.reduce((acc, item) => acc + item.price * item.qty, 0),
    },
});

export const { cartItems, cartCount, cartTotal } = cartSlice.selectors;
export const { addItem, removeItem, updateQty, clearCart } = cartSlice.actions;
export const cartReducer = cartSlice.reducer;
