
import React, { useState, useEffect } from 'react';
import { sheetService } from '../services/sheetService';
import { DueRecord, Transaction, KasGangRecord, WasteDeposit, Resident } from '../types';
import * as XLSX from 'xlsx';
import { FileText, Download, Printer } from 'lucide-react';

const ReportPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [reportType, setReportType] = useState<'Iuran' | 'KasRT' | 'KasGang' | 'BankSampah'>('Iuran');
  const [period, setPeriod] = useState<'Bulanan' | 'Tahunan'>('Bulanan');
  const [selectedMonth, setSelectedMonth] = useState<number | 'Semua'>(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number | 'Semua'>(new Date().getFullYear());
  const [residents, setResidents] = useState<Resident[]>([]);

  useEffect(() => {
    const fetchResidents = async () => {
      const data = await sheetService.getResidents();
      setResidents(data);
    };
    fetchResidents();
  }, []);

  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const years = [2023, 2024, 2025, 2026];

  const handleGenerateReport = async () => {
    setLoading(true);
    try {
      let data: any[] = [];
      let fileName = '';

      if (reportType === 'Iuran') {
        const dues = await sheetService.getDues();
        const filtered = dues.filter(d => {
          const matchesYear = selectedYear === 'Semua' ? true : d.year === selectedYear;
          const matchesMonth = period === 'Bulanan' ? (selectedMonth === 'Semua' ? true : d.month === selectedMonth) : true;
          return matchesYear && matchesMonth;
        });

        data = filtered.map(d => ({
          Tanggal: d.date,
          Warga: residents.find(r => r.id === d.residentId)?.kepalaKeluarga || 'Warga',
          Tipe: d.type,
          Bulan: months[d.month - 1],
          Tahun: d.year,
          Jumlah: d.amount,
          Status: d.status
        }));
        fileName = `Laporan_Iuran_${period}_${selectedYear}${period === 'Bulanan' && selectedMonth !== 'Semua' ? '_' + months[selectedMonth - 1] : ''}`;
      } else if (reportType === 'KasRT') {
        const transactions = await sheetService.getKasRT();
        const filtered = transactions.filter(t => {
          const date = new Date(t.date);
          const matchesYear = selectedYear === 'Semua' ? true : date.getFullYear() === selectedYear;
          const matchesMonth = period === 'Bulanan' ? (selectedMonth === 'Semua' ? true : (date.getMonth() + 1) === selectedMonth) : true;
          return matchesYear && matchesMonth;
        });

        data = filtered.map(t => ({
          Tanggal: t.date,
          Deskripsi: t.description,
          Kategori: t.category,
          Tipe: t.type,
          Jumlah: t.amount,
          Metode: t.paymentMethod,
          Catatan: t.notes || '-'
        }));
        fileName = `Laporan_KasRT_${period}_${selectedYear}${period === 'Bulanan' && selectedMonth !== 'Semua' ? '_' + months[selectedMonth - 1] : ''}`;
      } else if (reportType === 'KasGang') {
        const records = await sheetService.getKasGang();
        const filtered = records.filter(r => {
          const date = new Date(r.date);
          const matchesYear = selectedYear === 'Semua' ? true : date.getFullYear() === selectedYear;
          const matchesMonth = period === 'Bulanan' ? (selectedMonth === 'Semua' ? true : (date.getMonth() + 1) === selectedMonth) : true;
          return matchesYear && matchesMonth;
        });

        data = filtered.map(r => ({
          Tanggal: r.date,
          Gang: r.gangName,
          Deskripsi: r.description,
          Kategori: r.category,
          Tipe: r.type,
          Jumlah: r.amount,
          Metode: r.paymentMethod
        }));
        fileName = `Laporan_KasGang_${period}_${selectedYear}${period === 'Bulanan' && selectedMonth !== 'Semua' ? '_' + months[selectedMonth - 1] : ''}`;
      } else if (reportType === 'BankSampah') {
        const deposits = await sheetService.getBankSampah();
        const filtered = deposits.filter(d => {
          const date = new Date(d.date);
          const matchesYear = selectedYear === 'Semua' ? true : date.getFullYear() === selectedYear;
          const matchesMonth = period === 'Bulanan' ? (selectedMonth === 'Semua' ? true : (date.getMonth() + 1) === selectedMonth) : true;
          return matchesYear && matchesMonth;
        });

        data = filtered.map(d => ({
          Tanggal: d.date,
          Warga: residents.find(r => r.id === d.residentId)?.kepalaKeluarga || 'Warga',
          Tipe_Transaksi: d.transactionType,
          Jenis_Sampah: d.wasteType,
          Berat_kg: d.weight,
          Harga_per_kg: d.pricePerKg,
          Total_Nilai: d.totalValue,
          Metode: d.paymentMethod
        }));
        fileName = `Laporan_BankSampah_${period}_${selectedYear}${period === 'Bulanan' && selectedMonth !== 'Semua' ? '_' + months[selectedMonth - 1] : ''}`;
      }

      if (data.length === 0) {
        alert('Tidak ada data untuk periode ini.');
        return;
      }

      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Laporan");
      XLSX.writeFile(wb, `${fileName}.xlsx`);
    } catch (error) {
      console.error('Error generating report:', error);
      alert('Gagal membuat laporan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Cetak Laporan</h1>
        <p className="text-slate-500 text-sm">Generate laporan keuangan dan iuran dalam format Excel.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-6">
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-500" />
            Konfigurasi Laporan
          </h3>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase block mb-2">Jenis Laporan</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'Iuran', label: 'Iuran Warga' },
                  { id: 'KasRT', label: 'Kas RT' },
                  { id: 'KasGang', label: 'Kas Gang' },
                  { id: 'BankSampah', label: 'Bank Sampah' }
                ].map((type) => (
                  <button
                    key={type.id}
                    onClick={() => setReportType(type.id as any)}
                    className={`px-4 py-3 rounded-xl text-sm font-semibold border transition-all ${
                      reportType === type.id 
                        ? 'bg-slate-900 text-white border-slate-900 shadow-md' 
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {type.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-500 uppercase block mb-2">Periode</label>
              <div className="flex gap-2">
                {['Bulanan', 'Tahunan'].map((p) => (
                  <button
                    key={p}
                    onClick={() => setPeriod(p as any)}
                    className={`flex-1 px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                      period === p 
                        ? 'bg-amber-500 text-slate-900 border-amber-500 shadow-md' 
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {period === 'Bulanan' && (
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase block mb-1">Bulan</label>
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value === 'Semua' ? 'Semua' : parseInt(e.target.value))}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-amber-500/20"
                  >
                    <option value="Semua">Semua Bulan</option>
                    {months.map((m, i) => (
                      <option key={m} value={i + 1}>{m}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className={period === 'Tahunan' ? 'col-span-2' : ''}>
                <label className="text-xs font-bold text-slate-500 uppercase block mb-1">Tahun</label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value === 'Semua' ? 'Semua' : parseInt(e.target.value))}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-amber-500/20"
                >
                  <option value="Semua">Semua Tahun</option>
                  {years.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            </div>

            <button
              onClick={handleGenerateReport}
              disabled={loading}
              className="w-full py-4 bg-amber-500 text-slate-900 font-bold rounded-2xl shadow-lg shadow-amber-500/20 hover:bg-amber-400 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Download className="w-5 h-5" />
                  Generate & Download Excel
                </>
              )}
            </button>
          </div>
        </div>

        <div className="bg-slate-900 rounded-2xl p-8 text-white flex flex-col justify-center items-center text-center space-y-4">
          <div className="w-20 h-20 bg-amber-500/20 rounded-full flex items-center justify-center mb-2">
            <Printer className="w-10 h-10 text-amber-500" />
          </div>
          <h3 className="text-xl font-bold">Siap Cetak?</h3>
          <p className="text-slate-400 text-sm max-w-xs">
            Laporan akan diunduh dalam format .xlsx yang kompatibel dengan Microsoft Excel, Google Sheets, dan aplikasi spreadsheet lainnya.
          </p>
          <div className="pt-4 grid grid-cols-2 gap-4 w-full">
            <div className="bg-slate-800 p-4 rounded-xl">
              <p className="text-2xl font-bold text-amber-500">{period === 'Bulanan' ? (selectedMonth === 'Semua' ? '12' : '1') : '12'}</p>
              <p className="text-[10px] text-slate-500 uppercase font-bold">Bulan Terpilih</p>
            </div>
            <div className="bg-slate-800 p-4 rounded-xl">
              <p className="text-2xl font-bold text-amber-500">{selectedYear}</p>
              <p className="text-[10px] text-slate-500 uppercase font-bold">Tahun Terpilih</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportPage;
