import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Wishlist.css';
import './Products.css';

const WISHLIST_KEY = 'wishlistItems';

function Wishlist() {
  const navigate = useNavigate();
  const [wishlistItems, setWishlistItems] = useState([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(WISHLIST_KEY);
      if (stored) {
        setWishlistItems(JSON.parse(stored));
      }
    } catch (e) {
      setWishlistItems([]);
    }
  }, []);

  const hasItems = wishlistItems.length > 0;

  const removeFromWishlist = (id) => {
    setWishlistItems((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      try {
        localStorage.setItem(WISHLIST_KEY, JSON.stringify(updated));
      } catch (e) {
        // ignore storage errors
      }
      return updated;
    });
  };

  return (
    <div className="wishlist-page">
      <div className="wishlist-header">
        <h2>Your wishlist</h2>
        <p>
          Keep all your favourite bouquets in one place so you can come back and order when the
          moment is right.
        </p>
      </div>

      {!hasItems && (
        <div className="wishlist-empty">
          <div className="wishlist-empty-icon">
            <i className="far fa-heart" />
          </div>
          <h3>No favourites yet</h3>
          <p>
            When you fall in love with a bouquet, add it to your wishlist. It will appear here so
            you can compare and decide later.
          </p>
          <button
            type="button"
            className="wishlist-cta-btn"
            onClick={() => navigate('/Products')}
          >
            Browse products
          </button>
        </div>
      )}

      {hasItems && (
        <div className="wishlist-grid">
          {wishlistItems.map((item) => (
            <div className="product-card" key={item.id}>
              <button
                type="button"
                className="wishlist-delete-btn"
                onClick={() => removeFromWishlist(item.id)}
                aria-label="Remove from wishlist"
              >
                <i className="fas fa-trash-alt" />
              </button>
              <img src={item.image} alt={item.name} />
              <div className="product-info">
                <h4>{item.name}</h4>
                {item.price && (
                  <p className="product-price">
                    {typeof item.price === 'number' ? `R${item.price}` : item.price}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Wishlist;
