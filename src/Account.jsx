import { useMemo } from 'react';
import { getCurrentUser, LOCAL_ORDERS_KEY, readJson } from './lib/appState';
import './Commerce.css';

function Account() {
  const user = getCurrentUser();
  const orders = readJson(LOCAL_ORDERS_KEY, []);
  const userOrders = useMemo(
    () => orders.filter((entry) => user && entry.email?.toLowerCase() === user.email.toLowerCase()),
    [orders, user]
  );

  if (!user) {
    return (
      <div className="commerce-page">
        <div className="commerce-card">
          <h2>Account</h2>
          <p>Please login to view your account.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="commerce-page">
      <div className="commerce-card">
        <h2>{user.name || 'Customer account'}</h2>
        <p>Email: {user.email}</p>
        <p>Saved addresses: {(user.savedAddresses || []).length}</p>

        <h3>Order history</h3>
        {userOrders.length === 0 && <p>No orders yet.</p>}
        {userOrders.map((order) => (
          <div key={order._id} className="tracking-result">
            <p>
              <strong>Order:</strong> {order._id}
            </p>
            <p>
              <strong>Total:</strong> R{Number(order.total || 0).toFixed(2)}
            </p>
            <p>
              <strong>Status:</strong> {order.status}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Account;
