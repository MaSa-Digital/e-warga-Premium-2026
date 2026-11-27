import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, Save, ScrollText } from 'lucide-react';
import { superadminService } from '../../services/superadminService';
import { Tenant, Plan } from '../../types';

const TenantDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [userCount, setUserCount] = useState(0);
  const [residentCount, setResidentCount] = useState(0);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [activityLogs, setActivityLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [form, setForm] = useState({ status: '', planId: '', paidUntil: '' });

  const load = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const [detail, planList, logs] = await Promise.all([
        superadminService.getTenant(id),
        superadminService.getPlans(),
        superadminService.getTenantActivityLogs(id, { pageSize: 20 }),
      ]);
      setTenant(detail.tenant);
      setPlan(detail.plan);
      setOrders(detail.orders);
      setUserCount(detail.userCount);
      setResidentCount(detail.residentCount);
      setPlans(planList.items);
      setActivityLogs(logs.items);
      setForm({
        status: detail.tenant.status,
        planId: detail.tenant.planId,
        paidUntil: detail.tenant.paidUntil ? detail.tenant.paidUntil.slice(0, 10) : '',
      });
    } catch (error) {
      console.error('Gagal memuat detail tenant', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleSave = async () => {
    if (!id) return;
    setIsSaving(true);
    setMessage(null);
    try {
      await superadminService.updateTenant(id, {
        status: form.status,
        planId: form.planId,
        paidUntil: form.paidUntil || null,
      });
      setMessage({ type: 'success', text: 'Perubahan berhasil disimpan.' });
      await load();
    } catch (error: any) {
      setMessage({ type: 'error', text: error?.message || 'Gagal menyimpan perubahan.' });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-16 text-slate-500">
        <div className="w-6 h-6 border-2 border-slate-400 border-t-transparent rounded-full animate-spin mr-3"></div>
        Memuat detail tenant...
      </div>
    );
  }

  if (!tenant) {
    return <div className="p-8 text-center text-slate-500">Tenant tidak ditemukan.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/superadmin/tenants" className="text-slate-400 hover:text-slate-700">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-6 h-6 text-slate-700" />
            {tenant.name}
          </h1>
          <p className="text-slate-500 text-sm mt-1">Kode: {tenant.slug} &middot; Pemilik: {tenant.ownerName}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
          <h2 className="font-bold text-slate-900">Status &amp; Paket Langganan</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block">Status Tenant</label>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="active">Aktif</option>
                <option value="pending_payment">Menunggu Pembayaran</option>
                <option value="suspended">Suspended</option>
                <option value="expired">Kadaluarsa</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block">Paket</label>
              <select
                value={form.planId}
                onChange={(e) => setForm((f) => ({ ...f, planId: e.target.value }))}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-slate-900"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block">Berlaku Hingga</label>
              <input
                type="date"
                value={form.paidUntil}
                onChange={(e) => setForm((f) => ({ ...f, paidUntil: e.target.value }))}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          {message && (
            <div
              className={`text-xs rounded-xl px-3 py-2 ${
                message.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
              }`}
            >
              {message.text}
            </div>
          )}

          <button
            onClick={handleSave}
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-semibold rounded-xl text-sm transition-colors"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
          <h2 className="font-bold text-slate-900">Ringkasan</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Paket saat ini</dt>
              <dd className="font-semibold text-slate-900">{plan?.name || '-'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Jumlah User</dt>
              <dd className="font-semibold text-slate-900">{userCount}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Jumlah Warga</dt>
              <dd className="font-semibold text-slate-900">{residentCount}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Email Pemilik</dt>
              <dd className="font-semibold text-slate-900 text-right">{tenant.ownerEmail}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">No. HP Pemilik</dt>
              <dd className="font-semibold text-slate-900">{tenant.ownerPhone}</dd>
            </div>
          </dl>

          {orders.length > 0 && (
            <div className="pt-3 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-500 mb-2">Riwayat Pembayaran Terakhir</div>
              <div className="space-y-2">
                {orders.slice(0, 5).map((order) => (
                  <div key={order.id} className="flex justify-between text-xs">
                    <span className="text-slate-500">{new Date(order.createdAt).toLocaleDateString('id-ID')}</span>
                    <span className="font-semibold text-slate-700 capitalize">{order.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 font-bold text-slate-900 flex items-center gap-2">
          <ScrollText className="w-4 h-4 text-slate-500" />
          Log Aktivitas Tenant
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-sm">
                <th className="p-4 font-semibold text-slate-600">Waktu</th>
                <th className="p-4 font-semibold text-slate-600">User</th>
                <th className="p-4 font-semibold text-slate-600">Aksi</th>
                <th className="p-4 font-semibold text-slate-600">Deskripsi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activityLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-slate-500 text-sm">
                    Belum ada log aktivitas untuk tenant ini.
                  </td>
                </tr>
              ) : (
                activityLogs.map((log) => (
                  <tr key={log.id} className="text-sm">
                    <td className="p-4 text-slate-500 whitespace-nowrap">{log.timestamp || new Date(log.createdAt).toLocaleString('id-ID')}</td>
                    <td className="p-4 font-medium text-slate-900">{log.user}</td>
                    <td className="p-4 text-slate-600">{log.action}</td>
                    <td className="p-4 text-slate-700">{log.description}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default TenantDetailPage;
