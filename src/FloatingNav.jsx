import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getCurrentUser, logoutUser } from './lib/appState';

function FloatingNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = getCurrentUser();

  const items = useMemo(() => {
    const base = [
      { label: 'Home', path: '/' },
      { label: 'Products', path: '/Products' },
      { label: 'Wishlist', path: '/wishlist' },
      { label: 'Cart', path: '/cart' },
      { label: 'Reviews', path: '/reviews' },
      { label: 'Track', path: '/track-order' },
      { label: 'About', path: '/about' },
    ];

    if (user) {
      base.push({ label: 'Account', path: '/account' });
      base.push({ label: 'Alerts', path: '/notifications' });
      if (user.email?.toLowerCase() === 'admin@onlinebouquet.com') {
        base.push({ label: 'Admin', path: '/admin' });
      }
    } else {
      base.push({ label: 'Login', path: '/auth' });
    }

    return base;
  }, [user]);

  return (
    <header className="nav-wrapper">
      <div className="nav-card">
        <div className="nav-brand">
          <h2>OnlineBouquet</h2>
        </div>
        <nav className="nav-links">
          {items.map((item) => {
            const isActive =
              item.path === '/'
                ? location.pathname === '/'
                : location.pathname.toLowerCase().startsWith(item.path.toLowerCase());

            return (
              <button
                key={item.path}
                type="button"
                className={`nav-link ${isActive ? 'nav-link-active' : ''}`}
                onClick={() => navigate(item.path)}
              >
                {item.label}
              </button>
            );
          })}
          {user && (
            <button
              type="button"
              className="nav-link"
              onClick={() => {
                logoutUser();
                navigate('/auth');
              }}
            >
              Logout
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}

export default FloatingNav;
