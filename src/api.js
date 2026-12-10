const TOKEN_STORAGE_KEY = 'taskflow_jwt';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in private browsing
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...options,
    credentials: 'include',
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  health: () => request('/api/health'),
  auth: {
    me: () => request('/api/auth/me'),
    login: (payload) =>
      request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
    register: (payload) =>
      request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
    demo: () => request('/api/auth/demo', { method: 'POST' }),
    logout: () => request('/api/auth/logout', { method: 'POST' }),
  },
  tasks: {
    list: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v && v !== 'all') qs.set(k, v);
      });
      const query = qs.toString();
      return request(`/api/tasks${query ? `?${query}` : ''}`);
    },
    create: (payload) =>
      request('/api/tasks', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id, payload) =>
      request(`/api/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    remove: (id) => request(`/api/tasks/${id}`, { method: 'DELETE' }),
  },
};

export function createWebSocketUrl() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const token = getStoredToken();
  const query = token ? `?token=${encodeURIComponent(token)}` : '';
  return `${protocol}//${window.location.host}/ws${query}`;
}
