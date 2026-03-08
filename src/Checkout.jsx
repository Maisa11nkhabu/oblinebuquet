import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from './api';
import { GIFT_CARDS, PROMO_CODES } from './data/products';
import {
  CART_KEY,
  LOCAL_ORDERS_KEY,
  readJson,
  trackEvent,
  updateSavedAddress,
  writeJson,
} from './lib/appState';
import './Commerce.css';

function normalizePrice(price) {
  if (typeof price === 'number') return price;
  if (!price) return 0;
  const match = String(price).match(/(\d+(\.\d+)?)/);
  return match ? Number(match[1]) : 0;
}

function Checkout() {
  const navigate = useNavigate();
  const [cartItems, setCartItems] = useState(() => readJson(CART_KEY, []));
  const [promoInput, setPromoInput] = useState('');
  const [giftInput, setGiftInput] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [giftCardCode, setGiftCardCode] = useState('');
  const [form, setForm] = useState({
    customerName: '',
    email: '',
    phone: '',
    address: '',
    deliveryDate: '',
    deliverySlot: '09:00 - 12:00',
    paymentMethod: 'card',
    cardName: '',
    cardNumber: '',
    expiry: '',
    cvv: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const subtotal = useMemo(
    () =>
      cartItems.reduce((sum, item) => {
        const price = normalizePrice(item.price);
        return sum + price * (item.qty || 1);
      }, 0),
    [cartItems]
  );
  const deliveryFee = subtotal > 800 ? 0 : 80;
  const promoDiscount = subtotal * (PROMO_CODES[promoCode] || 0);
  const giftValue = GIFT_CARDS[giftCardCode] || 0;
  const total = Math.max(0, subtotal + deliveryFee - promoDiscount - giftValue);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const validatePayment = () => {
    if (form.paymentMethod !== 'card') return '';
    if (!form.cardName.trim()) return 'Card holder name is required.';
    if (!/^\d{12,19}$/.test(form.cardNumber.replace(/\s+/g, ''))) {
      return 'Enter a valid card number.';
    }
    if (!/^\d{2}\/\d{2}$/.test(form.expiry.trim())) return 'Use expiry format MM/YY.';
    if (!/^\d{3,4}$/.test(form.cvv.trim())) return 'Enter a valid CVV.';
    return '';
  };

  const createLocalOrder = () => {
    const localOrder = {
      _id: `LOCAL-${Date.now()}`,
      customerName: form.customerName,
      email: form.email,
      phone: form.phone,
      address: form.address,
      deliveryDate: form.deliveryDate,
      deliverySlot: form.deliverySlot,
      paymentMethod: form.paymentMethod,
      promoCode,
      giftCardCode,
      subtotal,
      deliveryFee,
      total,
      items: cartItems.map((item) => ({
        ...item,
        price: normalizePrice(item.price),
      })),
      status: 'Placed',
      createdAt: new Date().toISOString(),
      localOnly: true,
    };

    const existing = readJson(LOCAL_ORDERS_KEY, []);
    writeJson(LOCAL_ORDERS_KEY, [localOrder, ...existing]);
    return localOrder;
  };

  const applyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!PROMO_CODES[code]) {
      setError('Invalid promo code.');
      return;
    }
    setPromoCode(code);
    setError('');
    setNotice(`Promo code ${code} applied.`);
  };

  const applyGiftCard = () => {
    const code = giftInput.trim().toUpperCase();
    if (!GIFT_CARDS[code]) {
      setError('Invalid gift card code.');
      return;
    }
    setGiftCardCode(code);
    setError('');
    setNotice(`Gift card ${code} applied.`);
  };

  const initiateGatewayPayment = async () => {
    const payload = {
      amount: total,
      email: form.email,
      customerName: form.customerName,
    };
    const gateway = await apiRequest('/api/payments/initiate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return gateway;
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (cartItems.length === 0) {
      setError('Your cart is empty.');
      return;
    }
    if (!form.deliveryDate) {
      setError('Please choose a delivery date.');
      return;
    }

    const paymentError = validatePayment();
    if (paymentError) {
      setError(paymentError);
      return;
    }

    setLoading(true);
    setError('');
    setNotice('');

    try {
      if (form.paymentMethod === 'gateway') {
        const gateway = await initiateGatewayPayment();
        setNotice(`Gateway ready: ${gateway.provider}. You can continue to payment securely.`);
      }

      const order = await apiRequest('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName: form.customerName,
          email: form.email,
          phone: form.phone,
          address: form.address,
          deliveryDate: form.deliveryDate,
          deliverySlot: form.deliverySlot,
          paymentMethod: form.paymentMethod,
          promoCode,
          giftCardCode,
          subtotal,
          deliveryFee,
          total,
          items: cartItems,
        }),
      });

      updateSavedAddress(form.address);
      trackEvent('order_placed', { orderId: order.id, total });
      localStorage.removeItem(CART_KEY);
      setCartItems([]);
      navigate(`/track-order?orderId=${order.id}`);
    } catch (_apiError) {
      const localOrder = createLocalOrder();
      trackEvent('order_placed', { orderId: localOrder._id, total, offline: true });
      localStorage.removeItem(CART_KEY);
      setCartItems([]);
      navigate(`/track-order?orderId=${localOrder._id}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="commerce-page">
      <div className="commerce-card">
        <h2>Checkout</h2>
        <p>Delivery slot, payment method, promo and gift cards are available below.</p>

        {cartItems.length === 0 ? (
          <div className="commerce-empty">
            <p>Your cart is empty.</p>
            <button type="button" className="commerce-btn" onClick={() => navigate('/Products')}>
              Add products
            </button>
          </div>
        ) : (
          <>
            <ul className="checkout-list">
              {cartItems.map((item) => (
                <li key={item.id}>
                  <span>
                    {item.name} x {item.qty || 1}
                  </span>
                  <strong>R{(normalizePrice(item.price) * (item.qty || 1)).toFixed(2)}</strong>
                </li>
              ))}
            </ul>
            <div className="checkout-breakdown">
              <p>Subtotal: R{subtotal.toFixed(2)}</p>
              <p>Delivery: {deliveryFee === 0 ? 'Free' : `R${deliveryFee.toFixed(2)}`}</p>
              <p>Promo discount: -R{promoDiscount.toFixed(2)}</p>
              <p>Gift card: -R{giftValue.toFixed(2)}</p>
              <p className="checkout-total">Total: R{total.toFixed(2)}</p>
            </div>

            <form className="commerce-form" onSubmit={onSubmit}>
              <h3 className="checkout-section-title">Delivery details</h3>
              <input
                name="customerName"
                placeholder="Full name"
                value={form.customerName}
                onChange={onChange}
                required
              />
              <input
                type="email"
                name="email"
                placeholder="Email"
                value={form.email}
                onChange={onChange}
                required
              />
              <input
                name="phone"
                placeholder="Phone (optional)"
                value={form.phone}
                onChange={onChange}
              />
              <textarea
                name="address"
                placeholder="Delivery address"
                value={form.address}
                onChange={onChange}
                required
              />
              <div className="payment-card-grid">
                <input type="date" name="deliveryDate" value={form.deliveryDate} onChange={onChange} required />
                <select name="deliverySlot" value={form.deliverySlot} onChange={onChange}>
                  <option>09:00 - 12:00</option>
                  <option>12:00 - 15:00</option>
                  <option>15:00 - 18:00</option>
                </select>
              </div>

              <h3 className="checkout-section-title">Apply promotions</h3>
              <div className="code-row">
                <input
                  placeholder="Promo code (e.g. BLOOM10)"
                  value={promoInput}
                  onChange={(event) => setPromoInput(event.target.value)}
                />
                <button type="button" className="product-outline-btn" onClick={applyPromo}>
                  Apply
                </button>
              </div>
              <div className="code-row">
                <input
                  placeholder="Gift card (e.g. GIFT100)"
                  value={giftInput}
                  onChange={(event) => setGiftInput(event.target.value)}
                />
                <button type="button" className="product-outline-btn" onClick={applyGiftCard}>
                  Apply
                </button>
              </div>

              <h3 className="checkout-section-title">Payment method</h3>
              <div className="payment-method-row">
                {['card', 'eft', 'cod', 'gateway'].map((method) => (
                  <label className="payment-option" key={method}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={method}
                      checked={form.paymentMethod === method}
                      onChange={onChange}
                    />
                    {method === 'gateway' ? 'Secure gateway' : method.toUpperCase()}
                  </label>
                ))}
              </div>

              {form.paymentMethod === 'card' && (
                <div className="payment-card-grid">
                  <input
                    name="cardName"
                    placeholder="Card holder name"
                    value={form.cardName}
                    onChange={onChange}
                    required
                  />
                  <input
                    name="cardNumber"
                    placeholder="Card number"
                    value={form.cardNumber}
                    onChange={onChange}
                    inputMode="numeric"
                    required
                  />
                  <input name="expiry" placeholder="MM/YY" value={form.expiry} onChange={onChange} required />
                  <input name="cvv" placeholder="CVV" value={form.cvv} onChange={onChange} inputMode="numeric" required />
                </div>
              )}

              {form.paymentMethod === 'gateway' && (
                <p className="commerce-note">You will be redirected to a secure external gateway.</p>
              )}

              {error && <p className="commerce-error">{error}</p>}
              {notice && <p className="commerce-note">{notice}</p>}

              <button type="submit" className="commerce-btn" disabled={loading}>
                {loading ? 'Placing order...' : 'Place order'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default Checkout;
