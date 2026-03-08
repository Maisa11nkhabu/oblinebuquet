import { BrowserRouter as Router, Route, Routes, useNavigate } from 'react-router-dom';
import './App.css';
import About from './About';
import Account from './Account';
import AdminDashboard from './AdminDashboard';
import Auth from './Auth';
import Cart from './Cart';
import Checkout from './Checkout';
import FloatingNav from './FloatingNav';
import Notifications from './Notifications';
import OrderTracking from './OrderTracking';
import ProductDetails from './ProductDetails';
import Products from './Products';
import Reviews from './Reviews';
import Wishlist from './Wishlist';

function Home() {
  const navigate = useNavigate();
  return (
    <>
      <div className="container">
        <div className="box">
          <img src="/images/Img1.JPG" alt="Featured 1" />
        </div>
        <div className="box">
          <img src="/images/Img2.JPG" alt="Featured 2" />
        </div>
        <div className="box">
          <img src="/images/Img3.JPG" alt="Featured 3" />
        </div>
      </div>
      <div className="hero-cta">
        <button className="btn1" onClick={() => navigate('/Products')}>
          Shop now
        </button>
      </div>
    </>
  );
}

function App() {
  return (
    <Router>
      <div className="App">
        <FloatingNav />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/Products" element={<Products />} />
          <Route path="/products/:productId" element={<ProductDetails />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/track-order" element={<OrderTracking />} />
          <Route path="/about" element={<About />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/account" element={<Account />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/admin" element={<AdminDashboard />} />
        </Routes>
        <footer>
          <div className="footer-content">
            <div className="footer-brand">
              <h3>OnlineBouquet</h3>
              <p>Beautiful, handcrafted collections delivered fresh and on time.</p>
            </div>
            <div className="footer-links">
              <h4>Explore</h4>
              <ul>
                <li>Occasion collections</li>
                <li>Delivery time slots</li>
                <li>Custom packages</li>
              </ul>
            </div>
            <div className="footer-contact">
              <h4>Get in touch</h4>
              <p>Email: Annankhabu@gmail.com</p>
              <p>Phone: 073 379 5400</p>
              <div className="footer-social">
                <a href="https://instagram.com" aria-label="Instagram" target="_blank" rel="noreferrer">
                  <i className="fab fa-instagram" />
                </a>
                <a href="https://facebook.com" aria-label="Facebook" target="_blank" rel="noreferrer">
                  <i className="fab fa-facebook-f" />
                </a>
                <a href="https://x.com" aria-label="X" target="_blank" rel="noreferrer">
                  <i className="fab fa-x-twitter" />
                </a>
                <a href="https://pinterest.com" aria-label="Pinterest" target="_blank" rel="noreferrer">
                  <i className="fab fa-pinterest-p" />
                </a>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <small>© {new Date().getFullYear()} OnlineBouquet. All rights reserved.</small>
          </div>
        </footer>
      </div>
    </Router>
  );
}

export default App;
