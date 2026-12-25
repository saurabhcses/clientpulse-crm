export type UserRole = 'admin' | 'viewer';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export type ClientPlan = 'Starter' | 'Growth' | 'Enterprise';
export type ClientStatus = 'Active' | 'Onboarding' | 'Paused';

export interface Client {
  id: number;
  company: string;
  contact_name: string;
  email: string;
  plan: ClientPlan;
  status: ClientStatus;
  monthly_value: number;
  created_at?: string;
}

export interface DashboardSummary {
  total_clients: number;
  active_clients: number;
  onboarding_clients: number;
  mrr: number;
}

export interface RevenuePoint {
  month_label: string;
  revenue: number;
}

export interface ClientsResponse {
  clients: Client[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
