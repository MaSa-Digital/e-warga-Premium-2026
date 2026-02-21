
import React, { useState, useEffect } from 'react';
import { sheetService } from '../services/sheetService';
import { Resident, DueRecord, Announcement } from '../types';

const Dashboard: React.FC = () => {
  const [residents, setResidents] = useState<Resident[]>([]);
  const [dues, setDues] = useState<DueRecord[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [resData, duesData, annData] = await Promise.all([
          sheetService.getResidents(),
          sheetService.getDues(),
          sheetService.getAnnouncements()
        ]);
        setResidents(resData);
        setDues(duesData);
        setAnnouncements(annData.filter(a => a.showOnDashboard));
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const stats = [
    { label: 'Total Warga', value: residents.length, sub: 'Kepala Keluarga', color: 'bg-blue-500' },
    { label: 'Total Iuran Bulan Ini', value: 'Rp 4.250.000', sub: 'Target: Rp 5jt', color: 'bg-emerald-500' },
    { label: 'Pengumuman Aktif', value: announcements.length, sub: '7 hari terakhir', color: 'bg-amber-500' },
    { label: 'Warga Menunggak', value: '3', sub: 'Butuh follow up', color: 'bg-rose-500' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Dashboard Overview</h1>
        <p className="text-slate-500 mt-1">Pantau kondisi lingkungan Anda dalam satu layar.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 transition-transform hover:scale-[1.02]">
            <div className="flex items-center justify-between mb-4">
              <div className={`w-12 h-12 ${stat.color} bg-opacity-10 rounded-xl flex items-center justify-center`}>
                <div className={`w-3 h-3 ${stat.color} rounded-full`} />
              </div>
            </div>
            <h3 className="text-slate-500 text-sm font-medium">{stat.label}</h3>
            <p className="text-2xl font-bold text-slate-900 mt-1">{stat.value}</p>
            <p className="text-xs text-slate-400 mt-2 flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 text-emerald-500" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              {stat.sub}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-900">Pengumuman Terbaru</h3>
            <button className="text-xs font-bold text-amber-600 hover:text-amber-700">Lihat Semua</button>
          </div>
          <div className="p-6 space-y-4">
            {announcements.slice(0, 3).map((ann) => (
              <div key={ann.id} className="flex gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
                <div className="w-12 h-12 bg-white rounded-lg flex-shrink-0 flex flex-col items-center justify-center border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Oct</span>
                  <span className="text-lg font-bold text-slate-900">25</span>
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900 text-sm">{ann.title}</h4>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{ann.content}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h3 className="font-bold text-slate-900">Update Iuran Warga</h3>
          </div>
          <div className="p-6">
             <div className="flex flex-col items-center justify-center py-10 space-y-4">
                <div className="w-32 h-32 rounded-full border-8 border-slate-50 border-t-emerald-500 flex items-center justify-center">
                   <span className="text-xl font-bold text-slate-900">85%</span>
                </div>
                <p className="text-sm text-slate-500 text-center max-w-[200px]">Iuran terkumpul dari total 120 warga terdaftar.</p>
                <button className="px-6 py-2 bg-slate-900 text-white rounded-full text-xs font-bold hover:bg-slate-800 transition-colors shadow-lg">Tarik Laporan</button>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
