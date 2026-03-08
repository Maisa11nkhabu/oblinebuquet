import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiRequest } from './api';
import './Commerce.css';

const LOCAL_ORDERS_KEY = 'localOrders';

function formatDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString();
}

function OrderTracking() {
  const [searchParams] = useSearchParams();
  const [orderId, setOrderId] = useState(searchParams.get('orderId') || '');
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const getLocalOrder = useCallback((id) => {
    try {
      const stored = localStorage.getItem(LOCAL_ORDERS_KEY);
      const orders = stored ? JSON.parse(stored) : [];
      return orders.find((item) => item._id === id) || null;
    } catch (_error) {
      return null;
    }
  }, []);

  const fetchOrder = useCallback(async (id) => {
    if (!id) return;
    setLoading(true);
    setError('');

    const localOrder = getLocalOrder(id);
    if (localOrder) {
      setOrder(localOrder);
      setLoading(false);
      return;
    }

    try {
      const data = await apiRequest(`/api/orders/${id}`);
      setOrder(data);
    } catch (apiError) {
      setOrder(null);
      setError(apiError.message || 'Could not find order.');
    } finally {
      setLoading(false);
    }
  }, [getLocalOrder]);

  useEffect(() => {
    if (searchParams.get('orderId')) {
      fetchOrder(searchParams.get('orderId'));
    }
  }, [searchParams, fetchOrder]);

  const onSubmit = (event) => {
    event.preventDefault();
    fetchOrder(orderId.trim());
  };

  return (
    <div className="commerce-page">
      <div className="commerce-card">
        <h2>Track your order</h2>

        <form className="commerce-form inline-form" onSubmit={onSubmit}>
          <input
            placeholder="Enter order ID"
            value={orderId}
            onChange={(event) => setOrderId(event.target.value)}
            required
          />
          <button className="commerce-btn" type="submit" disabled={loading}>
            {loading ? 'Checking...' : 'Track'}
          </button>
        </form>

        {error && <p className="commerce-error">{error}</p>}

        {order && (
          <div className="tracking-result">
            <p>
              <strong>Order ID:</strong> {order._id}
            </p>
            <p>
              <strong>Status:</strong> {order.status}
            </p>
            <p>
              <strong>Placed:</strong> {formatDate(order.createdAt)}
            </p>
            <p>
              <strong>Total:</strong> R{Number(order.total || 0).toFixed(2)}
            </p>
            {order.deliveryDate && (
              <p>
                <strong>Delivery:</strong> {order.deliveryDate} ({order.deliverySlot || 'N/A'})
              </p>
            )}
            {order.paymentMethod && (
              <p>
                <strong>Payment:</strong> {String(order.paymentMethod).toUpperCase()}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default OrderTracking;
