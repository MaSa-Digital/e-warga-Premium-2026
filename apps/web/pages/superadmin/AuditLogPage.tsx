import React, { useEffect, useState } from 'react';
import { ScrollText } from 'lucide-react';
import { superadminService } from '../../services/superadminService';
import { PlatformAuditLog } from '../../types';

const ACTION_STYLES: Record<string, string> = {
  login: 'bg-purple-100 text-purple-800',
  'tenant.update': 'bg-blue-100 text-blue-800',
  'plan.create': 'bg-emerald-100 text-emerald-800',
  'plan.update': 'bg-amber-100 text-amber-800',
};

const AuditLogPage: React.FC = () => {
  const [logs, setLogs] = useState<PlatformAuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const pageSize = 25;

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    superadminService
      .getAuditLogs({ action: action || undefined, page, pageSize })
      .then((res) => {
        if (cancelled) return;
        setLogs(res.items);
        setTotal(res.total);
      })
      .catch((err) => console.error('Gagal memuat audit log', err))
      .finally(() => !cancelled && setIsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [action, page]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <ScrollText className="w-6 h-6 text-slate-700" />
            Audit Log Superadmin
          </h1>
          <p className="text-slate-500 text-sm mt-1">Rekam jejak aksi superadmin di seluruh platform</p>
        </div>
        <select
          value={action}
          onChange={(e) => {
            setPage(1);
            setAction(e.target.value);
          }}
          className="border border-slate-200 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none"
        >
          <option value="">Semua Aksi</option>
          <option value="login">Login</option>
          <option value="tenant.update">Update Tenant</option>
          <option value="plan.create">Buat Paket</option>
          <option value="plan.update">Update Paket</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-sm">
                <th className="p-4 font-semibold text-slate-600">Waktu</th>
                <th className="p-4 font-semibold text-slate-600">Admin</th>
                <th className="p-4 font-semibold text-slate-600">Aksi</th>
                <th className="p-4 font-semibold text-slate-600">Target</th>
                <th className="p-4 font-semibold text-slate-600">Deskripsi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
                      Memuat data...
                    </div>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    Belum ada audit log.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors text-sm">
                    <td className="p-4 text-slate-500 whitespace-nowrap">{new Date(log.createdAt).toLocaleString('id-ID')}</td>
                    <td className="p-4 font-medium text-slate-900">{log.adminUsername}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${ACTION_STYLES[log.action] || 'bg-slate-100 text-slate-800'}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="p-4 text-slate-600">
                      {log.targetType ? `${log.targetType}:${log.targetId}` : '-'}
                    </td>
                    <td className="p-4 text-slate-700">{log.description}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-sm text-slate-500">
            <span>
              Halaman {page} dari {totalPages} ({total} log)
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

export default AuditLogPage;
