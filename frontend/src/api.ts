import type { Client, ClientsResponse, DashboardSummary, RevenuePoint, User } from './types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const INITIAL_DEMO_CLIENTS: Client[] = [
  { id: 1, company: 'FinScale Labs', contact_name: 'Aarav Sharma', email: 'aarav@finscale.io', plan: 'Enterprise', status: 'Active', monthly_value: 4200 },
  { id: 2, company: 'Cartly Commerce', contact_name: 'Elena Rostova', email: 'elena@cartly.co', plan: 'Growth', status: 'Active', monthly_value: 1800 },
  { id: 3, company: 'PixelCraft Studio', contact_name: 'Marcus Chen', email: 'marcus@pixelcraft.dev', plan: 'Growth', status: 'Active', monthly_value: 1500 },
  { id: 4, company: 'NovaHealth AI', contact_name: 'Priya Nair', email: 'priya@novahealth.ai', plan: 'Enterprise', status: 'Onboarding', monthly_value: 3600 },
  { id: 5, company: 'CloudDock Ops', contact_name: 'Liam Patel', email: 'liam@clouddock.net', plan: 'Starter', status: 'Active', monthly_value: 650 },
  { id: 6, company: 'SwiftLogix', contact_name: 'Rohan Verma', email: 'rohan@swiftlogix.in', plan: 'Growth', status: 'Paused', monthly_value: 1200 },
  { id: 7, company: 'MetricFlow', contact_name: 'Hannah Kim', email: 'hannah@metricflow.io', plan: 'Enterprise', status: 'Active', monthly_value: 4800 },
  { id: 8, company: 'BrightEdu', contact_name: 'Kabir Mehta', email: 'kabir@brightedu.org', plan: 'Starter', status: 'Onboarding', monthly_value: 550 },
];

const DEMO_REVENUE: RevenuePoint[] = [
  { month_label: 'Jul', revenue: 9200 },
  { month_label: 'Aug', revenue: 11400 },
  { month_label: 'Sep', revenue: 12900 },
  { month_label: 'Oct', revenue: 14300 },
  { month_label: 'Nov', revenue: 16100 },
  { month_label: 'Dec', revenue: 18300 },
];

let demoClients: Client[] = [...INITIAL_DEMO_CLIENTS];
let demoModeActive = false;

export function isDemoFallback() {
  return demoModeActive;
}

function getToken() {
  return localStorage.getItem('cp_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data as T;
}

export async function loginUser(email: string, password: string): Promise<{ token: string; user: User }> {
  try {
    const res = await request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    demoModeActive = false;
    return res;
  } catch (err) {
    // Enable seamless offline demo preview when backend is not running
    if (email === 'demo@clientpulse.dev' || email === 'viewer@clientpulse.dev') {
      demoModeActive = true;
      const role = email === 'demo@clientpulse.dev' ? 'admin' : 'viewer';
      return {
        token: 'demo-offline-token',
        user: {
          id: role === 'admin' ? 1 : 2,
          name: role === 'admin' ? 'Saurabh Mishra (Admin)' : 'Team Viewer',
          email,
          role,
        },
      };
    }
    throw err;
  }
}

export async function registerUser(name: string, email: string, password: string): Promise<{ token: string; user: User }> {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
}

export async function fetchStats(): Promise<{ summary: DashboardSummary; revenueSeries: RevenuePoint[] }> {
  if (demoModeActive) {
    const active = demoClients.filter((c) => c.status === 'Active');
    return {
      summary: {
        total_clients: demoClients.length,
        active_clients: active.length,
        onboarding_clients: demoClients.filter((c) => c.status === 'Onboarding').length,
        mrr: active.reduce((sum, c) => sum + c.monthly_value, 0),
      },
      revenueSeries: DEMO_REVENUE,
    };
  }
  return request('/clients/stats');
}

export async function fetchClients(params: {
  search: string;
  status: string;
  sortBy: string;
  order: 'asc' | 'desc';
  page: number;
  limit: number;
}): Promise<ClientsResponse> {
  if (demoModeActive) {
    let filtered = [...demoClients];
    if (params.search.trim()) {
      const q = params.search.toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.company.toLowerCase().includes(q) ||
          c.contact_name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q)
      );
    }
    if (params.status !== 'All') {
      filtered = filtered.filter((c) => c.status === params.status);
    }
    filtered.sort((a, b) => {
      const key = params.sortBy as keyof Client;
      const av = a[key] ?? '';
      const bv = b[key] ?? '';
      if (av < bv) return params.order === 'asc' ? -1 : 1;
      if (av > bv) return params.order === 'asc' ? 1 : -1;
      return 0;
    });
    const total = filtered.length;
    const start = (params.page - 1) * params.limit;
    return {
      clients: filtered.slice(start, start + params.limit),
      pagination: {
        total,
        page: params.page,
        limit: params.limit,
        totalPages: Math.max(1, Math.ceil(total / params.limit)),
      },
    };
  }

  const qs = new URLSearchParams({
    search: params.search,
    status: params.status,
    sortBy: params.sortBy,
    order: params.order,
    page: String(params.page),
    limit: String(params.limit),
  });
  return request(`/clients?${qs.toString()}`);
}

export async function createClient(payload: Omit<Client, 'id'>): Promise<{ client: Client }> {
  if (demoModeActive) {
    const newClient: Client = { id: Date.now(), ...payload };
    demoClients = [newClient, ...demoClients];
    return { client: newClient };
  }
  return request('/clients', { method: 'POST', body: JSON.stringify(payload) });
}

export async function updateClient(id: number, payload: Omit<Client, 'id'>): Promise<{ client: Client }> {
  if (demoModeActive) {
    const updated: Client = { id, ...payload };
    demoClients = demoClients.map((c) => (c.id === id ? updated : c));
    return { client: updated };
  }
  return request(`/clients/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
}

export async function deleteClient(id: number): Promise<void> {
  if (demoModeActive) {
    demoClients = demoClients.filter((c) => c.id !== id);
    return;
  }
  await request(`/clients/${id}`, { method: 'DELETE' });
}

export async function exportClientsCsv(): Promise<void> {
  let csvText = '';
  if (demoModeActive) {
    const header = 'ID,Company,Contact Name,Email,Plan,Status,Monthly Value (USD)';
    const lines = demoClients.map((r) =>
      [r.id, r.company, r.contact_name, r.email, r.plan, r.status, r.monthly_value]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    );
    csvText = [header, ...lines].join('\n');
  } else {
    const token = getToken();
    const res = await fetch(`${API_BASE}/clients/export`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Failed to export CSV');
    csvText = await res.text();
  }

  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'clients-report.csv';
  a.click();
  URL.revokeObjectURL(url);
}
