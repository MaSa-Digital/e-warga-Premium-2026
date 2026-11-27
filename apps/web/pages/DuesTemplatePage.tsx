import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { sheetService } from '../services/sheetService';
import { DueTemplate } from '../types';
import { useProfile } from '../context/ProfileContext';
import { useAdminConfirm } from '../hooks/useAdminConfirm';
import AdminPasswordModal from '../components/AdminPasswordModal';
import { ArrowLeft, Plus, Pencil, Trash2, ToggleLeft, ToggleRight } from 'lucide-react';

const PERIODE_OPTIONS: DueTemplate['periode'][] = ['Pekanan', 'Bulanan', 'Tahunan'];
const JENIS_TAGIHAN_OPTIONS: DueTemplate['jenisTagihan'][] = ['Per Orang', 'Per KK', 'Per Rumah'];
const HARI_OPTIONS: NonNullable<DueTemplate['hariPekanan']>[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const BULAN_OPTIONS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const EMPTY_FORM: Partial<DueTemplate> = {
  nama: '',
  periode: 'Bulanan',
  jenisTagihan: 'Per KK',
  nominal: 0,
  keterangan: '',
  isActive: true,
  hariPekanan: 'Senin',
  tanggalPenagihan: 1,
  bulanPenagihan: 1
};

function getJadwalLabel(template: DueTemplate): string {
  if (template.periode === 'Pekanan') {
    return template.hariPekanan ? `Setiap hari ${template.hariPekanan}` : '—';
  }
  if (template.periode === 'Bulanan') {
    return template.tanggalPenagihan ? `Tanggal ${template.tanggalPenagihan} tiap bulan` : '—';
  }
  if (template.periode === 'Tahunan') {
    const bulan = BULAN_OPTIONS[(template.bulanPenagihan || 1) - 1];
    return template.tanggalPenagihan ? `${template.tanggalPenagihan} ${bulan} tiap tahun` : '—';
  }
  return '—';
}

const DuesTemplatePage: React.FC = () => {
  const { profile } = useProfile();
  const [templates, setTemplates] = useState<DueTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<DueTemplate>>(EMPTY_FORM);

  const canManage = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role);
  const canDelete = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role);

  const { isAdminPasswordModalOpen, confirmAdmin, onConfirm, onClose } = useAdminConfirm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await sheetService.getDueTemplates();
      setTemplates(data);
    } catch (error) {
      console.error('Error fetching due templates:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleEdit = (template: DueTemplate) => {
    setEditingId(template.id);
    setForm(template);
  };

  const handleDelete = (id: string) => {
    confirmAdmin(async () => {
      try {
        await sheetService.deleteDueTemplate(id);
        fetchData();
      } catch (error) {
        console.error('Error deleting due template:', error);
      }
    });
  };

  const handleToggleActive = async (template: DueTemplate) => {
    try {
      await sheetService.updateDueTemplate({ ...template, isActive: !template.isActive });
      fetchData();
    } catch (error) {
      console.error('Error toggling due template status:', error);
    }
  };

  const handleNominalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    setForm({ ...form, nominal: parseInt(value) || 0 });
  };

  const displayNominal = form.nominal ? form.nominal.toLocaleString('id-ID') : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama?.trim()) return;

    const periode = (form.periode as DueTemplate['periode']) || 'Bulanan';

    const data: DueTemplate = {
      id: editingId || Date.now().toString(),
      nama: form.nama.trim(),
      periode,
      jenisTagihan: (form.jenisTagihan as DueTemplate['jenisTagihan']) || 'Per KK',
      nominal: form.nominal || 0,
      keterangan: form.keterangan || '',
      isActive: form.isActive !== false,
      // Only the fields relevant to the chosen periode are kept — the others are cleared so a
      // template edited from e.g. Tahunan back to Pekanan doesn't leave a stale tanggal/bulan behind.
      hariPekanan: periode === 'Pekanan' ? form.hariPekanan || 'Senin' : null,
      tanggalPenagihan: periode === 'Bulanan' || periode === 'Tahunan' ? form.tanggalPenagihan || 1 : null,
      bulanPenagihan: periode === 'Tahunan' ? form.bulanPenagihan || 1 : null
    };

    try {
      if (editingId) {
        await sheetService.updateDueTemplate(data);
      } else {
        await sheetService.addDueTemplate(data);
      }
      resetForm();
      await fetchData();
    } catch (error) {
      console.error('Error saving due template:', error);
    }
  };

  const activeCount = templates.filter((t) => t.isActive).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link to="/app/iuran" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-600 mb-1.5 transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Iuran Warga
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Master Iuran</h1>
          <p className="text-slate-500 text-sm">Kelola jenis iuran, periode penagihan, dan nominal tarif warga.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h3 className="font-bold">Daftar Item Iuran</h3>
            <p className="text-xs text-slate-400 mt-0.5">{templates.length} item · {activeCount} aktif</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <th className="px-6 py-3">Item Tertagih</th>
                  <th className="px-6 py-3">Periode</th>
                  <th className="px-6 py-3">Jadwal</th>
                  <th className="px-6 py-3">Jenis Penagihan</th>
                  <th className="px-6 py-3">Nominal</th>
                  <th className="px-6 py-3">Status</th>
                  {canManage && <th className="px-6 py-3 text-center">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {templates.map((template) => (
                  <tr key={template.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <div className="text-sm font-semibold text-slate-800">{template.nama}</div>
                      {template.keterangan && <div className="text-[11px] text-slate-400 mt-0.5">{template.keterangan}</div>}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 uppercase">{template.periode}</span>
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-600">{getJadwalLabel(template)}</td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-600">{template.jenisTagihan}</td>
                    <td className="px-6 py-4 text-xs font-semibold text-slate-800">Rp {template.nominal.toLocaleString('id-ID')}</td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => canManage && handleToggleActive(template)}
                        disabled={!canManage}
                        className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded uppercase transition-colors ${
                          template.isActive ? 'text-emerald-600 bg-emerald-50 hover:bg-emerald-100' : 'text-slate-400 bg-slate-100 hover:bg-slate-200'
                        } ${!canManage ? 'cursor-default opacity-70' : ''}`}
                      >
                        {template.isActive ? <ToggleRight className="w-3.5 h-3.5" /> : <ToggleLeft className="w-3.5 h-3.5" />}
                        {template.isActive ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </td>
                    {canManage && (
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => handleEdit(template)} className="p-1 text-slate-400 hover:text-emerald-600 transition-colors">
                            <Pencil className="w-4 h-4" />
                          </button>
                          {canDelete && (
                            <button onClick={() => handleDelete(template.id)} className="p-1 text-slate-400 hover:text-rose-600 transition-colors">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
                {templates.length === 0 && (
                  <tr>
                    <td colSpan={canManage ? 7 : 6} className="px-6 py-8 text-center text-slate-500 text-sm">
                      Belum ada master iuran. Tambahkan item pertama di panel sebelah kanan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {canManage && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
              <h4 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                {editingId ? <Pencil className="w-4 h-4 text-amber-500" /> : <Plus className="w-4 h-4 text-amber-500" />}
                {editingId ? 'Edit Item Iuran' : 'Tambah Item Iuran'}
              </h4>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Item Tertagih</label>
                  <input
                    type="text"
                    value={form.nama || ''}
                    onChange={(e) => setForm({ ...form, nama: e.target.value })}
                    placeholder="Contoh: Iuran Keamanan"
                    className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Periode</label>
                  <div className="grid grid-cols-3 gap-2">
                    {PERIODE_OPTIONS.map((periode) => (
                      <button
                        key={periode}
                        type="button"
                        onClick={() => setForm({ ...form, periode })}
                        className={`text-[10px] font-bold border p-2 rounded-lg transition-colors ${
                          form.periode === periode ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {periode}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Jenis Penagihan</label>
                  <div className="grid grid-cols-3 gap-2">
                    {JENIS_TAGIHAN_OPTIONS.map((jenis) => (
                      <button
                        key={jenis}
                        type="button"
                        onClick={() => setForm({ ...form, jenisTagihan: jenis })}
                        className={`text-[10px] font-bold border p-2 rounded-lg transition-colors ${
                          form.jenisTagihan === jenis ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {jenis}
                      </button>
                    ))}
                  </div>
                </div>

                {form.periode === 'Pekanan' && (
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Hari Penagihan</label>
                    <select
                      className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                      value={form.hariPekanan || 'Senin'}
                      onChange={(e) => setForm({ ...form, hariPekanan: e.target.value as DueTemplate['hariPekanan'] })}
                    >
                      {HARI_OPTIONS.map((hari) => (
                        <option key={hari} value={hari}>{hari}</option>
                      ))}
                    </select>
                    <p className="text-[10px] text-slate-400 mt-1">Tagihan dibuat otomatis setiap hari ini.</p>
                  </div>
                )}

                {(form.periode === 'Bulanan' || form.periode === 'Tahunan') && (
                  <div className={form.periode === 'Tahunan' ? 'grid grid-cols-2 gap-4' : ''}>
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Tanggal Penagihan</label>
                      <select
                        className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                        value={form.tanggalPenagihan || 1}
                        onChange={(e) => setForm({ ...form, tanggalPenagihan: parseInt(e.target.value) })}
                      >
                        {Array.from({ length: 31 }, (_, i) => i + 1).map((tgl) => (
                          <option key={tgl} value={tgl}>{tgl}</option>
                        ))}
                      </select>
                    </div>
                    {form.periode === 'Tahunan' && (
                      <div>
                        <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Bulan Penagihan</label>
                        <select
                          className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                          value={form.bulanPenagihan || 1}
                          onChange={(e) => setForm({ ...form, bulanPenagihan: parseInt(e.target.value) })}
                        >
                          {BULAN_OPTIONS.map((bulan, i) => (
                            <option key={bulan} value={i + 1}>{bulan}</option>
                          ))}
                        </select>
                      </div>
                    )}
                    {(form.tanggalPenagihan || 1) > 28 && (
                      <p className="text-[10px] text-slate-400 mt-1 col-span-2">
                        Untuk bulan yang tidak punya tanggal ini, tagihan dibuat di hari terakhir bulan tersebut.
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Nominal (Rp)</label>
                  <input
                    type="text"
                    className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                    value={displayNominal}
                    onChange={handleNominalChange}
                    placeholder="Contoh: 50.000"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Keterangan (opsional)</label>
                  <textarea
                    value={form.keterangan || ''}
                    onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                    rows={2}
                    placeholder="Catatan tambahan tentang item iuran ini..."
                    className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none resize-none"
                  />
                </div>

                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={form.isActive !== false}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 text-amber-500 focus:ring-amber-500/30"
                  />
                  <span className="text-xs font-semibold text-slate-600">Aktifkan item ini untuk ditagihkan</span>
                </label>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-amber-500 text-slate-900 font-bold rounded-xl text-sm shadow-lg shadow-amber-500/20 hover:bg-amber-400 transition-all"
                  >
                    {editingId ? 'Simpan Perubahan' : 'Tambah Item'}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="px-4 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl text-sm hover:bg-slate-50 transition-all"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-xl text-sm leading-relaxed">
              <h3 className="text-sm font-bold mb-2">Cara kerja Master Iuran</h3>
              <ul className="text-slate-300 text-xs space-y-1.5 list-disc list-inside">
                <li><b>Periode</b> menentukan seberapa sering item ini ditagihkan: pekanan, bulanan, atau tahunan.</li>
                <li><b>Jenis Penagihan</b> menentukan basis tagihan: per orang (tiap anggota keluarga), per KK, atau per rumah/alamat.</li>
                <li><b>Jadwal</b> menentukan kapan tagihan dibuat otomatis: hari tertentu (pekanan), tanggal tertentu (bulanan), atau tanggal &amp; bulan tertentu (tahunan).</li>
                <li>Item nonaktif tidak akan muncul saat membuat tagihan baru di halaman Iuran Warga.</li>
              </ul>
            </div>
          </div>
        )}
      </div>

      <AdminPasswordModal isOpen={isAdminPasswordModalOpen} onClose={onClose} onConfirm={onConfirm} />
    </div>
  );
};

export default DuesTemplatePage;
