import { Tenant, Plan, PlatformAdmin, PlatformAuditLog, MenuPermission } from '../types';

const API_URL = import.meta.env.DEV ? '/api' : (import.meta.env.VITE_API_URL || '/api');
const TOKEN_KEY = 'superadmin_token';

function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const response = await fetch(`${API_URL}/superadmin${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || response.statusText);
  return body as T;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export const superadminService = {
  getToken,
  setToken,

  login: async (username: string, password: string) => {
    const result = await request<{ token: string; admin: PlatformAdmin }>('/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    setToken(result.token);
    return result;
  },

  getMe: () => request<{ admin: PlatformAdmin }>('/me'),

  getTenants: (params: { search?: string; status?: string; page?: number; pageSize?: number } = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.status) query.set('status', params.status);
    if (params.page) query.set('page', String(params.page));
    if (params.pageSize) query.set('pageSize', String(params.pageSize));
    const qs = query.toString();
    return request<Paginated<Tenant>>(`/tenants${qs ? `?${qs}` : ''}`);
  },

  getTenant: (id: string) =>
    request<{ tenant: Tenant; plan: Plan | null; orders: any[]; userCount: number; residentCount: number }>(
      `/tenants/${encodeURIComponent(id)}`
    ),

  updateTenant: (id: string, patch: { status?: string; planId?: string; paidUntil?: string | null }) =>
    request<{ tenant: Tenant }>(`/tenants/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  getTenantActivityLogs: (id: string, params: { page?: number; pageSize?: number } = {}) => {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.pageSize) query.set('pageSize', String(params.pageSize));
    const qs = query.toString();
    return request<Paginated<any>>(`/tenants/${encodeURIComponent(id)}/activity-logs${qs ? `?${qs}` : ''}`);
  },

  getPlans: () => request<{ items: Plan[] }>('/plans'),

  createPlan: (payload: Partial<Plan>) =>
    request<{ plan: Plan }>('/plans', { method: 'POST', body: JSON.stringify(payload) }),

  updatePlan: (id: string, payload: Partial<Plan>) =>
    request<{ plan: Plan }>(`/plans/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getMenuPermissions: () => request<{ items: MenuPermission[] }>('/menu-permissions'),

  updateMenuPermission: (key: string, payload: Partial<Pick<MenuPermission, 'name' | 'description' | 'category' | 'sortOrder'>>) =>
    request<{ item: MenuPermission }>(`/menu-permissions/${encodeURIComponent(key)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  reorderMenuPermissions: (order: string[]) =>
    request<{ items: MenuPermission[] }>('/menu-permissions/reorder', {
      method: 'PATCH',
      body: JSON.stringify({ order }),
    }),

  renameMenuCategory: (oldName: string, newName: string) =>
    request<{ items: MenuPermission[] }>(`/menu-categories/${encodeURIComponent(oldName)}`, {
      method: 'PATCH',
      body: JSON.stringify({ name: newName }),
    }),

  getAuditLogs: (params: { action?: string; targetType?: string; page?: number; pageSize?: number } = {}) => {
    const query = new URLSearchParams();
    if (params.action) query.set('action', params.action);
    if (params.targetType) query.set('targetType', params.targetType);
    if (params.page) query.set('page', String(params.page));
    if (params.pageSize) query.set('pageSize', String(params.pageSize));
    const qs = query.toString();
    return request<Paginated<PlatformAuditLog>>(`/audit-logs${qs ? `?${qs}` : ''}`);
  },
};
