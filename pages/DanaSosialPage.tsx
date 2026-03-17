
import React, { useState, useEffect, useRef } from 'react';
import { sheetService } from '../services/sheetService';
import { SocialFundRecord, Resident, Transaction } from '../types';
import { useProfile } from '../context/ProfileContext';
import AdminPasswordModal from '../components/AdminPasswordModal';
import { useAdminConfirm } from '../hooks/useAdminConfirm';

const DanaSosialPage: React.FC = () => {
  const [records, setRecords] = useState<SocialFundRecord[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const { profile } = useProfile();
  const suggestionRef = useRef<HTMLDivElement>(null);

  const {
    isAdminPasswordModalOpen,
    confirmAdmin,
    onConfirm,
    onClose
  } = useAdminConfirm();

  const [settings, setSettings] = useState({
    period: 'Sebulan', // 'Sebulan' | 'Setahun'
    maxTimes: 2
  });

  const [formData, setFormData] = useState({
    residentId: '',
    residentName: '',
    blok: '',
    noRumah: '',
    noKK: '',
    date: new Date().toISOString().split('T')[0],
    amount: 0,
    category: 'Sakit' as SocialFundRecord['category'],
    description: '',
    notes: ''
  });

  const [residentSearch, setResidentSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [socialData, residentData] = await Promise.all([
        sheetService.getSocialFunds(),
        sheetService.getResidents()
      ]);
      setRecords(socialData);
      setResidents(residentData.filter(r => r.status === 'Aktif'));
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const savedSettings = localStorage.getItem('social_fund_settings');
    if (savedSettings) {
      setSettings(JSON.parse(savedSettings));
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionRef.current && !suggestionRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectResident = (r: Resident) => {
    setFormData({
      ...formData,
      residentId: r.id,
      residentName: r.kepalaKeluarga,
      blok: r.blok,
      noRumah: r.noRumah,
      noKK: r.noKK
    });
    setResidentSearch(r.kepalaKeluarga);
    setShowSuggestions(false);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID').format(value);
  };

  const parseCurrency = (value: string) => {
    return Number(value.replace(/\D/g, ''));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.amount <= 0) {
      alert('Mohon lengkapi data dengan benar.');
      return;
    }

    // Validation: Max N times per period if resident is linked
    if (formData.residentId) {
      const inputDate = new Date(formData.date);
      const inputMonth = inputDate.getMonth();
      const inputYear = inputDate.getFullYear();

      const periodRecords = records.filter(r => {
        const rDate = new Date(r.date);
        if (settings.period === 'Sebulan') {
          return r.residentId === formData.residentId && 
                 rDate.getMonth() === inputMonth && 
                 rDate.getFullYear() === inputYear;
        } else {
          return r.residentId === formData.residentId && 
                 rDate.getFullYear() === inputYear;
        }
      });

      if (periodRecords.length >= settings.maxTimes) {
        alert(`Warga ${formData.residentName} sudah menerima Dana Sosial sebanyak ${settings.maxTimes} kali pada ${settings.period === 'Sebulan' ? 'bulan' : 'tahun'} ini. Batas maksimal adalah ${settings.maxTimes} kali per ${settings.period === 'Sebulan' ? 'bulan' : 'tahun'}.`);
        return;
      }
    }

    try {
      const kasId = 'KAS-' + Date.now().toString();
      const socialId = Date.now().toString();

      const newRecord: SocialFundRecord = {
        id: socialId,
        residentId: formData.residentId || 'MANUAL',
        residentName: formData.residentName,
        blok: formData.blok,
        noRumah: formData.noRumah,
        noKK: formData.noKK,
        date: formData.date,
        amount: formData.amount,
        category: formData.category,
        description: formData.description,
        notes: formData.notes,
        kasTransactionId: kasId
      };

      // 1. Add to Social Fund collection
      await sheetService.addSocialFund(newRecord);

      // 2. Automatically add to Kas RT as an expense
      // Format description: (Nama, Blok, Nomor Rumah, Keterangan Sakit, Deskripsi Jika ada)
      const kasDescription = `Dana Sosial: ${formData.residentName}, Blok ${formData.blok}, No ${formData.noRumah}, ${formData.category}${formData.description ? ` - ${formData.description}` : ''}`;
      
      const kasTransaction: Transaction = {
        id: kasId,
        date: formData.date,
        description: kasDescription,
        amount: formData.amount,
        type: 'Keluar',
        category: 'Dana Sosial',
        paymentMethod: 'Tunai'
      };
      await sheetService.addKasRT(kasTransaction);

      alert('Dana Sosial berhasil dicatat dan otomatis terintegrasi ke Kas RT.');
      setShowForm(false);
      setFormData({
        residentId: '',
        residentName: '',
        blok: '',
        noRumah: '',
        noKK: '',
        date: new Date().toISOString().split('T')[0],
        amount: 0,
        category: 'Sakit',
        description: '',
        notes: ''
      });
      setResidentSearch('');
      fetchData();
    } catch (error) {
      console.error('Error saving record:', error);
      alert('Gagal menyimpan data.');
    }
  };

  const handleDelete = async (record: SocialFundRecord) => {
    confirmAdmin(async () => {
      try {
        // 1. Delete from Social Fund
        await sheetService.deleteSocialFund(record.id);

        // 2. Delete from Kas RT if linked
        if (record.kasTransactionId) {
          await sheetService.deleteKasRT(record.kasTransactionId);
        }
        
        alert('Data berhasil dihapus dari Dana Sosial dan Kas RT.');
        fetchData();
      } catch (error) {
        console.error('Error deleting record:', error);
        alert('Terjadi kesalahan saat menghapus data.');
      }
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dana Sosial</h1>
          <p className="text-slate-500 text-sm">Manajemen bantuan sosial untuk warga RT {profile.rt}.</p>
        </div>
        {profile.role !== 'warga' && (
          <div className="flex gap-2">
            <button
              onClick={() => setShowSettings(true)}
              className="px-4 py-2 bg-white text-slate-700 border border-slate-200 rounded-xl font-bold text-sm hover:bg-slate-50 transition-all flex items-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Pengaturan
            </button>
            <button
              onClick={() => setShowForm(!showForm)}
              className="px-4 py-2 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all flex items-center gap-2"
            >
              {showForm ? 'Batal' : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Tambah Bantuan
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {showForm && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-in fade-in slide-in-from-top-4 duration-300">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Form Input Dana Sosial</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1 relative" ref={suggestionRef}>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Penerima (Warga)</label>
              <input
                type="text"
                required
                placeholder="Ketik nama warga..."
                value={residentSearch}
                onChange={(e) => {
                  const val = e.target.value;
                  setResidentSearch(val);
                  setFormData({ ...formData, residentName: val, residentId: '' });
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
              />
              {showSuggestions && residentSearch && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                  {residents
                    .filter(r => r.kepalaKeluarga.toLowerCase().includes(residentSearch.toLowerCase()))
                    .map(r => (
                      <button
                        key={r.id}
                        type="button"
                        className="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
                        onClick={() => handleSelectResident(r)}
                      >
                        <div className="font-bold text-slate-900">{r.kepalaKeluarga}</div>
                        <div className="text-[10px] text-slate-400">Blok {r.blok}/{r.noRumah} • {r.noKK}</div>
                      </button>
                    ))}
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">No Kartu Keluarga</label>
              <input
                type="text"
                readOnly
                value={formData.noKK}
                className="w-full px-4 py-2 bg-slate-100 border border-slate-100 rounded-xl text-sm outline-none text-slate-500 cursor-not-allowed"
                placeholder="Auto Sync"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Blok</label>
              <input
                type="text"
                required
                value={formData.blok}
                onChange={(e) => setFormData({ ...formData, blok: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
                placeholder="Contoh: A"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Nomor Rumah</label>
              <input
                type="text"
                required
                value={formData.noRumah}
                onChange={(e) => setFormData({ ...formData, noRumah: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
                placeholder="Contoh: 12"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tanggal</label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Jumlah (Rp)</label>
              <input
                type="text"
                required
                value={formData.amount > 0 ? formatCurrency(formData.amount) : ''}
                onChange={(e) => setFormData({ ...formData, amount: parseCurrency(e.target.value) })}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all font-bold"
                placeholder="0"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Kategori</label>
              <select
                required
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
              >
                <option value="Sakit">Sakit</option>
                <option value="Kematian">Kematian</option>
                <option value="Bencana">Bencana</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Keterangan</label>
              <input
                type="text"
                required
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
                placeholder="Contoh: Santunan rawat inap"
              />
            </div>

            <div className="space-y-1 md:col-span-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Catatan Tambahan (Opsional)</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all h-20"
                placeholder="..."
              />
            </div>

            <div className="md:col-span-2 pt-2">
              <button
                type="submit"
                className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20"
              >
                Simpan Dana Sosial
              </button>
            </div>
          </form>
        </div>
      )}

      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center shrink-0">
              <h2 className="text-xl font-bold text-slate-900">Pengaturan Penerimaan</h2>
              <button 
                onClick={() => setShowSettings(false)}
                className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500">Periode Penerimaan</label>
                <select 
                  value={settings.period} 
                  onChange={(e) => setSettings({...settings, period: e.target.value})} 
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-slate-900/20 outline-none"
                >
                  <option value="Sebulan">Sebulan</option>
                  <option value="Setahun">Setahun</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500">Maksimal Penerimaan per KK</label>
                <input 
                  type="number" 
                  min="1"
                  value={settings.maxTimes} 
                  onChange={(e) => setSettings({...settings, maxTimes: parseInt(e.target.value) || 1})} 
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-slate-900/20 outline-none" 
                />
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 flex justify-end gap-3">
              <button 
                onClick={() => setShowSettings(false)} 
                className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors"
              >
                Batal
              </button>
              <button 
                onClick={() => {
                  localStorage.setItem('social_fund_settings', JSON.stringify(settings));
                  setShowSettings(false);
                  alert('Pengaturan berhasil disimpan.');
                }} 
                className="px-5 py-2.5 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Tanggal</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Penerima</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Alamat</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Kategori</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Jumlah</th>
                {profile.role !== 'warga' && <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400 italic">Belum ada data dana sosial.</td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 text-sm text-slate-600 whitespace-nowrap">
                      {new Date(record.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-bold text-slate-900">{record.residentName}</div>
                      <div className="text-[10px] text-slate-400">KK: {record.noKK || '-'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs text-slate-600">Blok {record.blok || '-'}, No {record.noRumah || '-'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase ${
                        record.category === 'Kematian' ? 'bg-slate-900 text-white' :
                        record.category === 'Sakit' ? 'bg-amber-100 text-amber-700' :
                        record.category === 'Bencana' ? 'bg-rose-100 text-rose-700' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        {record.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-900 whitespace-nowrap">
                      Rp {record.amount.toLocaleString('id-ID')}
                    </td>
                    {profile.role !== 'warga' && (
                      <td className="px-6 py-4">
                        <button
                          onClick={() => handleDelete(record)}
                          className="p-2 text-slate-400 hover:text-rose-600 transition-colors"
                          title="Hapus"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      <AdminPasswordModal 
        isOpen={isAdminPasswordModalOpen}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    </div>
  );
};

export default DanaSosialPage;
