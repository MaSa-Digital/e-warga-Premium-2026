
import React from 'react';
import { sheetService } from '../services/sheetService';

const BankSampahPage: React.FC = () => {
  const deposits = sheetService.getBankSampah();
  const residents = sheetService.getResidents();
  
  const totalWeight = deposits.reduce((acc, curr) => acc + curr.weight, 0);
  const totalMoney = deposits.reduce((acc, curr) => acc + curr.totalValue, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Bank Sampah Digital</h1>
          <p className="text-slate-500 text-sm">Tabungan warga melalui pengelolaan sampah daur ulang.</p>
        </div>
        <button className="inline-flex items-center justify-center px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700 transition-all shadow-md">
           Setor Sampah Baru
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
         <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
            <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Total Terkumpul</h4>
            <div className="flex items-end gap-2">
               <span className="text-2xl font-bold text-slate-900">{totalWeight}</span>
               <span className="text-xs font-semibold text-slate-400 mb-1.5">Kilogram</span>
            </div>
         </div>
         <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
            <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Nilai Ekonomi</h4>
            <div className="flex items-end gap-2">
               <span className="text-2xl font-bold text-emerald-600">Rp {totalMoney.toLocaleString('id-ID')}</span>
            </div>
         </div>
         <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
            <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Nasabah Aktif</h4>
            <div className="flex items-end gap-2">
               <span className="text-2xl font-bold text-slate-900">{Array.from(new Set(deposits.map(d => d.residentId))).length}</span>
               <span className="text-xs font-semibold text-slate-400 mb-1.5">Warga</span>
            </div>
         </div>
         <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
            <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Carbon Offset</h4>
            <div className="flex items-end gap-2">
               <span className="text-2xl font-bold text-blue-600">{(totalWeight * 0.8).toFixed(1)}</span>
               <span className="text-xs font-semibold text-slate-400 mb-1.5">kg CO2</span>
            </div>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
           <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Riwayat Setoran</h3>
           </div>
           <div className="overflow-x-auto text-sm">
              <table className="w-full text-left">
                 <thead>
                    <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                       <th className="px-6 py-3">Nasabah</th>
                       <th className="px-6 py-3">Tanggal</th>
                       <th className="px-6 py-3">Jenis</th>
                       <th className="px-6 py-3 text-right">Berat (Kg)</th>
                       <th className="px-6 py-3 text-right">Nilai</th>
                    </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-100">
                    {deposits.map(d => {
                      const resident = residents.find(r => r.id === d.residentId);
                      return (
                        <tr key={d.id} className="hover:bg-slate-50/50">
                           <td className="px-6 py-4 font-semibold text-slate-700">{resident?.kepalaKeluarga || 'Warga'}</td>
                           <td className="px-6 py-4 text-slate-500">{d.date}</td>
                           <td className="px-6 py-4">
                              <span className="bg-blue-50 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded uppercase">{d.wasteType}</span>
                           </td>
                           <td className="px-6 py-4 text-right font-mono">{d.weight}</td>
                           <td className="px-6 py-4 text-right font-bold text-emerald-600">Rp {d.totalValue.toLocaleString('id-ID')}</td>
                        </tr>
                      );
                    })}
                 </tbody>
              </table>
           </div>
        </div>

        <div className="space-y-6">
           <div className="bg-slate-900 rounded-2xl p-6 text-white overflow-hidden relative">
              <div className="relative z-10">
                 <h4 className="font-bold text-lg mb-4">Update Harga Sampah</h4>
                 <div className="space-y-3">
                    <div className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/10">
                       <span className="text-xs text-slate-400">Plastik PET</span>
                       <span className="font-bold text-amber-400 text-sm">Rp 3.000 /kg</span>
                    </div>
                    <div className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/10">
                       <span className="text-xs text-slate-400">Kardus / Kertas</span>
                       <span className="font-bold text-amber-400 text-sm">Rp 1.500 /kg</span>
                    </div>
                    <div className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/10">
                       <span className="text-xs text-slate-400">Logam / Besi</span>
                       <span className="font-bold text-amber-400 text-sm">Rp 5.500 /kg</span>
                    </div>
                 </div>
              </div>
              <div className="absolute -bottom-8 -right-8 w-24 h-24 bg-amber-500/20 rounded-full blur-2xl" />
           </div>

           <div className="bg-emerald-50 rounded-2xl p-6 border border-emerald-100">
              <h4 className="font-bold text-emerald-900 text-sm mb-2">Tips Minggu Ini</h4>
              <p className="text-xs text-emerald-800 leading-relaxed">Pastikan wadah plastik dicuci bersih dan dikeringkan sebelum disetorkan ke bank sampah untuk menjaga kualitas daur ulang.</p>
           </div>
        </div>
      </div>
    </div>
  );
};

export default BankSampahPage;
