import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Search } from 'lucide-react';
import { superadminService } from '../../services/superadminService';
import { Tenant } from '../../types';

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-700',
  pending_payment: 'bg-amber-100 text-amber-700',
  suspended: 'bg-rose-100 text-rose-700',
  expired: 'bg-slate-200 text-slate-600',
};

const STATUS_LABELS: Record<string, string> = {
  active: 'Aktif',
  pending_payment: 'Menunggu Pembayaran',
  suspended: 'Suspended',
  expired: 'Kadaluarsa',
};

const TenantListPage: React.FC = () => {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const pageSize = 20;

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    superadminService
      .getTenants({ search: search || undefined, status: status || undefined, page, pageSize })
      .then((res) => {
        if (cancelled) return;
        setTenants(res.items);
        setTotal(res.total);
      })
      .catch((err) => console.error('Gagal memuat tenant', err))
      .finally(() => !cancelled && setIsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [search, status, page]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Building2 className="w-6 h-6 text-slate-700" />
          Daftar Tenant
        </h1>
        <p className="text-slate-500 text-sm mt-1">Kelola seluruh komunitas RT/RW yang terdaftar di platform</p>
      </div>

      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Cari nama, kode, atau email pemilik..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="border border-slate-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none"
        >
          <option value="">Semua Status</option>
          <option value="active">Aktif</option>
          <option value="pending_payment">Menunggu Pembayaran</option>
          <option value="suspended">Suspended</option>
          <option value="expired">Kadaluarsa</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-sm">
                <th className="p-4 font-semibold text-slate-600">Tenant</th>
                <th className="p-4 font-semibold text-slate-600">Kode</th>
                <th className="p-4 font-semibold text-slate-600">Paket</th>
                <th className="p-4 font-semibold text-slate-600">Status</th>
                <th className="p-4 font-semibold text-slate-600">Berlaku Hingga</th>
                <th className="p-4 font-semibold text-slate-600"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
                      Memuat data...
                    </div>
                  </td>
                </tr>
              ) : tenants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    Tidak ada tenant yang ditemukan.
                  </td>
                </tr>
              ) : (
                tenants.map((tenant) => (
                  <tr key={tenant.id} className="hover:bg-slate-50 transition-colors text-sm">
                    <td className="p-4">
                      <div className="font-semibold text-slate-900">{tenant.name}</div>
                      <div className="text-xs text-slate-500">{tenant.ownerEmail}</div>
                    </td>
                    <td className="p-4 text-slate-600 font-mono text-xs">{tenant.slug}</td>
                    <td className="p-4 text-slate-700">{tenant.planName || '-'}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_STYLES[tenant.status] || 'bg-slate-100 text-slate-600'}`}>
                        {STATUS_LABELS[tenant.status] || tenant.status}
                      </span>
                    </td>
                    <td className="p-4 text-slate-500 whitespace-nowrap">
                      {tenant.paidUntil ? new Date(tenant.paidUntil).toLocaleDateString('id-ID') : '-'}
                    </td>
                    <td className="p-4 text-right">
                      <Link
                        to={`/superadmin/tenants/${tenant.id}`}
                        className="text-indigo-600 hover:text-indigo-800 font-semibold text-xs"
                      >
                        Detail &rarr;
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-sm text-slate-500">
            <span>
              Halaman {page} dari {totalPages} ({total} tenant)
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
              >
                Sebelumnya
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
              >
                Berikutnya
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TenantListPage;
