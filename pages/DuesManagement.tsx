
import React from 'react';

const DuesManagement: React.FC = () => {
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
             <h3 className="font-bold">Daftar Pembayaran Oktober 2023</h3>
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
                  <tr className="hover:bg-slate-50">
                    <td className="px-6 py-4 text-sm font-medium text-slate-700">Budi Santoso</td>
                    <td className="px-6 py-4 text-xs">Bulanan</td>
                    <td className="px-6 py-4 text-xs font-semibold">Rp 50.000</td>
                    <td className="px-6 py-4"><span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded uppercase">Lunas</span></td>
                  </tr>
                   <tr className="hover:bg-slate-50">
                    <td className="px-6 py-4 text-sm font-medium text-slate-700">Andika Wijaya</td>
                    <td className="px-6 py-4 text-xs">Iuran Gang</td>
                    <td className="px-6 py-4 text-xs font-semibold">Rp 15.000</td>
                    <td className="px-6 py-4"><span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded uppercase">Menunggak</span></td>
                  </tr>
                </tbody>
             </table>
           </div>
        </div>

        <div className="space-y-6">
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-xl">
             <h3 className="text-sm font-medium text-slate-400 mb-1">Total Saldo Kas RW</h3>
             <p className="text-3xl font-bold mb-4">Rp 24.580.000</p>
             <div className="flex items-center gap-4 text-xs">
                <div className="flex-1 bg-white/10 p-3 rounded-xl border border-white/5">
                   <p className="text-slate-400 mb-1">Masuk (Bln Ini)</p>
                   <p className="font-bold text-emerald-400">+5.200k</p>
                </div>
                <div className="flex-1 bg-white/10 p-3 rounded-xl border border-white/5">
                   <p className="text-slate-400 mb-1">Keluar (Bln Ini)</p>
                   <p className="font-bold text-rose-400">-1.450k</p>
                </div>
             </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
             <h4 className="font-bold text-slate-900 mb-4">Input Pembayaran Baru</h4>
             <form className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Warga</label>
                  <select className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none">
                    <option>Pilih Warga</option>
                    <option>Budi Santoso (B4/12)</option>
                  </select>
                </div>
                <div>
                   <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Tipe</label>
                   <div className="grid grid-cols-3 gap-2">
                      <button type="button" className="text-[10px] font-bold border border-slate-200 p-2 rounded-lg hover:bg-slate-50">Bulanan</button>
                      <button type="button" className="text-[10px] font-bold border border-slate-200 p-2 rounded-lg hover:bg-slate-50">Gang</button>
                      <button type="button" className="text-[10px] font-bold border border-slate-200 p-2 rounded-lg hover:bg-slate-50">Sampah</button>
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
