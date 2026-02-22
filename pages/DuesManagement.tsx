
import React, { useState, useEffect } from 'react';
import { sheetService } from '../services/sheetService';
import { Resident, DueRecord } from '../types';

const DuesManagement: React.FC = () => {
  const [residents, setResidents] = useState<Resident[]>([]);
  const [dues, setDues] = useState<DueRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('Semua Tipe');
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newDue, setNewDue] = useState<Partial<DueRecord>>({
    residentId: '',
    type: 'Bulanan',
    amount: 50000,
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    status: 'Lunas',
    date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [resData, duesData] = await Promise.all([
          sheetService.getResidents(),
          sheetService.getDues()
        ]);
        setResidents(resData);
        setDues(duesData);
        if (resData.length > 0) {
          setNewDue(prev => ({ ...prev, residentId: resData[0].id }));
        }
      } catch (error) {
        console.error('Error fetching dues data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resData, duesData] = await Promise.all([
        sheetService.getResidents(),
        sheetService.getDues()
      ]);
      setResidents(resData);
      setDues(duesData);
      if (resData.length > 0 && !editingId) {
        setNewDue(prev => ({ ...prev, residentId: resData[0].id }));
      }
    } catch (error) {
      console.error('Error fetching dues data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (due: DueRecord) => {
    setEditingId(due.id);
    setNewDue(due);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus data pembayaran ini?')) {
      try {
        await sheetService.deleteDue(id);
        fetchData();
      } catch (error) {
        console.error('Error deleting due:', error);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDue.residentId) return;

    const dueData: DueRecord = {
      id: editingId || Date.now().toString(),
      residentId: newDue.residentId,
      type: (newDue.type as 'Bulanan' | 'Gang' | 'Sampah') || 'Bulanan',
      amount: newDue.amount || 0,
      month: newDue.month || 1,
      year: newDue.year || 2023,
      status: 'Lunas',
      date: newDue.date || new Date().toISOString().split('T')[0]
    };

    try {
      if (editingId) {
        await sheetService.updateDue(dueData);
      } else {
        await sheetService.addDue(dueData);
      }
      
      setEditingId(null);
      setNewDue({
        residentId: residents[0]?.id || '',
        type: 'Bulanan',
        amount: 50000,
        month: new Date().getMonth() + 1,
        year: new Date().getFullYear(),
        status: 'Lunas',
        date: new Date().toISOString().split('T')[0]
      });
      
      await fetchData();
    } catch (error) {
      console.error('Error saving due:', error);
    }
  };

  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    setNewDue({ ...newDue, amount: parseInt(value) || 0 });
  };

  const displayAmount = newDue.amount ? newDue.amount.toLocaleString('id-ID') : '';

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const getResidentName = (id: string) => {
    return residents.find(r => r.id === id)?.kepalaKeluarga || 'Warga';
  };

  const filteredDues = dues.filter(due => {
    const matchesType = filterType === 'Semua Tipe' || due.type === filterType;
    const residentName = getResidentName(due.residentId).toLowerCase();
    const matchesSearch = residentName.includes(searchTerm.toLowerCase());
    return matchesType && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manajemen Iuran</h1>
          <p className="text-slate-500 text-sm">Monitor pembayaran bulanan, iuran gang, dan iuran sampah.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
           <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
             <h3 className="font-bold">Daftar Pembayaran</h3>
             <div className="flex flex-1 max-w-md gap-2">
               <div className="relative flex-1">
                 <input 
                   type="text" 
                   placeholder="Cari nama warga..." 
                   className="w-full pl-9 pr-4 py-1.5 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-amber-500/20 outline-none"
                   value={searchTerm}
                   onChange={(e) => setSearchTerm(e.target.value)}
                 />
                 <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 absolute left-3 top-2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                 </svg>
               </div>
               <select 
                className="text-xs font-semibold px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none bg-white"
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
               >
                 <option>Semua Tipe</option>
                 <option>Bulanan</option>
                 <option>Gang</option>
                 <option>Sampah</option>
               </select>
             </div>
           </div>
           <div className="overflow-x-auto">
             <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    <th className="px-6 py-3">Tanggal</th>
                    <th className="px-6 py-3">Warga</th>
                    <th className="px-6 py-3">Tipe Iuran</th>
                    <th className="px-6 py-3">Jumlah</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDues.map(due => (
                    <tr key={due.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 text-xs text-slate-500 font-medium">
                        {new Date(due.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-700">{getResidentName(due.residentId)}</td>
                      <td className="px-6 py-4 text-xs">{due.type}</td>
                      <td className="px-6 py-4 text-xs font-semibold">Rp {due.amount.toLocaleString('id-ID')}</td>
                      <td className="px-6 py-4"><span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded uppercase">{due.status}</span></td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button 
                            onClick={() => handleEdit(due)}
                            className="p-1 text-slate-400 hover:text-emerald-600 transition-colors"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button 
                            onClick={() => handleDelete(due.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredDues.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-slate-500 text-sm">Belum ada data pembayaran.</td>
                    </tr>
                  )}
                </tbody>
             </table>
           </div>
        </div>

        <div className="space-y-6">
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-xl">
             <h3 className="text-sm font-medium text-slate-400 mb-1">Total Saldo Kas</h3>
             <p className="text-3xl font-bold mb-4">Rp {dues.reduce((acc, curr) => acc + curr.amount, 0).toLocaleString('id-ID')}</p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
             <h4 className="font-bold text-slate-900 mb-4">{editingId ? 'Edit Pembayaran' : 'Input Pembayaran Baru'}</h4>
             <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Warga</label>
                  <select 
                    className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                    value={newDue.residentId}
                    onChange={e => setNewDue({...newDue, residentId: e.target.value})}
                  >
                    <option value="">Pilih Warga</option>
                    {residents.map(r => (
                      <option key={r.id} value={r.id}>{r.kepalaKeluarga} ({r.blok}/{r.noRumah})</option>
                    ))}
                  </select>
                </div>
                <div>
                   <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Tipe</label>
                   <div className="grid grid-cols-3 gap-2">
                      {['Bulanan', 'Gang', 'Sampah'].map(type => (
                        <button 
                          key={type}
                          type="button" 
                          onClick={() => setNewDue({...newDue, type: type as any})}
                          className={`text-[10px] font-bold border p-2 rounded-lg transition-colors ${newDue.type === type ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-200 hover:bg-slate-50'}`}
                        >
                          {type}
                        </button>
                      ))}
                   </div>
                </div>
                {newDue.type === 'Bulanan' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Bulan</label>
                      <select 
                        className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                        value={newDue.month}
                        onChange={e => setNewDue({...newDue, month: parseInt(e.target.value)})}
                      >
                        {months.map((m, i) => (
                          <option key={m} value={i + 1}>{m}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Tahun</label>
                      <select 
                        className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                        value={newDue.year}
                        onChange={e => setNewDue({...newDue, year: parseInt(e.target.value)})}
                      >
                        {[2023, 2024, 2025, 2026].map(y => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Jumlah (Rp)</label>
                  <input 
                    type="text"
                    className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                    value={displayAmount}
                    onChange={handleAmountChange}
                    placeholder="Contoh: 50.000"
                  />
                </div>
                <div className="flex gap-2">
                  <button 
                    type="submit"
                    className="flex-1 py-3 bg-amber-500 text-slate-900 font-bold rounded-xl text-sm shadow-lg shadow-amber-500/20 hover:bg-amber-400 transition-all"
                  >
                    {editingId ? 'Simpan Perubahan' : 'Simpan Transaksi'}
                  </button>
                  {editingId && (
                    <button 
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setNewDue({
                          residentId: residents[0]?.id || '',
                          type: 'Bulanan',
                          amount: 50000,
                          month: new Date().getMonth() + 1,
                          year: new Date().getFullYear(),
                          status: 'Lunas',
                          date: new Date().toISOString().split('T')[0]
                        });
                      }}
                      className="px-4 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl text-sm hover:bg-slate-50 transition-all"
                    >
                      Batal
                    </button>
                  )}
                </div>
             </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DuesManagement;
