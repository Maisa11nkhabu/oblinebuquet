import { useEffect, useState } from 'react';
import { apiRequest } from './api';
import './Commerce.css';

function Notifications() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await apiRequest('/api/notifications');
        setItems(data);
      } catch (_error) {
        setItems([]);
      }
    };
    load();
  }, []);

  return (
    <div className="commerce-page">
      <div className="commerce-card">
        <h2>Notifications</h2>
        <p>Email and WhatsApp notification logs for recent customer actions.</p>
        {items.length === 0 && <p>No notifications yet.</p>}
        {items.map((item) => (
          <div key={item._id} className="tracking-result">
            <p>
              <strong>{item.type}</strong> to {item.recipient}
            </p>
            <p>{item.message}</p>
            <p>Status: {item.status}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Notifications;
