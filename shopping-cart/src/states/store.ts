import { configureStore } from "@reduxjs/toolkit";
import { cartReducer } from "./cart.slice";

export const store = configureStore({
    reducer: {
        cart: cartReducer,
    },
});

//infer the RootState and Dispatch types
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;