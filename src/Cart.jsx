import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Cart.css';
import './Products.css';

const CART_KEY = 'cartItems';

function normalizePrice(price) {
  if (typeof price === 'number') return price;
  if (!price) return 0;
  const match = String(price).match(/(\d+(\.\d+)?)/);
  return match ? Number(match[1]) : 0;
}

function Cart() {
  const navigate = useNavigate();
  const [cartItems, setCartItems] = useState([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(CART_KEY);
      setCartItems(stored ? JSON.parse(stored) : []);
    } catch (e) {
      setCartItems([]);
    }
  }, []);

  const save = (next) => {
    setCartItems(next);
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(next));
    } catch (e) {
      // ignore storage errors
    }
  };

  const increment = (id) => {
    save(
      cartItems.map((item) =>
        item.id === id ? { ...item, qty: (item.qty || 1) + 1 } : item
      )
    );
  };

  const decrement = (id) => {
    const next = cartItems
      .map((item) => {
        if (item.id !== id) return item;
        const nextQty = (item.qty || 1) - 1;
        return { ...item, qty: nextQty };
      })
      .filter((item) => (item.qty || 1) > 0);

    save(next);
  };

  const remove = (id) => {
    save(cartItems.filter((item) => item.id !== id));
  };

  const isEmpty = cartItems.length === 0;

  const total = useMemo(() => {
    return cartItems.reduce((sum, item) => {
      const price = normalizePrice(item.price);
      const qty = item.qty || 1;
      return sum + price * qty;
    }, 0);
  }, [cartItems]);

  return (
    <div className="cart-page">
      <div className="cart-header">
        <h2>My cart</h2>
        <p>Review your selected items. You can remove items or change quantities here.</p>
      </div>

      {isEmpty && (
        <div className="cart-empty">
          <div className="cart-empty-icon">
            <i className="fas fa-shopping-cart" />
          </div>
          <h3>Your cart is empty</h3>
          <p>Add a few items from our products page, then come back here to checkout.</p>
          <button type="button" className="cart-cta-btn" onClick={() => navigate('/Products')}>
            Browse products
          </button>
        </div>
      )}

      {!isEmpty && (
        <>
          <div className="cart-grid">
            {cartItems.map((item) => (
              <div className="product-card cart-card" key={item.id}>
                <button
                  type="button"
                  className="cart-delete-btn"
                  onClick={() => remove(item.id)}
                  aria-label="Remove from cart"
                >
                  <i className="fas fa-trash-alt" />
                </button>

                <img src={item.image} alt={item.name} />
                <div className="product-info">
                  <h4>{item.name}</h4>
                  <p className="product-price">
                    {typeof item.price === 'number' ? `R${item.price}` : item.price}
                  </p>

                  <div className="cart-qty-row">
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => decrement(item.id)}
                      aria-label="Decrease quantity"
                    >
                      <i className="fas fa-minus" />
                    </button>
                    <span className="qty-value">{item.qty || 1}</span>
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => increment(item.id)}
                      aria-label="Increase quantity"
                    >
                      <i className="fas fa-plus" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="cart-summary">
            <div className="cart-summary-row">
              <span>Total</span>
              <strong>R{total.toFixed(2)}</strong>
            </div>
            <button
              type="button"
              className="cart-checkout-btn"
              onClick={() => navigate('/checkout')}
            >
              Continue to checkout
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default Cart;
