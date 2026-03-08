import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from './api';
import { setSession } from './lib/appState';
import './Commerce.css';

function Auth() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      if (mode === 'login') {
        const data = await apiRequest('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: form.email, password: form.password }),
        });
        setSession({ user: data.user, token: data.token });
      } else {
        const data = await apiRequest('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name: form.name, email: form.email, password: form.password }),
        });
        setSession({ user: data.user, token: data.token });
      }
      navigate('/account');
    } catch (submitError) {
      setError(submitError.message || 'Authentication failed.');
    }
  };

  return (
    <div className="commerce-page">
      <div className="commerce-card">
        <h2>{mode === 'login' ? 'Login' : 'Create account'}</h2>
        <form className="commerce-form" onSubmit={onSubmit}>
          {mode === 'register' && (
            <input name="name" placeholder="Full name" value={form.name} onChange={onChange} required />
          )}
          <input type="email" name="email" placeholder="Email" value={form.email} onChange={onChange} required />
          <input type="password" name="password" placeholder="Password" value={form.password} onChange={onChange} required />
          {error && <p className="commerce-error">{error}</p>}
          <button type="submit" className="commerce-btn">
            {mode === 'login' ? 'Login' : 'Register'}
          </button>
        </form>
        <button
          type="button"
          className="product-outline-btn"
          onClick={() => setMode((prev) => (prev === 'login' ? 'register' : 'login'))}
        >
          {mode === 'login' ? 'Need an account? Register' : 'Already have an account? Login'}
        </button>
      </div>
    </div>
  );
}

export default Auth;
