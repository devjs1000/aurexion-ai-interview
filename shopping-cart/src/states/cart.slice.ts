// Create a cartSlice with state: items (array of { id, name, price, qty })
// - Implement reducers: addItem, removeItem, updateQty, clearCart
// - Write a selector to compute the total cart value
// - Render a product list; clicking Add adds to cart
// - Cart panel shows items, quantities, totals, and a Remove button per item

import { createSlice, createSelector } from "@reduxjs/toolkit";
import type { CartItem } from "../static";

export const cartSlice = createSlice({
    name: "cart",
    initialState: {
        items: [] as CartItem[],
    },
    reducers: {
        addItem: (state, action) => {
            state.items.push({
                ...action.payload,
                qty: 1,
            });
        },
        removeItem: (state, action) => {
            state.items = state.items.filter((item) => item.id !== action.payload.id)
        },
        updateQty: (state, action) => {
            state.items = state.items.map((item) =>
                item.id === action.payload.id
                    ? { ...item, qty: action.payload.qty }
                    : item,
            );
        },
        clearCart: (state) => {
            state.items = [];
        },
    },
    selectors: {
        cartTotal: (state) => state.items?.reduce((acc, curr) => acc + curr.price * curr.qty, 0),
        cartItems: (state) => state.items
    }
});


export const { cartTotal, cartItems } = cartSlice.selectors;
export const { addItem, removeItem, updateQty, clearCart } = cartSlice.actions;
export const cartReducer = cartSlice.reducer;