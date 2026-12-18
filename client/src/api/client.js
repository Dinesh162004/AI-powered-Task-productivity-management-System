const API_BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'taskflow_auth_token';

let onUnauthorizedCallback = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorizedCallback = handler;
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError('Network error: Unable to reach the server.', 0);
  }

  const contentType = response.headers.get('content-type') || '';
  const body = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    if (response.status === 401 && onUnauthorizedCallback && !path.startsWith('/auth/login') && !path.startsWith('/auth/register')) {
      onUnauthorizedCallback();
    }
    const detailMsg = Array.isArray(body?.details) && body.details.length > 0
      ? body.details.map((d) => d.message).join(' • ')
      : null;
    throw new ApiError(detailMsg || body?.message || 'Request failed', response.status, body?.details || null);
  }

  return body;
}

