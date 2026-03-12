
import React, { useState, useEffect } from 'react';
import { sheetService } from '../services/sheetService';
import { SocialFundRecord, Resident, Transaction } from '../types';
import { useProfile } from '../context/ProfileContext';

const DanaSosialPage: React.FC = () => {
  const [records, setRecords] = useState<SocialFundRecord[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const { profile } = useProfile();

  const [formData, setFormData] = useState({
    residentId: '',
    date: new Date().toISOString().split('T')[0],
    amount: 0,
    category: 'Sakit' as SocialFundRecord['category'],
    description: '',
    notes: ''
  });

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
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.residentId || formData.amount <= 0) {
      alert('Mohon lengkapi data dengan benar.');
      return;
    }

    const selectedResident = residents.find(r => r.id === formData.residentId);
    if (!selectedResident) return;

    // Validation: Max 2 times per month
    const inputDate = new Date(formData.date);
    const inputMonth = inputDate.getMonth();
    const inputYear = inputDate.getFullYear();

    const monthlyRecords = records.filter(r => {
      const rDate = new Date(r.date);
      return r.residentId === formData.residentId && 
             rDate.getMonth() === inputMonth && 
             rDate.getFullYear() === inputYear;
    });

    if (monthlyRecords.length >= 2) {
      alert(`Warga ${selectedResident.kepalaKeluarga} sudah menerima Dana Sosial sebanyak 2 kali pada bulan ini. Batas maksimal adalah 2 kali per bulan.`);
      return;
    }

    try {
      const newRecord: SocialFundRecord = {
        id: Date.now().toString(),
        residentId: formData.residentId,
        residentName: selectedResident.kepalaKeluarga,
        date: formData.date,
        amount: formData.amount,
        category: formData.category,
        description: formData.description,
        notes: formData.notes
      };

      // 1. Add to Social Fund collection
      await sheetService.addSocialFund(newRecord);

      // 2. Automatically add to Kas RT as an expense
      const kasTransaction: Transaction = {
        id: 'KAS-' + Date.now().toString(),
        date: formData.date,
        description: `Dana Sosial: ${formData.category} - ${selectedResident.kepalaKeluarga} (${formData.description})`,
        amount: formData.amount,
        type: 'Keluar',
        category: 'Sosial',
        paymentMethod: 'Tunai'
      };
      await sheetService.addKasRT(kasTransaction);

      alert('Dana Sosial berhasil dicatat dan otomatis terintegrasi ke Kas RT.');
      setShowForm(false);
      setFormData({
        residentId: '',
        date: new Date().toISOString().split('T')[0],
        amount: 0,
        category: 'Sakit',
        description: '',
        notes: ''
      });
      fetchData();
    } catch (error) {
      console.error('Error saving record:', error);
      alert('Gagal menyimpan data.');
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus data ini? Catatan di Kas RT tidak akan terhapus otomatis untuk menjaga integritas audit.')) {
      try {
        await sheetService.deleteSocialFund(id);
        fetchData();
      } catch (error) {
        console.error('Error deleting record:', error);
      }
    }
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
        )}
      </div>

      {showForm && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-in fade-in slide-in-from-top-4 duration-300">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Form Input Dana Sosial</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Penerima (Warga)</label>
              <select
                required
                value={formData.residentId}
                onChange={(e) => setFormData({ ...formData, residentId: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
              >
                <option value="">Pilih Warga</option>
                {residents.map(r => (
                  <option key={r.id} value={r.id}>{r.kepalaKeluarga} - {r.alamat}</option>
                ))}
              </select>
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
                type="number"
                required
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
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
            <div className="space-y-1 md:col-span-2">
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

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Tanggal</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Penerima</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Kategori</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Jumlah</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Keterangan</th>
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
                    <td className="px-6 py-4 text-sm text-slate-500 max-w-xs truncate">
                      {record.description}
                    </td>
                    {profile.role !== 'warga' && (
                      <td className="px-6 py-4">
                        <button
                          onClick={() => handleDelete(record.id)}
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
    </div>
  );
};

export default DanaSosialPage;
