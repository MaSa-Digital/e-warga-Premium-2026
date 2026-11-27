import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Star, Sparkles, ListChecks, CheckSquare, Square, AlertCircle } from 'lucide-react';
import { superadminService } from '../../services/superadminService';
import { Plan, MenuPermission } from '../../types';

type PlanFormState = {
  code: string;
  name: string;
  description: string;
  price: number;
  period: string;
  maxHouseholds: number;
  features: string;
  menuKeys: string[];
  isActive: boolean;
  highlight: boolean;
  sortOrder: number;
};

const emptyForm: PlanFormState = {
  code: '',
  name: '',
  description: '',
  price: 0,
  period: 'yearly',
  maxHouseholds: 200,
  features: '',
  menuKeys: [],
  isActive: true,
  highlight: false,
  sortOrder: 0,
};

const Toggle: React.FC<{ checked: boolean; onChange: (v: boolean) => void; label: string; description: string }> = ({
  checked,
  onChange,
  label,
  description,
}) => (
  <label className="flex items-center justify-between gap-4 py-2.5 cursor-pointer select-none">
    <div>
      <div className="text-sm font-semibold text-slate-800">{label}</div>
      <div className="text-xs text-slate-500">{description}</div>
    </div>
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${checked ? 'bg-slate-900' : 'bg-slate-200'}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </label>
);

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div>
    <label className="text-xs font-semibold text-slate-500 mb-1 block">{label}</label>
    {children}
  </div>
);

const inputClass =
  'w-full border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent disabled:bg-slate-50 disabled:text-slate-400';

const PackageEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();

  const [form, setForm] = useState<PlanFormState>(emptyForm);
  const [isLoading, setIsLoading] = useState(!isNew);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('Semua');
  const [menuPermissions, setMenuPermissions] = useState<MenuPermission[]>([]);

  useEffect(() => {
    superadminService
      .getMenuPermissions()
      .then((res) => setMenuPermissions(res.items))
      .catch((err) => console.error('Gagal memuat katalog menu RBAC', err));
  }, []);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;
    setIsLoading(true);
    superadminService
      .getPlans()
      .then((res) => {
        if (cancelled) return;
        const plan = res.items.find((p) => p.id === id);
        if (!plan) {
          setError('Paket tidak ditemukan.');
          return;
        }
        setForm({
          code: plan.code,
          name: plan.name,
          description: plan.description,
          price: plan.price,
          period: plan.period,
          maxHouseholds: plan.maxHouseholds,
          features: (plan.features || []).join('\n'),
          menuKeys: plan.menuKeys || [],
          isActive: plan.isActive,
          highlight: plan.highlight,
          sortOrder: plan.sortOrder,
        });
      })
      .catch((err) => setError(err?.message || 'Gagal memuat paket.'))
      .finally(() => !cancelled && setIsLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const menuByKey = useMemo(() => {
    const map: Record<string, MenuPermission> = {};
    menuPermissions.forEach((p) => {
      map[p.key] = p;
    });
    return map;
  }, [menuPermissions]);

  const CATEGORIES = useMemo(() => Array.from(new Set(menuPermissions.map((p) => p.category))), [menuPermissions]);
  const TOTAL_FEATURES = menuPermissions.length;

  const categorizedKeys = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const category of CATEGORIES) {
      map[category] = menuPermissions.filter((p) => p.category === category).map((p) => p.key);
    }
    return map;
  }, [menuPermissions, CATEGORIES]);

  const toggleMenuKey = (key: string) => {
    setForm((f) => ({
      ...f,
      menuKeys: f.menuKeys.includes(key) ? f.menuKeys.filter((k) => k !== key) : [...f.menuKeys, key],
    }));
  };

  const toggleCategory = (keys: string[]) => {
    setForm((f) => {
      const allSelected = keys.every((k) => f.menuKeys.includes(k));
      const withoutCategory = f.menuKeys.filter((k) => !keys.includes(k));
      return { ...f, menuKeys: allSelected ? withoutCategory : [...withoutCategory, ...keys] };
    });
  };

  const selectAll = () => setForm((f) => ({ ...f, menuKeys: menuPermissions.map((p) => p.key) }));
  const clearAll = () => setForm((f) => ({ ...f, menuKeys: [] }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    const payload = {
      code: form.code,
      name: form.name,
      description: form.description,
      price: Number(form.price),
      period: form.period,
      maxHouseholds: Number(form.maxHouseholds),
      features: form.features.split('\n').map((f) => f.trim()).filter(Boolean),
      menuKeys: form.menuKeys,
      isActive: form.isActive,
      highlight: form.highlight,
      sortOrder: Number(form.sortOrder),
    };
    try {
      if (isNew) {
        await superadminService.createPlan(payload);
      } else {
        await superadminService.updatePlan(id!, payload);
      }
      navigate('/superadmin/packages');
    } catch (err: any) {
      setError(err?.message || 'Gagal menyimpan paket.');
      setIsSaving(false);
    }
  };

  const visibleCategories = categoryFilter === 'Semua' ? CATEGORIES : [categoryFilter];
  const selectedCount = form.menuKeys.length;
  const pct = TOTAL_FEATURES ? Math.round((selectedCount / TOTAL_FEATURES) * 100) : 0;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-16 text-slate-500">
        <div className="w-6 h-6 border-2 border-slate-400 border-t-transparent rounded-full animate-spin mr-3"></div>
        Memuat paket...
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 w-full">
      <div className="sticky top-0 z-10 -mx-6 md:-mx-8 px-6 md:px-8 py-4 bg-slate-100/90 backdrop-blur border-b border-slate-200 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/superadmin/packages" className="text-slate-400 hover:text-slate-700 shrink-0">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-slate-900 truncate">{isNew ? 'Paket Baru' : `Edit Paket · ${form.name}`}</h1>
            <p className="text-xs text-slate-500">Atur informasi langganan dan hak akses fitur (RBAC) untuk paket ini</p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/superadmin/packages"
            className="px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold rounded-xl text-sm transition-colors"
          >
            Batal
          </Link>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-semibold rounded-xl text-sm transition-colors"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Menyimpan...' : 'Simpan Paket'}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-sm text-rose-700 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
            <h2 className="font-bold text-slate-900">Informasi Paket</h2>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Kode Paket">
                <input
                  required
                  disabled={!isNew}
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                  className={inputClass}
                  placeholder="mis. starter"
                />
              </Field>
              <Field label="Nama Paket">
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className={inputClass}
                />
              </Field>
            </div>
            <Field label="Deskripsi">
              <textarea
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                rows={3}
                className={inputClass}
              />
            </Field>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
            <h2 className="font-bold text-slate-900">Harga &amp; Kapasitas</h2>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Harga (Rp)">
                <input
                  type="number"
                  required
                  value={form.price}
                  onChange={(e) => setForm((f) => ({ ...f, price: Number(e.target.value) }))}
                  className={inputClass}
                />
              </Field>
              <Field label="Periode">
                <select
                  value={form.period}
                  onChange={(e) => setForm((f) => ({ ...f, period: e.target.value }))}
                  className={inputClass}
                >
                  <option value="monthly">Bulanan</option>
                  <option value="yearly">Tahunan</option>
                </select>
              </Field>
              <Field label="Maks. KK">
                <input
                  type="number"
                  value={form.maxHouseholds}
                  onChange={(e) => setForm((f) => ({ ...f, maxHouseholds: Number(e.target.value) }))}
                  className={inputClass}
                />
              </Field>
              <Field label="Urutan Tampil">
                <input
                  type="number"
                  value={form.sortOrder}
                  onChange={(e) => setForm((f) => ({ ...f, sortOrder: Number(e.target.value) }))}
                  className={inputClass}
                />
              </Field>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 divide-y divide-slate-100">
            <div className="pb-1">
              <h2 className="font-bold text-slate-900 mb-1">Status Paket</h2>
            </div>
            <Toggle
              checked={form.isActive}
              onChange={(v) => setForm((f) => ({ ...f, isActive: v }))}
              label="Aktif"
              description="Paket dapat dipilih tenant baru"
            />
            <Toggle
              checked={form.highlight}
              onChange={(v) => setForm((f) => ({ ...f, highlight: v }))}
              label="Tandai Populer"
              description="Ditampilkan menonjol di halaman harga"
            />
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-3">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              Poin Fitur Pemasaran
            </h2>
            <p className="text-xs text-slate-500">Satu baris = satu poin, ditampilkan di halaman harga publik.</p>
            <textarea
              value={form.features}
              onChange={(e) => setForm((f) => ({ ...f, features: e.target.value }))}
              rows={6}
              className={inputClass}
              placeholder={'Data warga & KK\nIuran & kas bersama\n...'}
            />
          </div>
        </div>

        <div className="lg:col-span-8 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-slate-900 flex items-center gap-2">
                  <ListChecks className="w-4 h-4 text-indigo-500" />
                  Hak Akses Fitur (RBAC per Paket)
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Centang menu/fitur yang dapat diakses tenant yang menggunakan paket ini.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={selectAll}
                  className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                >
                  Pilih Semua
                </button>
                <button
                  type="button"
                  onClick={clearAll}
                  className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                >
                  Kosongkan
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
              </div>
              <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                {selectedCount}/{TOTAL_FEATURES} fitur aktif
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCategoryFilter('Semua')}
                className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors ${
                  categoryFilter === 'Semua'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                Semua Kategori
              </button>
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setCategoryFilter(category)}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors ${
                    categoryFilter === category
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 space-y-5">
            {visibleCategories.map((category) => {
              const keys = categorizedKeys[category];
              const selectedInCategory = keys.filter((k) => form.menuKeys.includes(k)).length;
              const allSelected = selectedInCategory === keys.length;
              const someSelected = selectedInCategory > 0 && !allSelected;

              return (
                <div key={category} className="border border-slate-100 rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleCategory(keys)}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3 bg-slate-50 hover:bg-slate-100 transition-colors text-left"
                  >
                    <span className="flex items-center gap-2 font-semibold text-sm text-slate-800">
                      {allSelected ? (
                        <CheckSquare className="w-4 h-4 text-indigo-600" />
                      ) : (
                        <Square className={`w-4 h-4 ${someSelected ? 'text-indigo-400' : 'text-slate-300'}`} />
                      )}
                      {category}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {selectedInCategory}/{keys.length}
                    </span>
                  </button>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-1 p-3">
                    {keys.map((key) => {
                      const def = menuByKey[key];
                      const checked = form.menuKeys.includes(key);
                      return (
                        <label
                          key={key}
                          className={`flex items-start gap-2.5 rounded-xl px-3 py-2.5 cursor-pointer transition-colors ${
                            checked ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleMenuKey(key)}
                            className="mt-0.5 accent-indigo-600"
                          />
                          <span>
                            <span className={`block text-sm font-medium ${checked ? 'text-indigo-900' : 'text-slate-700'}`}>
                              {def.name}
                            </span>
                            <span className="block text-xs text-slate-500">{def.description}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </form>
  );
};

export default PackageEditPage;
