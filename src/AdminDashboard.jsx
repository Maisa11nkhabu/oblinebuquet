import { useEffect, useState } from 'react';
import { apiRequest } from './api';
import { PRODUCTS } from './data/products';
import { getAnalyticsSummary } from './lib/appState';
import './Commerce.css';

function AdminDashboard() {
  const [orders, setOrders] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [serverSummary, setServerSummary] = useState(null);
  const [error, setError] = useState('');
  const analytics = getAnalyticsSummary();

  useEffect(() => {
    const load = async () => {
      try {
        const [ordersData, reviewsData, notificationsData, summaryData] = await Promise.all([
          apiRequest('/api/admin/orders'),
          apiRequest('/api/reviews'),
          apiRequest('/api/notifications'),
          apiRequest('/api/analytics/summary'),
        ]);
        setOrders(ordersData);
        setReviews(reviewsData);
        setNotifications(notificationsData);
        setServerSummary(summaryData);
      } catch (_error) {
        setError('Admin data is in local mode. Start the backend for live data.');
      }
    };
    load();
  }, []);

  return (
    <div className="commerce-page">
      <div className="commerce-grid">
        <section className="commerce-card">
          <h2>Admin dashboard</h2>
          {error && <p className="commerce-note">{error}</p>}
          <p>Total catalog products: {PRODUCTS.length}</p>
          <p>Orders: {orders.length}</p>
          <p>Reviews: {reviews.length}</p>
          <p>Notifications: {notifications.length}</p>
          {serverSummary && (
            <>
              <p>DB orders: {serverSummary.ordersCount}</p>
              <p>DB reviews: {serverSummary.reviewsCount}</p>
            </>
          )}
        </section>

        <section className="commerce-card">
          <h3>Analytics summary</h3>
          {Object.keys(analytics).map((key) => (
            <p key={key}>
              <strong>{key}</strong>: {analytics[key]}
            </p>
          ))}
        </section>
      </div>
    </div>
  );
}

export default AdminDashboard;
