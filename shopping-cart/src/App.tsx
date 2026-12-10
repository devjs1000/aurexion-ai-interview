import { use, useMemo } from "react";
import { products, type Product } from "./static";
import { useDispatch, useSelector } from "react-redux";
import {
  addItem,
  removeItem,
  updateQty,
  cartItems,
  cartTotal,
} from "./states/cart.slice";
import { useState } from "react";

function App() {
  const total = useSelector(cartTotal);
  const cart = useSelector(cartItems);
  const [openCart, setOpenCart] = useState(false);
  const dispatch = useDispatch();
  const productsList = useMemo(() => {
    const productsInCartId = cart.map((item) => item.id);
    return products?.map((product) => {
      const itemInCart = productsInCartId.includes(product.id);
      return {
        ...product,
        inCart: itemInCart,
      };
    });
  }, [cart]);

  const handleAddToCart = (product: Product) => {
    dispatch(addItem(product));
  };

  const handleRemoveFromCart = (product: Product) => {
    dispatch(removeItem(product));
  };

  const handleUpdateQty = (product: Product, qty: number) => {
    dispatch(updateQty({ ...product, qty }));
  };

  return (
    <div>
      <div>
        <h1>Products</h1>
        <div onClick={() => setOpenCart(true)}>Open Cart ({cart.length})</div>
      </div>
      {openCart && (
        <div className="modal">
          <div className="cart-container">
            <h1>Cart</h1>
            {cart.map((item) => (
              <div key={item.id}>
                <h2>{item.name}</h2>
                <p>{item.price}</p>
                <button onClick={() => handleRemoveFromCart(item)}>
                  remove
                </button>
                <input
                  type="number"
                  value={item.qty}
                  onChange={(e) =>
                    handleUpdateQty(item, Number(e.target.value))
                  }
                />
              </div>
            ))}
            Total: {total}
            <button onClick={() => setOpenCart(false)}>Close Cart</button>
          </div>
        </div>
      )}
      <div>
        {productsList.map((product) => (
          <div key={product.id}>
            <h2>{product.name}</h2>
            <p>{product.price}</p>

            {product.inCart ? (
              <button onClick={() => handleRemoveFromCart(product)}>
                remove
              </button>
            ) : (
              <button onClick={() => handleAddToCart(product)}>
                Add to Cart
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
