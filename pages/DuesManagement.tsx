
import React, { useState, useEffect } from 'react';
import { sheetService } from '../services/sheetService';
import { Resident, DueRecord } from '../types';

const DuesManagement: React.FC = () => {
  const [residents, setResidents] = useState<Resident[]>([]);
  const [dues, setDues] = useState<DueRecord[]>([]);
  const [loading, setLoading] = useState(true);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDue.residentId) return;

    const dueData: DueRecord = {
      id: Date.now().toString(),
      residentId: newDue.residentId,
      type: (newDue.type as 'Bulanan' | 'Gang' | 'Sampah') || 'Bulanan',
      amount: newDue.amount || 0,
      month: newDue.month || 1,
      year: newDue.year || 2023,
      status: 'Lunas',
      date: new Date().toISOString().split('T')[0]
    };

    try {
      await sheetService.addDue(dueData);
      const data = await sheetService.getDues();
      setDues(data);
    } catch (error) {
      console.error('Error saving due:', error);
    }
  };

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
           <div className="p-6 border-b border-slate-100 flex items-center justify-between">
             <h3 className="font-bold">Daftar Pembayaran</h3>
             <div className="flex gap-2">
               <select className="text-xs font-semibold px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none">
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
                    <th className="px-6 py-3">Warga</th>
                    <th className="px-6 py-3">Tipe Iuran</th>
                    <th className="px-6 py-3">Jumlah</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dues.map(due => (
                    <tr key={due.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 text-sm font-medium text-slate-700">{getResidentName(due.residentId)}</td>
                      <td className="px-6 py-4 text-xs">{due.type}</td>
                      <td className="px-6 py-4 text-xs font-semibold">Rp {due.amount.toLocaleString('id-ID')}</td>
                      <td className="px-6 py-4"><span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded uppercase">{due.status}</span></td>
                    </tr>
                  ))}
                  {dues.length === 0 && (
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
             <h4 className="font-bold text-slate-900 mb-4">Input Pembayaran Baru</h4>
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
                <button className="w-full py-3 bg-amber-500 text-slate-900 font-bold rounded-xl text-sm shadow-lg shadow-amber-500/20 hover:bg-amber-400 transition-all">
                  Simpan Transaksi
                </button>
             </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DuesManagement;
