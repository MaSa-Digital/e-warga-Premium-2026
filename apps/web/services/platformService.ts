const API_URL = import.meta.env.DEV ? '/api' : (import.meta.env.VITE_API_URL || '/api');

async function publicRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || response.statusText);
  return body as T;
}

export const platformService = {
  getSite: () => publicRequest<any>('/public/site'),
  getPlans: () => publicRequest<any[]>('/public/packages'),
  getPackages: () => publicRequest<any[]>('/public/packages'),
  lookupTenant: (slug: string) => publicRequest<any>(`/auth/tenant/${encodeURIComponent(slug)}`),
  registerTenant: (payload: Record<string, unknown>) =>
    publicRequest<any>('/tenants/register', { method: 'POST', body: JSON.stringify(payload) }),
  getPayment: (orderId: string) => publicRequest<any>(`/payments/${orderId}`),
  simulatePayment: (orderId: string) =>
    publicRequest<any>(`/payments/${orderId}/simulate`, { method: 'POST' }),
};
