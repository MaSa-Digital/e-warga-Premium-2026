
import React, { useState, useEffect, useMemo } from 'react';
import { sheetService } from '../services/sheetService';
import { Resident, DueRecord, Announcement } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend, Label 
} from 'recharts';
import { Users, Bell, Home, Heart, Eye, X, ShieldCheck, Clock, AlertCircle } from 'lucide-react';
import { useProfile } from '../context/ProfileContext';

const Dashboard: React.FC = () => {
  const { profile } = useProfile();
  const [residents, setResidents] = useState<Resident[]>([]);
  const [dues, setDues] = useState<DueRecord[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);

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

  const activeResidents = residents.filter(r => r.status === 'Aktif' || !r.status);

  const gangChartData = useMemo(() => {
    const gangCounts = activeResidents.reduce((acc, res) => {
      const gang = (res.gang || 'Lainnya').trim().split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
      if (!acc[gang]) {
        acc[gang] = { LakiLaki: 0, Perempuan: 0 };
      }
      res.members.forEach(m => {
        if (m.status === 'Aktif' || !m.status) {
          const jk = (m.jenisKelamin || '').toLowerCase();
          if (jk.includes('laki')) acc[gang].LakiLaki++;
          else if (jk.includes('perempuan')) acc[gang].Perempuan++;
        }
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
  }, [activeResidents]);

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

    activeResidents.forEach(res => {
      res.members.forEach(member => {
        if (member.status === 'Aktif' || !member.status) {
          const age = calculateAge(member.tanggalLahir);
          if (age <= 12) buckets['0-12 (Anak)']++;
          else if (age <= 18) buckets['13-18 (Remaja)']++;
          else if (age <= 35) buckets['19-35 (Pemuda)']++;
          else if (age <= 50) buckets['36-50 (Dewasa)']++;
          else buckets['51+ (Lansia)']++;
        }
      });
    });

    return Object.entries(buckets).map(([name, value]) => ({ name, value }));
  }, [activeResidents]);

  const houseStatusChartData = useMemo(() => {
    const counts = activeResidents.reduce((acc, res) => {
      const status = res.statusRumah || 'Lainnya';
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [activeResidents]);

  const COLORS = ['#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#64748b', '#06b6d4', '#f43f5e'];

  const populationStats = useMemo(() => {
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

    let total = 0;
    let males = 0;
    let females = 0;
    let maleChildren = 0;
    let femaleChildren = 0;
    let janda = 0;
    let duda = 0;
    let meninggal = 0;

    residents.forEach(res => {
      res.members.forEach(m => {
        const isMeninggal = m.status === 'Meninggal' || res.status === 'Meninggal';
        if (isMeninggal) {
          meninggal++;
        }

        if (m.status === 'Aktif' || !m.status) {
          if (res.status === 'Aktif' || !res.status) {
            total++;
            const age = calculateAge(m.tanggalLahir);
            const jk = (m.jenisKelamin || '').toLowerCase();
            const status = (m.statusPerkawinan || '').toLowerCase();

            if (jk.includes('laki')) {
              males++;
              if (age <= 17) maleChildren++;
              if (status.includes('cerai') || status.includes('duda')) duda++;
            } else if (jk.includes('perempuan')) {
              females++;
              if (age <= 17) femaleChildren++;
              if (status.includes('cerai') || status.includes('janda')) janda++;
            }
          }
        }
      });
    });

    return { total, males, females, maleChildren, femaleChildren, janda, duda, meninggal };
  }, [residents]);

  const stats = [
    { label: 'Total Warga', value: activeResidents.length, sub: 'Kepala Keluarga', color: 'bg-blue-500', icon: Users },
    { label: 'Total Anggota', value: populationStats.total, sub: 'Seluruh Jiwa', color: 'bg-indigo-500', icon: Users },
    { label: 'Janda', value: populationStats.janda, sub: 'Status Cerai/Janda', color: 'bg-purple-500', icon: Heart },
    { label: 'Duda', value: populationStats.duda, sub: 'Status Cerai/Duda', color: 'bg-orange-500', icon: Heart },
    { label: 'Laki-Laki', value: populationStats.males, sub: 'Dewasa & Anak', color: 'bg-sky-500', icon: Users },
    { label: 'Perempuan', value: populationStats.females, sub: 'Dewasa & Anak', color: 'bg-pink-500', icon: Users },
    { label: 'Anak Laki-Laki', value: populationStats.maleChildren, sub: 'Usia ≤ 17 Thn', color: 'bg-cyan-500', icon: Users },
    { label: 'Anak Perempuan', value: populationStats.femaleChildren, sub: 'Usia ≤ 17 Thn', color: 'bg-rose-500', icon: Users },
    { label: 'Meninggal', value: populationStats.meninggal, sub: 'Data Warga Meninggal', color: 'bg-slate-500', icon: AlertCircle },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const userResident = residents.find(r => r.noKK === profile.appUser?.noKK);
  const isVerified = userResident?.status === 'Aktif';

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Welcome Section */}
      <div className="bg-slate-900 rounded-[32px] p-8 text-white relative overflow-hidden shadow-2xl shadow-slate-900/20">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl -mr-32 -mt-32" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl -ml-32 -mb-32" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl md:text-4xl font-black tracking-tight mb-2">
              Halo, <span className="text-amber-500">{profile.name}</span>!
            </h1>
            <p className="text-slate-400 max-w-md">
              Selamat datang di sistem E-Warga. {profile.role === 'warga' ? 'Pantau informasi iuran dan pengumuman lingkungan Anda di sini.' : 'Kelola data warga dan administrasi lingkungan dengan mudah.'}
            </p>
          </div>

          {profile.role === 'warga' && (
            <div className={`px-6 py-4 rounded-2xl flex items-center gap-4 border ${
              isVerified ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
            }`}>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                isVerified ? 'bg-emerald-500 text-slate-900' : 'bg-amber-500 text-slate-900'
              }`}>
                {isVerified ? <ShieldCheck className="w-6 h-6" /> : <Clock className="w-6 h-6" />}
              </div>
              <div>
                <p className="text-[10px] uppercase font-black tracking-widest opacity-60">Status Akun</p>
                <h4 className="font-bold text-lg">{isVerified ? 'Terverifikasi' : 'Menunggu Verifikasi'}</h4>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Pengumuman Terbaru */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-900">Pengumuman Terbaru</h3>
          <button className="text-xs font-bold text-amber-600 hover:text-amber-700">Lihat Semua</button>
        </div>
        <div className="p-6 space-y-4">
          {announcements.length > 0 ? announcements.slice(0, 3).map((ann) => (
            <div key={ann.id} className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
              <div className="w-12 h-12 bg-white rounded-lg flex-shrink-0 flex flex-col items-center justify-center border border-slate-200">
                <span className="text-[10px] uppercase font-bold text-slate-400">
                  {new Date(ann.date).toLocaleString('id-ID', { month: 'short' })}
                </span>
                <span className="text-lg font-bold text-slate-900">
                  {new Date(ann.date).getDate()}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-slate-900 text-sm truncate">{ann.title}</h4>
              </div>
              <button 
                onClick={() => setSelectedAnnouncement(ann)}
                className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                title="Lihat Detail"
              >
                <Eye className="w-5 h-5" />
              </button>
            </div>
          )) : (
            <p className="text-sm text-slate-400 italic text-center py-8">Belum ada pengumuman aktif.</p>
          )}
        </div>
      </div>

      {/* Detail Announcement Modal */}
      {selectedAnnouncement && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-300">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center text-amber-600">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Detail Pengumuman</h3>
                  <p className="text-xs text-slate-500">{new Date(selectedAnnouncement.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedAnnouncement(null)}
                className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-8">
              <h2 className="text-xl font-bold text-slate-900 mb-4">{selectedAnnouncement.title}</h2>
              <div className="prose prose-slate prose-sm max-w-none text-slate-600 leading-relaxed">
                {selectedAnnouncement.content.split('\n').map((line, i) => (
                  <p key={i} className="mb-2">{line}</p>
                ))}
              </div>
            </div>
            <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button 
                onClick={() => setSelectedAnnouncement(null)}
                className="px-6 py-2 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {profile.role !== 'warga' && (
        <>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Statistik Lingkungan</h1>
              <p className="text-slate-500 mt-1">Pantau statistik dan aktivitas lingkungan secara real-time.</p>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-widest bg-white px-4 py-2 rounded-xl border border-slate-100">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              System Active
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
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

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Chart: Status Rumah */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-slate-900">Status Rumah</h3>
                <Home className="w-5 h-5 text-slate-400" />
              </div>
              <div className="h-[300px] w-full relative" style={{ minHeight: 0, minWidth: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={houseStatusChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                      isAnimationActive={false}
                    >
                      {houseStatusChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[(index + 2) % COLORS.length]} />
                      ))}
                      <Label 
                        value={activeResidents.length} 
                        position="center" 
                        className="text-2xl font-bold fill-slate-900"
                        style={{ fontSize: '24px', fontWeight: 'bold' }}
                      />
                      <Label 
                        value="Rumah" 
                        position="center" 
                        dy={20}
                        className="text-[10px] fill-slate-400 uppercase font-bold"
                      />
                    </Pie>
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px' }}
                    />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px', paddingTop: '20px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart: Data Per Gang */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 lg:col-span-2">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-slate-900">Klasifikasi Warga Per Gang</h3>
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Seluruh Anggota</div>
              </div>
              <div className="h-[300px] w-full relative" style={{ minHeight: 0, minWidth: 0 }}>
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
                    <Bar dataKey="Laki-Laki" fill="#3b82f6" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    <Bar dataKey="Perempuan" fill="#ec4899" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart: Klasifikasi Usia */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-slate-900">Klasifikasi Usia Warga</h3>
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Seluruh Anggota</div>
              </div>
              <div className="h-[300px] w-full relative" style={{ minHeight: 0, minWidth: 0 }}>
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
                      isAnimationActive={false}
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
        </>
      )}
    </div>
  );
};

export default Dashboard;
