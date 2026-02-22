
import React, { useState, useEffect, useMemo } from 'react';
import { sheetService } from '../services/sheetService';
import { Resident, DueRecord, Announcement } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend 
} from 'recharts';
import { Users, Wallet, Bell, AlertTriangle } from 'lucide-react';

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

  const gangChartData = useMemo(() => {
    const gangCounts = residents.reduce((acc, res) => {
      const gang = res.gang || 'Lainnya';
      if (!acc[gang]) {
        acc[gang] = { LakiLaki: 0, Perempuan: 0 };
      }
      res.members.forEach(m => {
        if (m.jenisKelamin === 'Laki-Laki') acc[gang].LakiLaki++;
        else if (m.jenisKelamin === 'Perempuan') acc[gang].Perempuan++;
      });
      return acc;
    }, {} as Record<string, { LakiLaki: number, Perempuan: number }>);
    
    return Object.entries(gangCounts)
      .map(([name, counts]) => {
        const c = counts as { LakiLaki: number, Perempuan: number };
        return { 
          name, 
          'Laki-Laki': c.LakiLaki, 
          'Perempuan': c.Perempuan 
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [residents]);

  const ageChartData = useMemo(() => {
    const calculateAge = (birthDate: string) => {
      if (!birthDate) return 0;
      const today = new Date();
      const birth = new Date(birthDate);
      let age = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
        age--;
      }
      return age;
    };

    const buckets = {
      '0-12 (Anak)': 0,
      '13-18 (Remaja)': 0,
      '19-35 (Pemuda)': 0,
      '36-50 (Dewasa)': 0,
      '51+ (Lansia)': 0
    };

    residents.forEach(res => {
      res.members.forEach(member => {
        const age = calculateAge(member.tanggalLahir);
        if (age <= 12) buckets['0-12 (Anak)']++;
        else if (age <= 18) buckets['13-18 (Remaja)']++;
        else if (age <= 35) buckets['19-35 (Pemuda)']++;
        else if (age <= 50) buckets['36-50 (Dewasa)']++;
        else buckets['51+ (Lansia)']++;
      });
    });

    return Object.entries(buckets).map(([name, value]) => ({ name, value }));
  }, [residents]);

  const COLORS = ['#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#64748b'];

  const stats = [
    { label: 'Total Warga', value: residents.length, sub: 'Kepala Keluarga', color: 'bg-blue-500', icon: Users },
    { label: 'Total Iuran', value: `Rp ${dues.reduce((acc, curr) => acc + curr.amount, 0).toLocaleString('id-ID')}`, sub: 'Total Terkumpul', color: 'bg-emerald-500', icon: Wallet },
    { label: 'Pengumuman', value: announcements.length, sub: 'Aktif di Dashboard', color: 'bg-amber-500', icon: Bell },
    { label: 'Status Iuran', value: residents.filter(r => r.statusDues !== 'Lunas').length, sub: 'Belum Lunas', color: 'bg-rose-500', icon: AlertTriangle },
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Dashboard Overview</h1>
          <p className="text-slate-500 mt-1">Pantau statistik dan aktivitas lingkungan secara real-time.</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-widest bg-white px-4 py-2 rounded-xl border border-slate-100">
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
          System Active
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 transition-all hover:shadow-md group">
            <div className="flex items-center justify-between mb-4">
              <div className={`w-12 h-12 ${stat.color} bg-opacity-10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform`}>
                <stat.icon className={`w-6 h-6 ${stat.color.replace('bg-', 'text-')}`} />
              </div>
            </div>
            <h3 className="text-slate-500 text-sm font-medium">{stat.label}</h3>
            <p className="text-2xl font-bold text-slate-900 mt-1">{stat.value}</p>
            <p className="text-xs text-slate-400 mt-2 flex items-center gap-1">
              {stat.sub}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Chart: Data Per Gang */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-900">Distribusi Warga Per Gang</h3>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Seluruh Anggota</div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={gangChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px' }}
                />
                <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ fontSize: '10px', paddingBottom: '20px' }} />
                <Bar dataKey="Laki-Laki" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Perempuan" fill="#ec4899" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart: Distribusi Usia */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-900">Distribusi Usia Warga</h3>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Seluruh Anggota</div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={ageChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {ageChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px' }}
                />
                <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px', paddingTop: '20px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-900">Pengumuman Terbaru</h3>
            <button className="text-xs font-bold text-amber-600 hover:text-amber-700">Lihat Semua</button>
          </div>
          <div className="p-6 space-y-4">
            {announcements.length > 0 ? announcements.slice(0, 3).map((ann) => (
              <div key={ann.id} className="flex gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
                <div className="w-12 h-12 bg-white rounded-lg flex-shrink-0 flex flex-col items-center justify-center border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400">
                    {new Date(ann.date).toLocaleString('id-ID', { month: 'short' })}
                  </span>
                  <span className="text-lg font-bold text-slate-900">
                    {new Date(ann.date).getDate()}
                  </span>
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900 text-sm">{ann.title}</h4>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{ann.content}</p>
                </div>
              </div>
            )) : (
              <p className="text-sm text-slate-400 italic text-center py-8">Belum ada pengumuman aktif.</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h3 className="font-bold text-slate-900">Update Iuran Warga</h3>
          </div>
          <div className="p-6">
             <div className="flex flex-col items-center justify-center py-10 space-y-4">
                <div className="w-32 h-32 rounded-full border-8 border-slate-50 border-t-emerald-500 flex items-center justify-center">
                   <span className="text-xl font-bold text-slate-900">
                     {residents.length > 0 
                       ? Math.round((residents.filter(r => r.statusDues === 'Lunas').length / residents.length) * 100)
                       : 0}%
                   </span>
                </div>
                <p className="text-sm text-slate-500 text-center max-w-[200px]">Iuran lunas dari total {residents.length} warga terdaftar.</p>
                <button className="px-6 py-2 bg-slate-900 text-white rounded-full text-xs font-bold hover:bg-slate-800 transition-colors shadow-lg">Tarik Laporan</button>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
