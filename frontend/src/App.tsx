import { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpDown,
  BarChart3,
  DollarSign,
  Download,
  LogOut,
  Moon,
  Pencil,
  Plus,
  Search,
  Sun,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  createClient,
  deleteClient,
  exportClientsCsv,
  fetchClients,
  fetchStats,
  isDemoFallback,
  updateClient,
} from './api';
import { AuthScreen } from './components/AuthScreen';
import { ClientModal } from './components/ClientModal';
import { RevenueChart } from './components/RevenueChart';
import type { Client, DashboardSummary, RevenuePoint, User } from './types';

const STATUS_BADGE: Record<Client['status'], string> = {
  Active: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  Onboarding: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  Paused: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem('cp_user');
    return raw ? (JSON.parse(raw) as User) : null;
  });

  const [summary, setSummary] = useState<DashboardSummary>({
    total_clients: 0,
    active_clients: 0,
    onboarding_clients: 0,
    mrr: 0,
  });
  const [revenueSeries, setRevenueSeries] = useState<RevenuePoint[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('created_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [statsRes, clientsRes] = await Promise.all([
        fetchStats(),
        fetchClients({ search, status: statusFilter, sortBy, order, page, limit: 5 }),
      ]);
      setSummary(statsRes.summary);
      setRevenueSeries(statsRes.revenueSeries);
      setClients(clientsRes.clients);
      setTotalPages(clientsRes.pagination.totalPages);
      setTotalCount(clientsRes.pagination.total);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [user, search, statusFilter, sortBy, order, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAuthSuccess = (token: string, loggedUser: User) => {
    localStorage.setItem('cp_token', token);
    localStorage.setItem('cp_user', JSON.stringify(loggedUser));
    setUser(loggedUser);
  };

  const handleLogout = () => {
    localStorage.removeItem('cp_token');
    localStorage.removeItem('cp_user');
    setUser(null);
  };

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setOrder('asc');
    }
    setPage(1);
  };

  const handleSaveClient = async (payload: Omit<Client, 'id'>) => {
    if (editingClient) {
      await updateClient(editingClient.id, payload);
      showToast('Client updated successfully.');
    } else {
      await createClient(payload);
      showToast('Client added successfully.');
    }
    await loadData();
  };

  const handleDeleteClient = async (client: Client) => {
    if (!confirm(`Delete ${client.company}?`)) return;
    try {
      await deleteClient(client.id);
      showToast(`${client.company} deleted.`);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  if (!user) {
    return <AuthScreen onSuccess={handleAuthSuccess} />;
  }

  const isAdmin = user.role === 'admin';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <BarChart3 className="h-4 w-4" />
            </span>
            <span className="text-base font-bold">ClientPulse CRM</span>
            {isDemoFallback() && (
              <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                Interactive Demo Mode
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden text-xs text-slate-500 sm:inline dark:text-slate-400">
              {user.name} ({user.role})
            </span>
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label="Toggle theme"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {toast && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-semibold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300">
            {toast}
          </div>
        )}

        {/* KPI Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Active MRR</span>
              <DollarSign className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="mt-2 text-2xl font-extrabold">${summary.mrr.toLocaleString()}</div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Total Clients</span>
              <Users className="h-4 w-4 text-indigo-500" />
            </div>
            <div className="mt-2 text-2xl font-extrabold">{summary.total_clients}</div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Active Accounts</span>
              <TrendingUp className="h-4 w-4 text-cyan-500" />
            </div>
            <div className="mt-2 text-2xl font-extrabold">{summary.active_clients}</div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Onboarding</span>
              <BarChart3 className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-2 text-2xl font-extrabold">{summary.onboarding_clients}</div>
          </div>
        </section>

        <RevenueChart data={revenueSeries} />

        {/* Clients Table */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold">Client Accounts ({totalCount})</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Search, filter, sort, and export client records
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => exportClientsCsv()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingClient(null);
                    setModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Client</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search company, contact, or email..."
                className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm outline-none focus:border-indigo-600 dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-600 dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Onboarding">Onboarding</option>
              <option value="Paused">Paused</option>
            </select>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => handleSort('company')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      <span>Company</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="py-3 pr-4">Contact</th>
                  <th className="py-3 pr-4">Plan</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => handleSort('monthly_value')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      <span>MRR</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  {isAdmin && <th className="py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                      Loading clients...
                    </td>
                  </tr>
                ) : clients.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                      No matching clients found.
                    </td>
                  </tr>
                ) : (
                  clients.map((client) => (
                    <tr key={client.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 pr-4 font-semibold">{client.company}</td>
                      <td className="py-3 pr-4">
                        <div className="text-xs font-medium">{client.contact_name}</div>
                        <div className="text-[11px] text-slate-500">{client.email}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs">{client.plan}</td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            STATUS_BADGE[client.status]
                          }`}
                        >
                          {client.status}
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-semibold">
                        ${client.monthly_value.toLocaleString()}
                      </td>
                      {isAdmin && (
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingClient(client);
                                setModalOpen(true);
                              }}
                              aria-label={`Edit ${client.company}`}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteClient(client)}
                              aria-label={`Delete ${client.company}`}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-40 dark:border-slate-700"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-40 dark:border-slate-700"
              >
                Next
              </button>
            </div>
          </div>
        </section>
      </main>

      <ClientModal
        open={modalOpen}
        initialClient={editingClient}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveClient}
      />
    </div>
  );
}
