import React, { useState, useEffect, useMemo } from 'react';
import { sheetService } from '../services/sheetService';
import { WasteDeposit, GarbageSchedule, Transaction, MudikRecord, Package, GuestBookEntry, Resident } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const ReportChartsPage: React.FC = () => {
  const [deposits, setDeposits] = useState<WasteDeposit[]>([]);
  const [schedules, setSchedules] = useState<GarbageSchedule[]>([]);
  const [kasRT, setKasRT] = useState<Transaction[]>([]);
  const [mudik, setMudik] = useState<MudikRecord[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [guestbook, setGuestbook] = useState<GuestBookEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Bank Sampah Filter
  const [bankSampahYear, setBankSampahYear] = useState(new Date().getFullYear().toString());
  const [bankSampahGang, setBankSampahGang] = useState('Gang 3');

  // Jadwal Sampah Filter
  const [scheduleMonth, setScheduleMonth] = useState((new Date().getMonth() + 1).toString());
  const [scheduleYear, setScheduleYear] = useState(new Date().getFullYear().toString());

  // Kas RT Filter
  const [kasRTMonth, setKasRTMonth] = useState((new Date().getMonth() + 1).toString());
  const [kasRTYear, setKasRTYear] = useState(new Date().getFullYear().toString());

  // Mudik Filter
  const [mudikYear, setMudikYear] = useState(new Date().getFullYear().toString());

  // Package Filter
  const [packageYear, setPackageYear] = useState(new Date().getFullYear().toString());

  // Guestbook Filter
  const [guestbookYear, setGuestbookYear] = useState(new Date().getFullYear().toString());

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [depositsData, schedulesData, kasRTData, mudikData, packagesData, guestbookData, residentsData] = await Promise.all([
          sheetService.getBankSampah(),
          sheetService.getGarbageSchedules(),
          sheetService.getKasRT(),
          sheetService.getMudikRecords(),
          sheetService.getPackages(),
          sheetService.getGuestBookEntries(),
          sheetService.getResidents()
        ]);
        setDeposits(depositsData);
        setSchedules(schedulesData);
        setKasRT(kasRTData);
        setMudik(mudikData);
        setPackages(packagesData);
        setGuestbook(guestbookData);
        setResidents(residentsData);
      } catch (error) {
        console.error('Error fetching report data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // --- Bank Sampah Chart Logic ---
  const bankSampahChartData = useMemo(() => {
    const monthlyData: { [key: string]: { name: string; Pemasukan: number; Pengeluaran: number; sortKey: string } } = {};

    let filteredForChart = deposits;
    
    if (bankSampahYear !== 'Semua') {
      filteredForChart = filteredForChart.filter(d => new Date(d.date).getFullYear().toString() === bankSampahYear);
    }
    
    if (bankSampahGang !== 'Semua') {
      filteredForChart = filteredForChart.filter(d => d.gang === bankSampahGang);
    }

    filteredForChart.forEach(d => {
      const date = new Date(d.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthName = date.toLocaleString('id-ID', { month: 'short', year: 'numeric' });

      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { name: monthName, Pemasukan: 0, Pengeluaran: 0, sortKey: monthKey };
      }

      if (d.transactionType === 'Pemasukan') {
        monthlyData[monthKey].Pemasukan += d.totalValue;
      } else {
        monthlyData[monthKey].Pengeluaran += d.totalValue;
      }
    });

    return Object.values(monthlyData).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  }, [deposits, bankSampahYear, bankSampahGang]);

  const availableBankSampahYears = Array.from(new Set(deposits.map(d => new Date(d.date).getFullYear().toString()))).sort().reverse();
  
  const availableGangs = Array.from(new Set(deposits.map(d => d.gang).filter(Boolean))).sort();


  // --- Jadwal Sampah Chart Logic ---
  const scheduleChartData = useMemo(() => {
    // Filter by Year first
    let filtered = schedules.filter(s => new Date(s.date).getFullYear().toString() === scheduleYear);

    if (scheduleMonth === 'Semua') {
      // Group by Month
      const monthlyData: { [key: string]: { name: string; Jumlah: number; sortKey: number } } = {};
      
      // Initialize all months for the selected year
      for (let i = 1; i <= 12; i++) {
        const monthName = new Date(Number(scheduleYear), i - 1, 1).toLocaleString('id-ID', { month: 'short' });
        monthlyData[i] = { name: monthName, Jumlah: 0, sortKey: i };
      }

      filtered.forEach(s => {
        const month = new Date(s.date).getMonth() + 1;
        if (monthlyData[month]) {
          monthlyData[month].Jumlah += 1;
        }
      });

      return Object.values(monthlyData).sort((a, b) => a.sortKey - b.sortKey);

    } else {
      // Filter by Month and Group by Date
      filtered = filtered.filter(s => (new Date(s.date).getMonth() + 1).toString() === scheduleMonth);
      
      const dailyData: { [key: string]: { name: string; Jumlah: number; sortKey: string } } = {};

      filtered.forEach(s => {
        const date = s.date; // YYYY-MM-DD
        const day = new Date(date).getDate().toString();
        
        if (!dailyData[date]) {
          dailyData[date] = { name: day, Jumlah: 0, sortKey: date };
        }
        dailyData[date].Jumlah += 1;
      });

      // Sort by date
      return Object.values(dailyData).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
    }
  }, [schedules, scheduleYear, scheduleMonth]);

  const availableScheduleYears = Array.from(new Set(schedules.map(s => new Date(s.date).getFullYear().toString()))).sort().reverse();
  if (!availableScheduleYears.includes(new Date().getFullYear().toString())) {
    availableScheduleYears.unshift(new Date().getFullYear().toString());
  }

  // --- Kas RT Chart Logic ---
  const kasRTChartData = useMemo(() => {
    let filtered = kasRT;

    if (kasRTYear !== 'Semua') {
      filtered = filtered.filter(t => new Date(t.date).getFullYear().toString() === kasRTYear);
    }

    if (kasRTYear === 'Semua') {
      // Group by YYYY-MM
      const monthlyData: { [key: string]: { name: string; Pemasukan: number; Pengeluaran: number; sortKey: string } } = {};
      
      filtered.forEach(t => {
        const date = new Date(t.date);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        const monthName = date.toLocaleString('id-ID', { month: 'short', year: 'numeric' });
        
        if (!monthlyData[monthKey]) {
          monthlyData[monthKey] = { name: monthName, Pemasukan: 0, Pengeluaran: 0, sortKey: monthKey };
        }
        
        if (t.type === 'Masuk') {
          monthlyData[monthKey].Pemasukan += t.amount;
        } else {
          monthlyData[monthKey].Pengeluaran += t.amount;
        }
      });

      return Object.values(monthlyData).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
    }

    if (kasRTMonth === 'Semua') {
      // Group by Month
      const monthlyData: { [key: string]: { name: string; Pemasukan: number; Pengeluaran: number; sortKey: number } } = {};
      
      // Initialize all months for the selected year
      for (let i = 1; i <= 12; i++) {
        const monthName = new Date(Number(kasRTYear), i - 1, 1).toLocaleString('id-ID', { month: 'short' });
        monthlyData[i] = { name: monthName, Pemasukan: 0, Pengeluaran: 0, sortKey: i };
      }

      filtered.forEach(t => {
        const month = new Date(t.date).getMonth() + 1;
        if (monthlyData[month]) {
          if (t.type === 'Masuk') {
            monthlyData[month].Pemasukan += t.amount;
          } else {
            monthlyData[month].Pengeluaran += t.amount;
          }
        }
      });

      return Object.values(monthlyData).sort((a, b) => a.sortKey - b.sortKey);

    } else {
      // Filter by Month and Group by Date
      filtered = filtered.filter(t => (new Date(t.date).getMonth() + 1).toString() === kasRTMonth);
      
      const dailyData: { [key: string]: { name: string; Pemasukan: number; Pengeluaran: number; sortKey: string } } = {};

      filtered.forEach(t => {
        const date = t.date; // YYYY-MM-DD
        const day = new Date(date).getDate().toString();
        
        if (!dailyData[date]) {
          dailyData[date] = { name: day, Pemasukan: 0, Pengeluaran: 0, sortKey: date };
        }
        
        if (t.type === 'Masuk') {
          dailyData[date].Pemasukan += t.amount;
        } else {
          dailyData[date].Pengeluaran += t.amount;
        }
      });

      // Sort by date
      return Object.values(dailyData).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
    }
  }, [kasRT, kasRTYear, kasRTMonth]);

  const availableKasRTYears = Array.from(new Set(kasRT.map(t => new Date(t.date).getFullYear().toString()))).sort().reverse();
  if (!availableKasRTYears.includes(new Date().getFullYear().toString())) {
    availableKasRTYears.unshift(new Date().getFullYear().toString());
  }

  // --- Mudik Chart Logic ---
  const mudikChartData = useMemo(() => {
    const gangData: { [key: string]: { name: string; Mudik: number; TidakMudik: number; sortKey: string } } = {};

    // Inisialisasi data gang dari seluruh warga aktif
    const activeResidents = residents.filter(r => r.status === 'Aktif');
    activeResidents.forEach(r => {
      const gangName = r.gang || 'Tanpa Gang';
      if (!gangData[gangName]) {
        gangData[gangName] = { name: gangName, Mudik: 0, TidakMudik: 0, sortKey: gangName };
      }
      // Awalnya semua warga dianggap tidak mudik
      gangData[gangName].TidakMudik += 1;
    });

    const validMudik = mudik.filter(m => m.status !== 'Tidak Mudik' && m.startDate);

    const filtered = mudikYear === 'Semua' 
      ? validMudik 
      : validMudik.filter(m => new Date(m.startDate).getFullYear().toString() === mudikYear);

    filtered.forEach(m => {
      const gangName = m.gang || 'Tanpa Gang';
      if (!gangData[gangName]) {
        gangData[gangName] = { name: gangName, Mudik: 0, TidakMudik: 0, sortKey: gangName };
      }
      
      gangData[gangName].Mudik += 1;
      // Kurangi jumlah Tidak Mudik karena warga ini mudik
      if (gangData[gangName].TidakMudik > 0) {
        gangData[gangName].TidakMudik -= 1;
      }
    });

    return Object.values(gangData).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  }, [mudik, mudikYear, residents]);

  const mudikRatioData = useMemo(() => {
    const validMudik = mudik.filter(m => m.status !== 'Tidak Mudik' && m.startDate);
    const filteredMudik = mudikYear === 'Semua' 
      ? validMudik 
      : validMudik.filter(m => new Date(m.startDate).getFullYear().toString() === mudikYear);
    
    // Asumsikan 1 record mudik = 1 keluarga/warga yang mudik.
    // Total warga (KK) yang aktif
    const totalWarga = residents.filter(r => r.status === 'Aktif').length;
    const totalMudik = filteredMudik.length;
    const totalTidakMudik = Math.max(0, totalWarga - totalMudik);

    return [
      { name: 'Mudik', value: totalMudik, color: '#f59e0b' },
      { name: 'Tidak Mudik', value: totalTidakMudik, color: '#10b981' }
    ];
  }, [mudik, mudikYear, residents]);

  const availableMudikYears = Array.from(new Set(mudik.filter(m => m.status !== 'Tidak Mudik' && m.startDate).map(m => new Date(m.startDate).getFullYear().toString()))).sort().reverse();
  if (!availableMudikYears.includes(new Date().getFullYear().toString())) {
    availableMudikYears.unshift(new Date().getFullYear().toString());
  }

  // --- Package Chart Logic ---
  const packageChartData = useMemo(() => {
    const monthlyData: { [key: string]: { name: string; Jumlah: number; sortKey: string } } = {};

    const filtered = packageYear === 'Semua' 
      ? packages 
      : packages.filter(p => new Date(p.date).getFullYear().toString() === packageYear);

    filtered.forEach(p => {
      const date = new Date(p.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthName = date.toLocaleString('id-ID', { month: 'short', year: 'numeric' });

      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { name: monthName, Jumlah: 0, sortKey: monthKey };
      }
      monthlyData[monthKey].Jumlah += 1;
    });

    return Object.values(monthlyData).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  }, [packages, packageYear]);

  const availablePackageYears = Array.from(new Set(packages.map(p => new Date(p.date).getFullYear().toString()))).sort().reverse();

  // --- Guestbook Chart Logic ---
  const guestbookChartData = useMemo(() => {
    const monthlyData: { [key: string]: { name: string; Jumlah: number; sortKey: string } } = {};

    const filtered = guestbookYear === 'Semua' 
      ? guestbook 
      : guestbook.filter(g => new Date(g.date).getFullYear().toString() === guestbookYear);

    filtered.forEach(g => {
      const date = new Date(g.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthName = date.toLocaleString('id-ID', { month: 'short', year: 'numeric' });

      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { name: monthName, Jumlah: 0, sortKey: monthKey };
      }
      monthlyData[monthKey].Jumlah += 1;
    });

    return Object.values(monthlyData).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  }, [guestbook, guestbookYear]);

  const availableGuestbookYears = Array.from(new Set(guestbook.map(g => new Date(g.date).getFullYear().toString()))).sort().reverse();


  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Grafik Laporan</h1>
        <p className="text-slate-500 text-sm">Visualisasi data Bank Sampah, Jadwal Pengangkutan, dan Kas RT.</p>
      </div>

      {/* Bank Sampah Chart */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-bold text-slate-900">Statistik Bank Sampah</h3>
          <div className="flex gap-2">
            <select
              value={bankSampahGang}
              onChange={(e) => setBankSampahGang(e.target.value)}
              className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-emerald-500 bg-slate-50 font-medium text-slate-700"
            >
              <option value="Semua">Semua Gang</option>
              {availableGangs.map(gang => (
                <option key={gang} value={gang}>{gang}</option>
              ))}
            </select>
            <select
              value={bankSampahYear}
              onChange={(e) => setBankSampahYear(e.target.value)}
              className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-emerald-500 bg-slate-50 font-medium text-slate-700"
            >
              <option value="Semua">Semua Tahun</option>
              {availableBankSampahYears.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height={400}>
            <BarChart
              data={bankSampahChartData}
              margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fill: '#64748b', angle: -90, textAnchor: 'end' }} 
                interval={0}
                height={80}
              />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(value) => `Rp ${value.toLocaleString('id-ID', { notation: 'compact' })}`} />
              <Tooltip 
                formatter={(value: number) => [`Rp ${value.toLocaleString('id-ID')}`, '']}
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Legend wrapperStyle={{ paddingTop: '20px' }} />
              <Bar dataKey="Pemasukan" fill="#10b981" radius={[4, 4, 0, 0]} name="Pemasukan" />
              <Bar dataKey="Pengeluaran" fill="#e11d48" radius={[4, 4, 0, 0]} name="Pengeluaran" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Jadwal Sampah Chart */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
          <h3 className="font-bold text-slate-900">Frekuensi Pengangkutan Sampah</h3>
          <div className="flex gap-2">
            <select
              value={scheduleMonth}
              onChange={(e) => setScheduleMonth(e.target.value)}
              className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-amber-500 bg-slate-50 font-medium text-slate-700"
            >
              <option value="Semua">Semua Bulan</option>
              <option value="1">Januari</option>
              <option value="2">Februari</option>
              <option value="3">Maret</option>
              <option value="4">April</option>
              <option value="5">Mei</option>
              <option value="6">Juni</option>
              <option value="7">Juli</option>
              <option value="8">Agustus</option>
              <option value="9">September</option>
              <option value="10">Oktober</option>
              <option value="11">November</option>
              <option value="12">Desember</option>
            </select>
            <select
              value={scheduleYear}
              onChange={(e) => setScheduleYear(e.target.value)}
              className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-amber-500 bg-slate-50 font-medium text-slate-700"
            >
              {availableScheduleYears.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height={400}>
            <BarChart
              data={scheduleChartData}
              margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fill: '#64748b', angle: -90, textAnchor: 'end' }} 
                interval={0}
                height={80}
                label={{ value: scheduleMonth === 'Semua' ? 'Bulan' : 'Tanggal', position: 'insideBottom', offset: -10, fontSize: 10, fill: '#94a3b8' }}
              />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} allowDecimals={false} />
              <Tooltip 
                cursor={{ fill: '#f8fafc' }}
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Legend wrapperStyle={{ paddingTop: '20px' }} />
              <Bar dataKey="Jumlah" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Jumlah Pengangkutan" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Kas RT Chart */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
          <h3 className="font-bold text-slate-900">Statistik Kas RT</h3>
          <div className="flex gap-2">
            <select
              value={kasRTMonth}
              onChange={(e) => setKasRTMonth(e.target.value)}
              disabled={kasRTYear === 'Semua'}
              className={`px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-blue-500 bg-slate-50 font-medium text-slate-700 ${kasRTYear === 'Semua' ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <option value="Semua">Semua Bulan</option>
              <option value="1">Januari</option>
              <option value="2">Februari</option>
              <option value="3">Maret</option>
              <option value="4">April</option>
              <option value="5">Mei</option>
              <option value="6">Juni</option>
              <option value="7">Juli</option>
              <option value="8">Agustus</option>
              <option value="9">September</option>
              <option value="10">Oktober</option>
              <option value="11">November</option>
              <option value="12">Desember</option>
            </select>
            <select
              value={kasRTYear}
              onChange={(e) => setKasRTYear(e.target.value)}
              className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-blue-500 bg-slate-50 font-medium text-slate-700"
            >
              <option value="Semua">Semua Tahun</option>
              {availableKasRTYears.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height={400}>
            <BarChart
              data={kasRTChartData}
              margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fill: '#64748b', angle: -90, textAnchor: 'end' }} 
                interval={0}
                height={80}
                label={{ value: kasRTMonth === 'Semua' ? 'Bulan' : 'Tanggal', position: 'insideBottom', offset: -10, fontSize: 10, fill: '#94a3b8' }}
              />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(value) => `Rp ${value.toLocaleString('id-ID', { notation: 'compact' })}`} />
              <Tooltip 
                formatter={(value: number) => [`Rp ${value.toLocaleString('id-ID')}`, '']}
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Legend wrapperStyle={{ paddingTop: '20px' }} />
              <Bar dataKey="Pemasukan" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Pemasukan" />
              <Bar dataKey="Pengeluaran" fill="#ef4444" radius={[4, 4, 0, 0]} name="Pengeluaran" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Mudik Chart */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
          <h3 className="font-bold text-slate-900">Statistik Warga Mudik</h3>
          <select
            value={mudikYear}
            onChange={(e) => setMudikYear(e.target.value)}
            className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-indigo-500 bg-slate-50 font-medium text-slate-700"
          >
            <option value="Semua">Semua Tahun</option>
            {availableMudikYears.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Statistik Per Gang */}
          <div className="space-y-6">
            <h4 className="text-sm font-bold text-slate-700 text-center">Statistik Per Gang</h4>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={mudikChartData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 40 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fill: '#64748b', angle: -45, textAnchor: 'end' }} 
                    interval={0}
                  />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} allowDecimals={false} />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend wrapperStyle={{ paddingTop: '10px' }} />
                  <Bar dataKey="Mudik" stackId="a" fill="#f59e0b" radius={[0, 0, 0, 0]} name="Mudik" />
                  <Bar dataKey="TidakMudik" stackId="a" fill="#10b981" radius={[4, 4, 0, 0]} name="Tidak Mudik" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            
            {/* Rincian Per Gang */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
              <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Rincian Per Gang</h5>
              <div className="space-y-2 max-h-40 overflow-y-auto pr-2">
                {mudikChartData.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-2">Belum ada data</p>
                ) : (
                  mudikChartData.map((data, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row sm:justify-between sm:items-center text-sm py-1 border-b border-slate-200/50 last:border-0">
                      <span className="text-slate-600 font-medium mb-1 sm:mb-0">{data.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-amber-600 font-bold bg-amber-50 px-2 py-0.5 rounded text-xs border border-amber-100">{data.Mudik} Mudik</span>
                        <span className="text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded text-xs border border-emerald-100">{data.TidakMudik} Tidak Mudik</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Grafik Rasio Mudik */}
          <div className="space-y-6">
            <h4 className="text-sm font-bold text-slate-700 text-center">Rasio Warga Mudik</h4>
            <div className="h-64 w-full relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={mudikRatioData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {mudikRatioData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number) => [`${value} Warga`, '']}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
              {/* Center Text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-8">
                <span className="text-2xl font-black text-slate-900">{mudikRatioData[0].value}</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Mudik</span>
              </div>
            </div>

            {/* Rincian Rasio */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
              <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Rincian Rasio</h5>
              <div className="space-y-3">
                <div className="flex justify-between items-center text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                    <span className="text-slate-600 font-medium">Warga Mudik</span>
                  </div>
                  <span className="text-slate-900 font-bold">{mudikRatioData[0].value} Warga</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                    <span className="text-slate-600 font-medium">Tidak Mudik</span>
                  </div>
                  <span className="text-slate-900 font-bold">{mudikRatioData[1].value} Warga</span>
                </div>
                <div className="pt-2 mt-2 border-t border-slate-200 flex justify-between items-center text-sm">
                  <span className="text-slate-600 font-bold">Total Warga Aktif</span>
                  <span className="text-slate-900 font-black">{mudikRatioData[0].value + mudikRatioData[1].value} Warga</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Package Chart */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
          <h3 className="font-bold text-slate-900">Statistik Penerimaan Paket</h3>
          <select
            value={packageYear}
            onChange={(e) => setPackageYear(e.target.value)}
            className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500 bg-slate-50 font-medium text-slate-700"
          >
            <option value="Semua">Semua Tahun</option>
            {availablePackageYears.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height={400}>
            <BarChart
              data={packageChartData}
              margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fill: '#64748b', angle: -90, textAnchor: 'end' }} 
                interval={0}
                height={80}
              />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} allowDecimals={false} />
              <Tooltip 
                cursor={{ fill: '#f8fafc' }}
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Legend wrapperStyle={{ paddingTop: '20px' }} />
              <Bar dataKey="Jumlah" fill="#14b8a6" radius={[4, 4, 0, 0]} name="Jumlah Paket" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Guestbook Chart */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
          <h3 className="font-bold text-slate-900">Statistik Buku Tamu</h3>
          <select
            value={guestbookYear}
            onChange={(e) => setGuestbookYear(e.target.value)}
            className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-rose-500 bg-slate-50 font-medium text-slate-700"
          >
            <option value="Semua">Semua Tahun</option>
            {availableGuestbookYears.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height={400}>
            <BarChart
              data={guestbookChartData}
              margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fill: '#64748b', angle: -90, textAnchor: 'end' }} 
                interval={0}
                height={80}
              />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} allowDecimals={false} />
              <Tooltip 
                cursor={{ fill: '#f8fafc' }}
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Legend wrapperStyle={{ paddingTop: '20px' }} />
              <Bar dataKey="Jumlah" fill="#f43f5e" radius={[4, 4, 0, 0]} name="Jumlah Tamu" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default ReportChartsPage;
