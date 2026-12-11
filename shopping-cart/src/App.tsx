import { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { products, type Product } from "./static";
import {
  addItem,
  removeItem,
  updateQty,
  clearCart,
  cartItems,
  cartCount,
  cartTotal,
} from "./states/cart.slice";
import type { AppDispatch } from "./states/store";

const formatPrice = (value: number) => value.toFixed(2);

function App() {
  const dispatch = useDispatch<AppDispatch>();
  const cart = useSelector(cartItems);
  const count = useSelector(cartCount);
  const total = useSelector(cartTotal);
  const [openCart, setOpenCart] = useState(false);

  const inCartIds = useMemo(() => new Set(cart.map((item) => item.id)), [cart]);

  const handleAdd = (product: Product) => dispatch(addItem(product));
  const handleRemove = (id: Product["id"]) => dispatch(removeItem({ id }));
  const handleQty = (id: Product["id"], qty: number) =>
    dispatch(updateQty({ id, qty }));

  return (
    <div>
      <div>
        <h1>Products</h1>
        <button onClick={() => setOpenCart(true)}>Open Cart ({count})</button>
      </div>

      {openCart && (
        <div className="modal">
          <div className="cart-container">
            <h1>Cart</h1>
            {cart.length === 0 && <p>Your cart is empty</p>}
            {cart.map((item) => (
              <div key={item.id}>
                <h2>{item.name}</h2>
                <p>
                  {formatPrice(item.price)} × {item.qty} ={" "}
                  {formatPrice(item.price * item.qty)}
                </p>
                <input
                  type="number"
                  min={1}
                  value={item.qty}
                  aria-label={`Quantity of ${item.name}`}
                  onChange={(e) => handleQty(item.id, Number(e.target.value))}
                />
                <button onClick={() => handleRemove(item.id)}>Remove</button>
              </div>
            ))}
            <p>Total: {formatPrice(total)}</p>
            <button
              onClick={() => dispatch(clearCart())}
              disabled={cart.length === 0}
            >
              Clear Cart
            </button>
            <button onClick={() => setOpenCart(false)}>Close Cart</button>
          </div>
        </div>
      )}

      <div>
        {products.map((product) => (
          <div key={product.id}>
            <h2>{product.name}</h2>
            <p>{formatPrice(product.price)}</p>
            <button onClick={() => handleAdd(product)}>
              {inCartIds.has(product.id) ? "Add another" : "Add to Cart"}
            </button>
            {inCartIds.has(product.id) && (
              <button onClick={() => handleRemove(product.id)}>Remove</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
