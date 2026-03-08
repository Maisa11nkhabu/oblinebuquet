const CURRENT_USER_KEY = 'currentUser';
const USERS_KEY = 'appUsers';
const ANALYTICS_KEY = 'analyticsEvents';
const AUTH_TOKEN_KEY = 'authToken';

export const CART_KEY = 'cartItems';
export const WISHLIST_KEY = 'wishlistItems';
export const LOCAL_ORDERS_KEY = 'localOrders';
export const SESSION_TOKEN_KEY = AUTH_TOKEN_KEY;

export function readJson(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (_error) {
    return fallback;
  }
}

export function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (_error) {
    // ignore storage failures
  }
}

export function getCurrentUser() {
  return readJson(CURRENT_USER_KEY, null);
}

export function getAuthToken() {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch (_error) {
    return null;
  }
}

export function setSession({ user, token }) {
  if (user) {
    writeJson(CURRENT_USER_KEY, user);
  }
  if (token) {
    try {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    } catch (_error) {
      // ignore
    }
  }
}

export function registerUser({ name, email, password }) {
  const users = readJson(USERS_KEY, []);
  if (users.some((entry) => entry.email.toLowerCase() === email.toLowerCase())) {
    throw new Error('An account with this email already exists.');
  }

  const user = {
    id: `usr-${Date.now()}`,
    name,
    email,
    password,
    createdAt: new Date().toISOString(),
    savedAddresses: [],
  };
  writeJson(USERS_KEY, [...users, user]);
  writeJson(CURRENT_USER_KEY, user);
  return user;
}

export function loginUser({ email, password }) {
  const users = readJson(USERS_KEY, []);
  const user = users.find(
    (entry) => entry.email.toLowerCase() === email.toLowerCase() && entry.password === password
  );
  if (!user) {
    throw new Error('Invalid email or password.');
  }
  writeJson(CURRENT_USER_KEY, user);
  return user;
}

export function logoutUser() {
  localStorage.removeItem(CURRENT_USER_KEY);
  localStorage.removeItem(AUTH_TOKEN_KEY);
}

export function updateSavedAddress(address) {
  const current = getCurrentUser();
  if (!current) return;
  const users = readJson(USERS_KEY, []);
  const nextUsers = users.map((entry) => {
    if (entry.id !== current.id) return entry;
    const savedAddresses = [address, ...(entry.savedAddresses || []).filter((a) => a !== address)];
    return { ...entry, savedAddresses: savedAddresses.slice(0, 5) };
  });
  writeJson(USERS_KEY, nextUsers);
  const nextCurrent = nextUsers.find((entry) => entry.id === current.id) || current;
  writeJson(CURRENT_USER_KEY, nextCurrent);
}

export function trackEvent(type, payload = {}) {
  const events = readJson(ANALYTICS_KEY, []);
  events.push({
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    payload,
    at: new Date().toISOString(),
  });
  writeJson(ANALYTICS_KEY, events.slice(-500));
}

export function getAnalyticsSummary() {
  const events = readJson(ANALYTICS_KEY, []);
  const summary = events.reduce(
    (acc, event) => {
      acc[event.type] = (acc[event.type] || 0) + 1;
      return acc;
    },
    { events: events.length }
  );
  return summary;
}
