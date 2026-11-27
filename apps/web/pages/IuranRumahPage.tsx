import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { sheetService } from '../services/sheetService';
import { excelService } from '../services/excelService';
import { Resident, RumahDuesBatch, RumahDuesItem } from '../types';
import { useProfile } from '../context/ProfileContext';
import { useAdminConfirm } from '../hooks/useAdminConfirm';
import AdminPasswordModal from '../components/AdminPasswordModal';
import {
  ArrowLeft, Plus, Pencil, Trash2, ToggleLeft, ToggleRight,
  Download, Upload, Home, X, ChevronRight
} from 'lucide-react';

const PERIODE_OPTIONS: RumahDuesBatch['periode'][] = ['Pekanan', 'Bulanan', 'Tahunan'];
const HARI_OPTIONS: NonNullable<RumahDuesBatch['hariPekanan']>[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const BULAN_OPTIONS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const EMPTY_BATCH_FORM: Partial<RumahDuesBatch> = {
  nama: '',
  periode: 'Bulanan',
  isActive: true,
  hariPekanan: 'Senin',
  tanggalPenagihan: 1,
  bulanPenagihan: 1
};

const EMPTY_ITEM_FORM: Partial<RumahDuesItem> = {
  residentId: '',
  alamat: '',
  blok: '',
  noRumah: '',
  pic: '',
  deskripsi: '',
  nominal: 0
};

function getJadwalLabel(batch: RumahDuesBatch): string {
  if (batch.periode === 'Pekanan') return batch.hariPekanan ? `Setiap hari ${batch.hariPekanan}` : '—';
  if (batch.periode === 'Bulanan') return batch.tanggalPenagihan ? `Tanggal ${batch.tanggalPenagihan} tiap bulan` : '—';
  if (batch.periode === 'Tahunan') {
    const bulan = BULAN_OPTIONS[(batch.bulanPenagihan || 1) - 1];
    return batch.tanggalPenagihan ? `${batch.tanggalPenagihan} ${bulan} tiap tahun` : '—';
  }
  return '—';
}

const IuranRumahPage: React.FC = () => {
  const { profile } = useProfile();
  const [residents, setResidents] = useState<Resident[]>([]);
  const [batches, setBatches] = useState<RumahDuesBatch[]>([]);
  const [items, setItems] = useState<RumahDuesItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);

  const [editingBatchId, setEditingBatchId] = useState<string | null>(null);
  const [batchForm, setBatchForm] = useState<Partial<RumahDuesBatch>>(EMPTY_BATCH_FORM);

  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemForm, setItemForm] = useState<Partial<RumahDuesItem>>(EMPTY_ITEM_FORM);
  const [residentSearch, setResidentSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestionRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importTargetBatchIdRef = useRef<string | null>(null);

  const canManage = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role);
  const canDelete = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role);

  const { isAdminPasswordModalOpen, confirmAdmin, onConfirm, onClose } = useAdminConfirm();

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [residentsData, batchesData, itemsData] = await Promise.all([
        sheetService.getResidents(),
        sheetService.getRumahDuesBatches(),
        sheetService.getRumahDuesItems()
      ]);
      setResidents(residentsData);
      setBatches(batchesData);
      setItems(itemsData);
    } catch (error) {
      console.error('Error fetching iuran rumah data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionRef.current && !suggestionRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const resetBatchForm = () => {
    setEditingBatchId(null);
    setBatchForm(EMPTY_BATCH_FORM);
  };

  const resetItemForm = () => {
    setEditingItemId(null);
    setItemForm(EMPTY_ITEM_FORM);
    setResidentSearch('');
  };

  const handleEditBatch = (batch: RumahDuesBatch) => {
    setEditingBatchId(batch.id);
    setBatchForm(batch);
  };

  const handleDeleteBatch = (id: string) => {
    confirmAdmin(async () => {
      try {
        await sheetService.deleteRumahDuesBatch(id);
        if (selectedBatchId === id) setSelectedBatchId(null);
        await fetchAll();
      } catch (error) {
        console.error('Error deleting batch:', error);
      }
    });
  };

  const handleToggleBatchActive = async (batch: RumahDuesBatch) => {
    try {
      await sheetService.updateRumahDuesBatch({ ...batch, isActive: !batch.isActive });
      fetchAll();
    } catch (error) {
      console.error('Error toggling batch status:', error);
    }
  };

  const handleSubmitBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchForm.nama?.trim()) return;

    const periode = (batchForm.periode as RumahDuesBatch['periode']) || 'Bulanan';
    const data: RumahDuesBatch = {
      id: editingBatchId || Date.now().toString(),
      nama: batchForm.nama.trim(),
      periode,
      isActive: batchForm.isActive !== false,
      hariPekanan: periode === 'Pekanan' ? batchForm.hariPekanan || 'Senin' : null,
      tanggalPenagihan: periode === 'Bulanan' || periode === 'Tahunan' ? batchForm.tanggalPenagihan || 1 : null,
      bulanPenagihan: periode === 'Tahunan' ? batchForm.bulanPenagihan || 1 : null
    };

    try {
      if (editingBatchId) {
        await sheetService.updateRumahDuesBatch(data);
      } else {
        await sheetService.addRumahDuesBatch(data);
      }
      resetBatchForm();
      await fetchAll();
    } catch (error) {
      console.error('Error saving batch:', error);
    }
  };

  const handleEditItem = (item: RumahDuesItem) => {
    setEditingItemId(item.id);
    setItemForm(item);
    setResidentSearch(item.pic);
  };

  const handleDeleteItem = (id: string) => {
    confirmAdmin(async () => {
      try {
        await sheetService.deleteRumahDuesItem(id);
        await fetchAll();
      } catch (error) {
        console.error('Error deleting item:', error);
      }
    });
  };

  const handleNominalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    setItemForm({ ...itemForm, nominal: parseInt(value) || 0 });
  };

  const displayNominal = itemForm.nominal ? itemForm.nominal.toLocaleString('id-ID') : '';

  const handleSubmitItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchId || !itemForm.blok?.trim() || !itemForm.noRumah?.trim()) return;

    const data: RumahDuesItem = {
      id: editingItemId || Date.now().toString(),
      batchId: selectedBatchId,
      residentId: itemForm.residentId || undefined,
      alamat: itemForm.alamat || '',
      blok: itemForm.blok.trim(),
      noRumah: itemForm.noRumah.trim(),
      pic: itemForm.pic || '',
      deskripsi: itemForm.deskripsi || '',
      nominal: itemForm.nominal || 0
    };

    try {
      if (editingItemId) {
        await sheetService.updateRumahDuesItem(data);
      } else {
        await sheetService.addRumahDuesItem(data);
      }
      resetItemForm();
      await fetchAll();
    } catch (error) {
      console.error('Error saving item:', error);
    }
  };

  const handleDownloadTemplate = (batchId: string) => {
    const grouped: Record<string, { blok: string; noRumah: string; alamat: string; pics: string[] }> = {};
    residents.forEach((r) => {
      const key = `${r.blok}||${r.noRumah}`;
      if (!grouped[key]) grouped[key] = { blok: r.blok, noRumah: r.noRumah, alamat: r.alamat, pics: [] };
      if (r.kepalaKeluarga) grouped[key].pics.push(r.kepalaKeluarga);
    });

    const rows = Object.values(grouped)
      .sort((a, b) => a.blok.localeCompare(b.blok) || a.noRumah.localeCompare(b.noRumah))
      .map((g) => ({
        Blok: g.blok,
        'No Rumah': g.noRumah,
        Alamat: g.alamat,
        PIC: g.pics.join(' / '),
        Deskripsi: '',
        Nominal: ''
      }));

    const batchName = batches.find((b) => b.id === batchId)?.nama || 'Master';
    excelService.exportData(rows, `Template_Iuran_Rumah_${batchName.replace(/\s+/g, '_')}`, 'Template Iuran Rumah');
  };

  // One shared hidden file input handles importing into whichever batch's "Import" button was
  // clicked — importTargetBatchIdRef remembers which one, set right before the file dialog opens.
  const triggerImport = (batchId: string) => {
    importTargetBatchIdRef.current = batchId;
    fileInputRef.current?.click();
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetBatchId = importTargetBatchIdRef.current;
    if (!file || !targetBatchId) return;

    setLoading(true);
    try {
      const rows = await excelService.readExcel(file);
      const newItems: RumahDuesItem[] = rows
        .map((row: any) => {
          const blok = String(row['Blok'] || '').trim();
          const noRumah = String(row['No Rumah'] || '').trim();
          const matched = residents.find(
            (r) => r.blok.toLowerCase() === blok.toLowerCase() && r.noRumah.toLowerCase() === noRumah.toLowerCase()
          );
          const nominalRaw = String(row['Nominal'] ?? '').replace(/\D/g, '');
          return {
            id: Date.now().toString() + Math.random().toString(36).slice(2, 9),
            batchId: targetBatchId,
            residentId: matched?.id,
            alamat: String(row['Alamat'] || matched?.alamat || ''),
            blok,
            noRumah,
            pic: String(row['PIC'] || matched?.kepalaKeluarga || ''),
            deskripsi: String(row['Deskripsi'] || ''),
            nominal: parseInt(nominalRaw) || 0
          };
        })
        .filter((item) => item.blok && item.noRumah);

      if (newItems.length === 0) {
        alert('Tidak ada baris valid untuk diimpor. Pastikan kolom Blok dan No Rumah terisi.');
        return;
      }
      if (window.confirm(`Impor ${newItems.length} baris rumah ke batch ini?`)) {
        await sheetService.bulkAddRumahDuesItems(newItems);
        setSelectedBatchId(targetBatchId);
        await fetchAll();
        alert('Impor berhasil!');
      }
    } catch (error) {
      console.error('Error importing file:', error);
      alert('Gagal mengimpor file. Pastikan format sesuai template.');
    } finally {
      setLoading(false);
      importTargetBatchIdRef.current = null;
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const selectedBatch = batches.find((b) => b.id === selectedBatchId) || null;
  const itemsInBatch = items.filter((i) => i.batchId === selectedBatchId);
  const itemCountByBatch = (batchId: string) => items.filter((i) => i.batchId === batchId).length;
  const totalByBatch = (batchId: string) => items.filter((i) => i.batchId === batchId).reduce((acc, i) => acc + i.nominal, 0);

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
          <h1 className="text-2xl font-bold text-slate-900">Iuran per Rumah</h1>
          <p className="text-slate-500 text-sm">Untuk iuran yang nominalnya beda-beda tiap rumah (parkir, keamanan kendaraan, dll).</p>
        </div>
      </div>

      {/* Batch List + Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h3 className="font-bold">Daftar Batch Iuran</h3>
            <p className="text-xs text-slate-400 mt-0.5">{batches.length} batch</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <th className="px-6 py-3">Nama Batch</th>
                  <th className="px-6 py-3">Jadwal</th>
                  <th className="px-6 py-3">Rumah</th>
                  <th className="px-6 py-3">Total Nominal</th>
                  <th className="px-6 py-3">Status</th>
                  {canManage && <th className="px-6 py-3 text-center">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {batches.map((batch) => (
                  <tr
                    key={batch.id}
                    onClick={() => setSelectedBatchId(batch.id)}
                    className={`hover:bg-slate-50 cursor-pointer ${selectedBatchId === batch.id ? 'bg-amber-50/60' : ''}`}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                        {batch.nama}
                        <ChevronRight className="w-3.5 h-3.5 text-amber-500" />
                      </div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase">{batch.periode}</div>
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-600">{getJadwalLabel(batch)}</td>
                    <td className="px-6 py-4 text-xs font-semibold text-slate-700">{itemCountByBatch(batch.id)} rumah</td>
                    <td className="px-6 py-4 text-xs font-semibold text-slate-800">Rp {totalByBatch(batch.id).toLocaleString('id-ID')}</td>
                    <td className="px-6 py-4">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          canManage && handleToggleBatchActive(batch);
                        }}
                        disabled={!canManage}
                        className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded uppercase transition-colors ${
                          batch.isActive ? 'text-emerald-600 bg-emerald-50 hover:bg-emerald-100' : 'text-slate-400 bg-slate-100 hover:bg-slate-200'
                        } ${!canManage ? 'cursor-default opacity-70' : ''}`}
                      >
                        {batch.isActive ? <ToggleRight className="w-3.5 h-3.5" /> : <ToggleLeft className="w-3.5 h-3.5" />}
                        {batch.isActive ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </td>
                    {canManage && (
                      <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleDownloadTemplate(batch.id)}
                            title="Download Template"
                            className="p-1 text-slate-400 hover:text-amber-600 transition-colors"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => triggerImport(batch.id)}
                            title="Import Excel"
                            className="p-1 text-slate-400 hover:text-amber-600 transition-colors"
                          >
                            <Upload className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleEditBatch(batch)} className="p-1 text-slate-400 hover:text-emerald-600 transition-colors">
                            <Pencil className="w-4 h-4" />
                          </button>
                          {canDelete && (
                            <button onClick={() => handleDeleteBatch(batch.id)} className="p-1 text-slate-400 hover:text-rose-600 transition-colors">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
                {batches.length === 0 && (
                  <tr>
                    <td colSpan={canManage ? 6 : 5} className="px-6 py-8 text-center text-slate-500 text-sm">
                      Belum ada batch. Tambahkan batch pertama di panel sebelah kanan, misal "Iuran Keamanan &amp; Parkir".
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {canManage && (
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm h-fit">
            <h4 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
              {editingBatchId ? <Pencil className="w-4 h-4 text-amber-500" /> : <Plus className="w-4 h-4 text-amber-500" />}
              {editingBatchId ? 'Edit Batch' : 'Tambah Batch Baru'}
            </h4>
            <form onSubmit={handleSubmitBatch} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Nama Batch</label>
                <input
                  type="text"
                  value={batchForm.nama || ''}
                  onChange={(e) => setBatchForm({ ...batchForm, nama: e.target.value })}
                  placeholder="Contoh: Iuran Keamanan & Parkir"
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
                      onClick={() => setBatchForm({ ...batchForm, periode })}
                      className={`text-[10px] font-bold border p-2 rounded-lg transition-colors ${
                        batchForm.periode === periode ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {periode}
                    </button>
                  ))}
                </div>
              </div>

              {batchForm.periode === 'Pekanan' && (
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Hari Penagihan</label>
                  <select
                    className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                    value={batchForm.hariPekanan || 'Senin'}
                    onChange={(e) => setBatchForm({ ...batchForm, hariPekanan: e.target.value as RumahDuesBatch['hariPekanan'] })}
                  >
                    {HARI_OPTIONS.map((hari) => (
                      <option key={hari} value={hari}>{hari}</option>
                    ))}
                  </select>
                </div>
              )}

              {(batchForm.periode === 'Bulanan' || batchForm.periode === 'Tahunan') && (
                <div className={batchForm.periode === 'Tahunan' ? 'grid grid-cols-2 gap-4' : ''}>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Tanggal Penagihan</label>
                    <select
                      className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                      value={batchForm.tanggalPenagihan || 1}
                      onChange={(e) => setBatchForm({ ...batchForm, tanggalPenagihan: parseInt(e.target.value) })}
                    >
                      {Array.from({ length: 31 }, (_, i) => i + 1).map((tgl) => (
                        <option key={tgl} value={tgl}>{tgl}</option>
                      ))}
                    </select>
                  </div>
                  {batchForm.periode === 'Tahunan' && (
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Bulan Penagihan</label>
                      <select
                        className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                        value={batchForm.bulanPenagihan || 1}
                        onChange={(e) => setBatchForm({ ...batchForm, bulanPenagihan: parseInt(e.target.value) })}
                      >
                        {BULAN_OPTIONS.map((bulan, i) => (
                          <option key={bulan} value={i + 1}>{bulan}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={batchForm.isActive !== false}
                  onChange={(e) => setBatchForm({ ...batchForm, isActive: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300 text-amber-500 focus:ring-amber-500/30"
                />
                <span className="text-xs font-semibold text-slate-600">Aktifkan batch ini untuk ditagihkan</span>
              </label>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-3 bg-amber-500 text-slate-900 font-bold rounded-xl text-sm shadow-lg shadow-amber-500/20 hover:bg-amber-400 transition-all"
                >
                  {editingBatchId ? 'Simpan Perubahan' : 'Tambah Batch'}
                </button>
                {editingBatchId && (
                  <button
                    type="button"
                    onClick={resetBatchForm}
                    className="px-4 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl text-sm hover:bg-slate-50 transition-all"
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Selected batch: house-level items */}
      {selectedBatch && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold flex items-center gap-2">
                <Home className="w-4 h-4 text-amber-500" />
                Daftar Rumah — {selectedBatch.nama}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {itemsInBatch.length} rumah · Total Rp {itemsInBatch.reduce((acc, i) => acc + i.nominal, 0).toLocaleString('id-ID')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canManage && (
                <>
                  <button
                    onClick={() => handleDownloadTemplate(selectedBatch.id)}
                    className="flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50 transition-all"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Template
                  </button>
                  <button
                    onClick={() => triggerImport(selectedBatch.id)}
                    className="flex items-center gap-2 px-3.5 py-2 bg-amber-500 text-slate-900 text-xs font-bold rounded-xl hover:bg-amber-400 transition-all shadow-sm shadow-amber-500/20"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Import
                  </button>
                </>
              )}
              <button
                onClick={() => setSelectedBatchId(null)}
                className="flex items-center gap-1.5 px-3 py-2 text-slate-400 hover:text-slate-600 text-xs font-bold transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                Tutup
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3">
            <div className="lg:col-span-2 overflow-x-auto border-r border-slate-100">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    <th className="px-6 py-3">Rumah</th>
                    <th className="px-6 py-3">PIC</th>
                    <th className="px-6 py-3">Deskripsi</th>
                    <th className="px-6 py-3">Nominal</th>
                    {canManage && <th className="px-6 py-3 text-center">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {itemsInBatch.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <div className="text-sm font-semibold text-slate-800">Blok {item.blok} No. {item.noRumah}</div>
                        {item.alamat && <div className="text-[11px] text-slate-400 mt-0.5">{item.alamat}</div>}
                      </td>
                      <td className="px-6 py-4 text-xs font-medium text-slate-600">{item.pic || '-'}</td>
                      <td className="px-6 py-4 text-xs text-slate-600">{item.deskripsi || '-'}</td>
                      <td className="px-6 py-4 text-xs font-semibold text-slate-800">Rp {item.nominal.toLocaleString('id-ID')}</td>
                      {canManage && (
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button onClick={() => handleEditItem(item)} className="p-1 text-slate-400 hover:text-emerald-600 transition-colors">
                              <Pencil className="w-4 h-4" />
                            </button>
                            {canDelete && (
                              <button onClick={() => handleDeleteItem(item.id)} className="p-1 text-slate-400 hover:text-rose-600 transition-colors">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                  {itemsInBatch.length === 0 && (
                    <tr>
                      <td colSpan={canManage ? 5 : 4} className="px-6 py-8 text-center text-slate-500 text-sm">
                        Belum ada rumah di batch ini. Download template, isi, lalu upload — atau tambah manual di sebelah kanan.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {canManage && (
              <div className="p-6">
                <h4 className="font-bold text-slate-900 mb-4 text-sm flex items-center gap-2">
                  {editingItemId ? <Pencil className="w-4 h-4 text-amber-500" /> : <Plus className="w-4 h-4 text-amber-500" />}
                  {editingItemId ? 'Edit Rumah' : 'Tambah Rumah Manual'}
                </h4>
                <form onSubmit={handleSubmitItem} className="space-y-3">
                  <div className="relative" ref={suggestionRef}>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Cari Warga (opsional)</label>
                    <input
                      type="text"
                      placeholder="Ketik nama kepala keluarga..."
                      value={residentSearch}
                      onChange={(e) => {
                        setResidentSearch(e.target.value);
                        setShowSuggestions(true);
                      }}
                      onFocus={() => setShowSuggestions(true)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-amber-500"
                    />
                    {showSuggestions && residentSearch && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-40 overflow-y-auto">
                        {residents
                          .filter((r) => r.kepalaKeluarga.toLowerCase().includes(residentSearch.toLowerCase()))
                          .slice(0, 8)
                          .map((r) => (
                            <button
                              key={r.id}
                              type="button"
                              className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 border-b border-slate-50 last:border-0"
                              onClick={() => {
                                setResidentSearch(r.kepalaKeluarga);
                                setItemForm({
                                  ...itemForm,
                                  residentId: r.id,
                                  blok: r.blok,
                                  noRumah: r.noRumah,
                                  alamat: r.alamat,
                                  pic: r.kepalaKeluarga
                                });
                                setShowSuggestions(false);
                              }}
                            >
                              <div className="font-semibold text-slate-800">{r.kepalaKeluarga}</div>
                              <div className="text-[10px] text-slate-400">Blok {r.blok}/{r.noRumah}</div>
                            </button>
                          ))}
                        {residents.filter((r) => r.kepalaKeluarga.toLowerCase().includes(residentSearch.toLowerCase())).length === 0 && (
                          <div className="px-3 py-2 text-[11px] text-slate-400 italic">Tidak ditemukan — isi manual di bawah.</div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Blok</label>
                      <input
                        type="text"
                        value={itemForm.blok || ''}
                        onChange={(e) => setItemForm({ ...itemForm, blok: e.target.value })}
                        className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">No Rumah</label>
                      <input
                        type="text"
                        value={itemForm.noRumah || ''}
                        onChange={(e) => setItemForm({ ...itemForm, noRumah: e.target.value })}
                        className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">PIC (Penanggung Jawab)</label>
                    <input
                      type="text"
                      value={itemForm.pic || ''}
                      onChange={(e) => setItemForm({ ...itemForm, pic: e.target.value })}
                      placeholder="Default: kepala keluarga"
                      className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Deskripsi</label>
                    <input
                      type="text"
                      value={itemForm.deskripsi || ''}
                      onChange={(e) => setItemForm({ ...itemForm, deskripsi: e.target.value })}
                      placeholder="Contoh: Parkir mobil + motor"
                      className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Nominal (Rp)</label>
                    <input
                      type="text"
                      value={displayNominal}
                      onChange={handleNominalChange}
                      placeholder="Contoh: 350.000"
                      className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                    />
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 bg-amber-500 text-slate-900 font-bold rounded-xl text-xs shadow-lg shadow-amber-500/20 hover:bg-amber-400 transition-all"
                    >
                      {editingItemId ? 'Simpan Perubahan' : 'Tambah Rumah'}
                    </button>
                    {editingItemId && (
                      <button
                        type="button"
                        onClick={resetItemForm}
                        className="px-3 py-2.5 border border-slate-200 text-slate-600 font-bold rounded-xl text-xs hover:bg-slate-50 transition-all"
                      >
                        Batal
                      </button>
                    )}
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      <input ref={fileInputRef} type="file" accept=".xlsx,.xls" onChange={handleUpload} className="hidden" />
      <AdminPasswordModal isOpen={isAdminPasswordModalOpen} onClose={onClose} onConfirm={onConfirm} />
    </div>
  );
};

export default IuranRumahPage;
