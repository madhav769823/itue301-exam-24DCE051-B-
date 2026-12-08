// One small helper so every page calls the API the same way.
const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export async function apiFetch(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || 'Request failed');
    err.status = res.status; // pages check err.status === 401
    throw err;
  }
  return data;
}
