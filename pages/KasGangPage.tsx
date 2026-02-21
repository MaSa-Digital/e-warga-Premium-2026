
import React, { useState, useEffect } from 'react';
import { sheetService } from '../services/sheetService';
import { KasGangRecord } from '../types';

const KasGangPage: React.FC = () => {
  const [gangRecords, setGangRecords] = useState<KasGangRecord[]>([]);
  const [loading, setLoading] = useState(true);
  
  const gangs = ['Mawar', 'Melati', 'Kenanga', 'Anggrek'];

  useEffect(() => {
    const fetchRecords = async () => {
      try {
        const data = await sheetService.getKasGang();
        setGangRecords(data);
      } catch (error) {
        console.error('Error fetching gang records:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchRecords();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kas Khusus Gang</h1>
          <p className="text-slate-500 text-sm">Pengelolaan dana iuran per-lorong / gang warga.</p>
        </div>
        <div className="flex gap-2">
           <button className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold hover:bg-slate-50">Cetak Laporan</button>
           <button className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 shadow-lg shadow-emerald-600/20">Tambah Iuran Gang</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {gangs.map((gang) => {
          const gangTotal = gangRecords
            .filter(r => r.gangName === gang)
            .reduce((acc, curr) => curr.type === 'Masuk' ? acc + curr.amount : acc - curr.amount, 0);

          return (
            <div key={gang} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:border-emerald-200 transition-all cursor-pointer group">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Gg. {gang}</span>
              </div>
              <h3 className="text-sm font-semibold text-slate-500 mb-1">Saldo Tersedia</h3>
              <p className="text-xl font-bold text-slate-900">Rp {gangTotal.toLocaleString('id-ID')}</p>
              <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between">
                <span className="text-[10px] font-bold text-emerald-600">Terpakai 20%</span>
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100">
           <h3 className="font-bold text-slate-900">Log Transaksi Gabungan Gang</h3>
        </div>
        <div className="overflow-x-auto">
           <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <th className="px-6 py-3">Gang</th>
                  <th className="px-6 py-3">Tanggal</th>
                  <th className="px-6 py-3">Keterangan</th>
                  <th className="px-6 py-3 text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {gangRecords.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4 font-bold text-slate-900">Gg. {r.gangName}</td>
                    <td className="px-6 py-4 text-slate-500">{r.date}</td>
                    <td className="px-6 py-4 text-slate-700">{r.description}</td>
                    <td className={`px-6 py-4 text-right font-bold ${r.type === 'Masuk' ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {r.type === 'Masuk' ? '+' : '-'}Rp {r.amount.toLocaleString('id-ID')}
                    </td>
                  </tr>
                ))}
              </tbody>
           </table>
        </div>
      </div>
    </div>
  );
};

export default KasGangPage;
