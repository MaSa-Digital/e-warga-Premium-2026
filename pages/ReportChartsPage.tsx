import React, { useState, useEffect, useMemo } from 'react';
import { sheetService } from '../services/sheetService';
import { WasteDeposit, GarbageSchedule, Transaction, MudikRecord, Package, GuestBookEntry } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const ReportChartsPage: React.FC = () => {
  const [deposits, setDeposits] = useState<WasteDeposit[]>([]);
  const [schedules, setSchedules] = useState<GarbageSchedule[]>([]);
  const [kasRT, setKasRT] = useState<Transaction[]>([]);
  const [mudik, setMudik] = useState<MudikRecord[]>([]);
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
        const [depositsData, schedulesData, kasRTData, mudikData, packagesData, guestbookData] = await Promise.all([
          sheetService.getBankSampah(),
          sheetService.getGarbageSchedules(),
          sheetService.getKasRT(),
          sheetService.getMudikRecords(),
          sheetService.getPackages(),
          sheetService.getGuestBookEntries()
        ]);
        setDeposits(depositsData);
        setSchedules(schedulesData);
        setKasRT(kasRTData);
        setMudik(mudikData);
        setPackages(packagesData);
        setGuestbook(guestbookData);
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
    const monthlyData: { [key: string]: { name: string; Jumlah: number; sortKey: string } } = {};

    const validMudik = mudik.filter(m => m.status !== 'Tidak Mudik' && m.startDate);

    const filtered = mudikYear === 'Semua' 
      ? validMudik 
      : validMudik.filter(m => new Date(m.startDate).getFullYear().toString() === mudikYear);

    filtered.forEach(m => {
      const date = new Date(m.startDate);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthName = date.toLocaleString('id-ID', { month: 'short', year: 'numeric' });

      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { name: monthName, Jumlah: 0, sortKey: monthKey };
      }
      monthlyData[monthKey].Jumlah += 1;
    });

    return Object.values(monthlyData).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  }, [mudik, mudikYear]);

  const availableMudikYears = Array.from(new Set(mudik.filter(m => m.status !== 'Tidak Mudik' && m.startDate).map(m => new Date(m.startDate).getFullYear().toString()))).sort().reverse();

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
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height={400}>
            <BarChart
              data={mudikChartData}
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
              <Bar dataKey="Jumlah" fill="#6366f1" radius={[4, 4, 0, 0]} name="Jumlah Warga Mudik" />
            </BarChart>
          </ResponsiveContainer>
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
