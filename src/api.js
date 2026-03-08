const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
const AUTH_TOKEN_KEY = 'authToken';

export async function apiRequest(path, options = {}) {
  let authToken = null;
  try {
    authToken = localStorage.getItem(AUTH_TOKEN_KEY);
  } catch (_error) {
    // ignore
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch (_error) {
    const error = new Error(
      'Could not reach the server. Please start the backend, or continue in local mode.'
    );
    error.code = 'NETWORK_ERROR';
    throw error;
  }

  if (!response.ok) {
    let message = 'Request failed.';
    try {
      const data = await response.json();
      if (data?.error) {
        message = data.error;
      }
    } catch (_error) {
      // keep default message
    }
    throw new Error(message);
  }

  return response.json();
}
