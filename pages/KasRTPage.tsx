
import React from 'react';
import { sheetService } from '../services/sheetService';

const KasRTPage: React.FC = () => {
  const transactions = sheetService.getKasRT();
  const balance = transactions.reduce((acc, curr) => 
    curr.type === 'Masuk' ? acc + curr.amount : acc - curr.amount, 0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kas RT 04</h1>
          <p className="text-slate-500 text-sm">Laporan keuangan operasional Rukun Tetangga.</p>
        </div>
        <button className="inline-flex items-center justify-center px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 transition-all shadow-md">
          Catat Transaksi
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 bg-gradient-to-br from-indigo-600 to-indigo-800 p-6 rounded-2xl text-white shadow-lg">
          <p className="text-xs font-semibold text-indigo-200 uppercase tracking-widest mb-1">Total Saldo Kas RT</p>
          <h2 className="text-3xl font-bold">Rp {balance.toLocaleString('id-ID')}</h2>
          <div className="mt-6 space-y-3">
             <div className="flex justify-between text-xs">
               <span className="text-indigo-200">Bulan Ini (Masuk)</span>
               <span className="font-bold text-emerald-400">+Rp 1.250k</span>
             </div>
             <div className="flex justify-between text-xs">
               <span className="text-indigo-200">Bulan Ini (Keluar)</span>
               <span className="font-bold text-rose-300">-Rp 320k</span>
             </div>
          </div>
        </div>

        <div className="md:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50">
            <h3 className="font-bold text-slate-900 text-sm">Transaksi Terkini</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-white text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <th className="px-6 py-3">Tanggal</th>
                  <th className="px-6 py-3">Deskripsi</th>
                  <th className="px-6 py-3">Tipe</th>
                  <th className="px-6 py-3 text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4 text-xs text-slate-500">{t.date}</td>
                    <td className="px-6 py-4 text-sm font-medium text-slate-700">{t.description}</td>
                    <td className="px-6 py-4">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${t.type === 'Masuk' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                        {t.type}
                      </span>
                    </td>
                    <td className={`px-6 py-4 text-sm font-bold text-right ${t.type === 'Masuk' ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {t.type === 'Masuk' ? '+' : '-'}Rp {t.amount.toLocaleString('id-ID')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default KasRTPage;
