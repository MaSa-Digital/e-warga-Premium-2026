import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PublicNav } from '../../components/PublicNav';
import { platformService } from '../../services/platformService';

const RegisterTenantPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [plans, setPlans] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    perumahan: '',
    slug: '',
    rt: '',
    rw: '',
    kelurahan: '',
    kecamatan: '',
    kota: '',
    provinsi: 'Jawa Barat',
    ownerName: '',
    ownerEmail: '',
    ownerPhone: '',
    username: '',
    password: '',
    planId: params.get('plan') || '',
  });

  useEffect(() => {
    platformService.getPlans().then((list) => {
      setPlans(list);
      setForm((prev) => ({ ...prev, planId: prev.planId || list.find((p: any) => p.highlight)?.id || list[0]?.id || '' }));
    }).catch(() => setPlans([]));
  }, []);

  const selected = useMemo(() => plans.find((p) => p.id === form.planId), [plans, form.planId]);
  const slugify = (value: string) =>
    value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 40);
  const set = (key: string, value: string) => {
    setForm((prev) => {
      if (key === 'perumahan' && (!prev.slug || prev.slug === slugify(prev.perumahan))) {
        return { ...prev, perumahan: value, slug: slugify(value) };
      }
      return { ...prev, [key]: value };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await platformService.registerTenant(form);
      if (result.order?.id) {
        navigate(`/pembayaran/${result.order.id}`);
      } else {
        navigate('/login');
      }
    } catch (err: any) {
      setError(err.message || 'Pendaftaran gagal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <PublicNav />
      <div className="max-w-5xl mx-auto px-4 py-12 grid lg:grid-cols-[1.2fr_0.8fr] gap-8">
        <form onSubmit={handleSubmit} className="rounded-[32px] border border-white/10 bg-white/5 p-8 space-y-5">
          <div>
            <p className="text-amber-400 text-xs font-black uppercase tracking-widest">Registrasi komunitas</p>
            <h1 className="text-3xl font-black mt-2">Daftarkan komunitas warga</h1>
            <p className="text-slate-400 text-sm mt-2">Untuk RT, RW, cluster, kampung, kos, desa, atau komplek. Pilih paket, lalu lanjut bayar.</p>
          </div>
          {error && <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-sm">{error}</div>}

          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Nama komunitas" value={form.perumahan} onChange={(v) => set('perumahan', v)} required placeholder="contoh: Kampung Hijau / Cluster Mawar" />
            <Field label="Kode komunitas" value={form.slug} onChange={(v) => set('slug', v)} placeholder="contoh: kampung-hijau" />
            <Field label="RT (opsional)" value={form.rt} onChange={(v) => set('rt', v)} />
            <Field label="RW (opsional)" value={form.rw} onChange={(v) => set('rw', v)} />
            <Field label="Kelurahan" value={form.kelurahan} onChange={(v) => set('kelurahan', v)} />
            <Field label="Kecamatan" value={form.kecamatan} onChange={(v) => set('kecamatan', v)} />
            <Field label="Kota" value={form.kota} onChange={(v) => set('kota', v)} />
            <Field label="Provinsi" value={form.provinsi} onChange={(v) => set('provinsi', v)} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Nama Admin" value={form.ownerName} onChange={(v) => set('ownerName', v)} required />
            <Field label="Email" type="email" value={form.ownerEmail} onChange={(v) => set('ownerEmail', v)} required />
            <Field label="WhatsApp" value={form.ownerPhone} onChange={(v) => set('ownerPhone', v)} required />
            <Field label="Username login" value={form.username} onChange={(v) => set('username', v)} required />
            <Field label="Password" type="password" value={form.password} onChange={(v) => set('password', v)} required />
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Pilih paket</p>
            <div className="grid sm:grid-cols-3 gap-3">
              {plans.map((plan) => (
                <button type="button" key={plan.id} onClick={() => set('planId', plan.id)} className={`text-left rounded-2xl border p-4 ${form.planId === plan.id ? 'border-amber-400 bg-amber-500/20' : 'border-white/10 bg-black/20'}`}>
                  <p className="font-black">{plan.name}</p>
                  <p className="text-sm text-slate-300 mt-1">Rp {Number(plan.price).toLocaleString('id-ID')}</p>
                </button>
              ))}
            </div>
          </div>

          <button disabled={loading} className="w-full py-4 rounded-2xl bg-amber-500 text-slate-900 font-black text-lg hover:bg-amber-400 disabled:opacity-60">
            {loading ? 'Memproses...' : 'Lanjut ke pembayaran'}
          </button>
          <p className="text-center text-sm text-slate-500">Sudah punya akun? <Link to="/login" className="text-amber-400 font-bold">Masuk</Link></p>
        </form>

        <aside className="rounded-[32px] bg-gradient-to-br from-amber-500 to-emerald-400 text-slate-900 p-8 h-fit">
          <p className="text-xs font-black uppercase tracking-widest">Ringkasan</p>
          <h2 className="text-2xl font-black mt-2">{selected?.name || 'Pilih paket'}</h2>
          <p className="text-4xl font-black mt-4">{selected ? `Rp ${Number(selected.price).toLocaleString('id-ID')}` : '-'}</p>
          <p className="text-sm opacity-70 mb-6">pembayaran tahunan via gateway</p>
          <ul className="space-y-2 text-sm font-medium">
            {(selected?.features || []).map((f: string) => <li key={f}>✦ {f}</li>)}
          </ul>
        </aside>
      </div>
    </div>
  );
};

const Field: React.FC<{ label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean; placeholder?: string }> = ({ label, value, onChange, type = 'text', required, placeholder }) => (
  <label className="block">
    <span className="text-xs font-bold uppercase tracking-widest text-slate-400">{label}</span>
    <input type={type} required={required} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="mt-2 w-full px-4 py-3 rounded-2xl bg-slate-900 border border-white/10 outline-none focus:border-amber-400" />
  </label>
);

export default RegisterTenantPage;
