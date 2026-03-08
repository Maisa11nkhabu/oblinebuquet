import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PRODUCTS } from './data/products';
import { CART_KEY, WISHLIST_KEY, readJson, trackEvent, writeJson } from './lib/appState';
import './Products.css';

function Products() {
  const navigate = useNavigate();
  const [previewImage, setPreviewImage] = useState(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [search, setSearch] = useState('');
  const [occasion, setOccasion] = useState('All');
  const [priceFilter, setPriceFilter] = useState('All');

  const occasions = useMemo(
    () => ['All', ...Array.from(new Set(PRODUCTS.map((item) => item.occasion)))],
    []
  );

  const filteredProducts = useMemo(() => {
    return PRODUCTS.filter((item) => {
      const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
      const matchOccasion = occasion === 'All' || item.occasion === occasion;
      const matchPrice =
        priceFilter === 'All' ||
        (priceFilter === 'Under500' && item.price < 500) ||
        (priceFilter === '500to600' && item.price >= 500 && item.price <= 600) ||
        (priceFilter === 'Above600' && item.price > 600);

      return matchSearch && matchOccasion && matchPrice;
    });
  }, [search, occasion, priceFilter]);

  const visibleProducts = filteredProducts.slice(pageIndex, pageIndex + 3);
  const canLeft = pageIndex > 0;
  const canRight = pageIndex + 3 < filteredProducts.length;

  const addToWishlist = (item) => {
    const payload = { ...item, image: item.images?.[0] || item.image };
    const existing = readJson(WISHLIST_KEY, []);
    if (existing.some((entry) => entry.id === payload.id)) return;
    writeJson(WISHLIST_KEY, [...existing, payload]);
    trackEvent('wishlist_add', { productId: item.id });
  };

  const addToCart = (item) => {
    const payload = { ...item, image: item.images?.[0] || item.image };
    const existing = readJson(CART_KEY, []);
    const found = existing.find((entry) => entry.id === payload.id);
    const updated = found
      ? existing.map((entry) =>
          entry.id === payload.id ? { ...entry, qty: (entry.qty || 1) + 1 } : entry
        )
      : [...existing, { ...payload, qty: 1 }];

    writeJson(CART_KEY, updated);
    trackEvent('cart_add', { productId: item.id });
    navigate('/cart');
  };

  const onOpenDetails = (product) => {
    trackEvent('product_view', { productId: product.id });
    navigate(`/products/${product.id}`);
  };

  return (
    <div className="products-page">
      <div className="products-header-box">
        <h2>Explore Our Collection</h2>
        <p>Search and filter products by occasion and budget, then browse 3 at a time.</p>
        <div className="products-header-actions">
          <button type="button" className="view-cart-btn" onClick={() => navigate('/cart')}>
            View cart
          </button>
        </div>
      </div>

      <div className="products-filters">
        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPageIndex(0);
          }}
        />
        <select
          value={occasion}
          onChange={(event) => {
            setOccasion(event.target.value);
            setPageIndex(0);
          }}
        >
          {occasions.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          value={priceFilter}
          onChange={(event) => {
            setPriceFilter(event.target.value);
            setPageIndex(0);
          }}
        >
          <option value="All">All prices</option>
          <option value="Under500">Under R500</option>
          <option value="500to600">R500 - R600</option>
          <option value="Above600">Above R600</option>
        </select>
      </div>

      <div className="product-box">
        <div className="product-scroll-wrapper">
          <button
            type="button"
            className="scroll-btn scroll-btn-left"
            onClick={() => setPageIndex((prev) => Math.max(prev - 1, 0))}
            disabled={!canLeft}
            aria-label="Previous products"
          >
            <i className="fas fa-chevron-left" />
          </button>

          <div className="product-scroll">
            {visibleProducts.length === 0 && <p className="products-empty">No products found.</p>}
            {visibleProducts.map((product) => (
              <div className="product-card" key={product.id}>
                <button
                  type="button"
                  className="wishlist-heart-btn"
                  onClick={() => addToWishlist(product)}
                  aria-label="Add to wishlist"
                >
                  <i className="far fa-heart" />
                </button>
                <img
                  src={product.images[0]}
                  alt={product.name}
                  onClick={() => setPreviewImage({ image: product.images[0], name: product.name })}
                />
                <div className="product-info">
                  <h4>{product.name}</h4>
                  <p className="product-price">R{product.price}</p>
                  <button
                    type="button"
                    className="product-outline-btn"
                    onClick={() => onOpenDetails(product)}
                  >
                    View details
                  </button>
                  <button
                    type="button"
                    className="add-to-cart-btn"
                    onClick={() => addToCart(product)}
                  >
                    Add to cart
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="scroll-btn scroll-btn-right"
            onClick={() =>
              setPageIndex((prev) => Math.min(prev + 1, Math.max(filteredProducts.length - 3, 0)))
            }
            disabled={!canRight}
            aria-label="Next products"
          >
            <i className="fas fa-chevron-right" />
          </button>
        </div>
      </div>

      {previewImage && (
        <div className="image-modal-backdrop" onClick={() => setPreviewImage(null)}>
          <div className="image-modal" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              className="image-modal-close"
              onClick={() => setPreviewImage(null)}
              aria-label="Close preview"
            >
              <i className="fas fa-times" />
            </button>
            <img src={previewImage.image} alt={previewImage.name} />
            <h4>{previewImage.name}</h4>
          </div>
        </div>
      )}
    </div>
  );
}

export default Products;
