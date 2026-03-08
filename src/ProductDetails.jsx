import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PRODUCTS } from './data/products';
import { CART_KEY, WISHLIST_KEY, readJson, trackEvent, writeJson } from './lib/appState';
import './Products.css';

function ProductDetails() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const product = useMemo(() => PRODUCTS.find((entry) => entry.id === productId), [productId]);
  const [imageIndex, setImageIndex] = useState(0);

  if (!product) {
    return (
      <div className="products-page">
        <p>Product not found.</p>
        <button type="button" className="view-cart-btn" onClick={() => navigate('/Products')}>
          Back to products
        </button>
      </div>
    );
  }

  const addToWishlist = () => {
    const existing = readJson(WISHLIST_KEY, []);
    const payload = { ...product, image: product.images[0] };
    if (!existing.some((entry) => entry.id === product.id)) {
      writeJson(WISHLIST_KEY, [...existing, payload]);
    }
    trackEvent('wishlist_add', { productId: product.id, detailPage: true });
  };

  const addToCart = () => {
    const existing = readJson(CART_KEY, []);
    const found = existing.find((entry) => entry.id === product.id);
    const updated = found
      ? existing.map((entry) =>
          entry.id === product.id ? { ...entry, qty: (entry.qty || 1) + 1 } : entry
        )
      : [...existing, { ...product, image: product.images[0], qty: 1 }];
    writeJson(CART_KEY, updated);
    trackEvent('cart_add', { productId: product.id, detailPage: true });
    navigate('/cart');
  };

  const related = PRODUCTS.filter(
    (item) => item.category === product.category && item.id !== product.id
  ).slice(0, 3);

  return (
    <div className="products-page">
      <section className="product-detail">
        <div className="product-detail-image-wrap">
          <img src={product.images[imageIndex]} alt={product.name} className="product-detail-image" />
          <div className="product-detail-thumbs">
            {product.images.map((src, idx) => (
              <button
                key={src}
                type="button"
                className={`thumb-btn ${idx === imageIndex ? 'thumb-btn-active' : ''}`}
                onClick={() => setImageIndex(idx)}
              >
                <img src={src} alt={`${product.name} ${idx + 1}`} />
              </button>
            ))}
          </div>
        </div>
        <div className="product-detail-info">
          <p className="product-badge">{product.category}</p>
          <h2>{product.name}</h2>
          <p className="product-price">R{product.price}</p>
          <p>{product.description}</p>
          <p>Occasion: {product.occasion}</p>
          <p>Color: {product.color}</p>
          <p>Stock: {product.stock}</p>
          <div className="product-detail-actions">
            <button type="button" className="product-outline-btn" onClick={addToWishlist}>
              Add to wishlist
            </button>
            <button type="button" className="add-to-cart-btn" onClick={addToCart}>
              Add to cart
            </button>
          </div>
        </div>
      </section>

      <section className="related-products">
        <h3>Related products</h3>
        <div className="product-scroll">
          {related.map((item) => (
            <div key={item.id} className="product-card">
              <img src={item.images[0]} alt={item.name} />
              <div className="product-info">
                <h4>{item.name}</h4>
                <p className="product-price">R{item.price}</p>
                <button
                  type="button"
                  className="product-outline-btn"
                  onClick={() => navigate(`/products/${item.id}`)}
                >
                  View details
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default ProductDetails;
