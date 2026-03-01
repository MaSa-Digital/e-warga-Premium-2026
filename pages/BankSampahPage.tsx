
import React, { useState, useEffect, useRef } from 'react';
import { sheetService } from '../services/sheetService';
import { WasteDeposit, Resident } from '../types';
import * as XLSX from 'xlsx';
import { Download, Upload } from 'lucide-react';
import { useProfile } from '../context/ProfileContext';

const BankSampahPage: React.FC = () => {
  const { profile } = useProfile();
  const [deposits, setDeposits] = useState<WasteDeposit[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Filter & Pagination State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterType, setFilterType] = useState('Semua');
  const [filterMethod, setFilterMethod] = useState('Semua');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [filterGang, setFilterGang] = useState('Semua');
  const [itemsPerPage, setItemsPerPage] = useState<number | 'all'>(10);

  // Form State
  const [newDeposit, setNewDeposit] = useState<Partial<WasteDeposit>>({
    date: new Date().toISOString().split('T')[0],
    transactionType: 'Pemasukan',
    paymentMethod: 'Tunai',
    wasteType: 'Plastik',
    description: '',
    weight: 0,
    pricePerKg: 0,
    totalValue: 0,
    residentId: '',
    gang: profile.gangs[0] || 'Gang 1'
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [depositsData, residentsData] = await Promise.all([
          sheetService.getBankSampah(),
          sheetService.getResidents()
        ]);
        setDeposits(depositsData);
        setResidents(residentsData);
        if (residentsData.length > 0) {
          setNewDeposit(prev => ({ ...prev, residentId: residentsData[0].id }));
        }
      } catch (error) {
        console.error('Error fetching bank sampah data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const totalWeight = deposits.reduce((acc, curr) => acc + curr.weight, 0);
  
  // Calculate Totals
  const totalIncome = deposits
    .filter(d => d.transactionType === 'Pemasukan')
    .reduce((acc, curr) => acc + curr.totalValue, 0);

  const totalExpense = deposits
    .filter(d => d.transactionType === 'Pengeluaran')
    .reduce((acc, curr) => acc + curr.totalValue, 0);

  const cashBalance = deposits
    .filter(d => d.paymentMethod === 'Tunai')
    .reduce((acc, curr) => curr.transactionType === 'Pemasukan' ? acc + curr.totalValue : acc - curr.totalValue, 0);

  const transferBalance = deposits
    .filter(d => d.paymentMethod === 'Transfer')
    .reduce((acc, curr) => curr.transactionType === 'Pemasukan' ? acc + curr.totalValue : acc - curr.totalValue, 0);

  // Calculate Running Balance
  // Sort by date ascending first to calculate balance correctly
  const sortedDeposits = [...deposits].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  
  let runningBalance = 0;
  const depositsWithBalance = sortedDeposits.map(d => {
    if (d.transactionType === 'Pemasukan') {
      runningBalance += d.totalValue;
    } else {
      runningBalance -= d.totalValue;
    }
    return { ...d, balance: runningBalance };
  });

  // Apply Filters
  const filteredDeposits = depositsWithBalance.filter(d => {
    const matchesSearch = (d.description || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                          d.wasteType.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDate = filterDate ? d.date === filterDate : true;
    const matchesType = filterType !== 'Semua' ? d.transactionType === filterType : true;
    const matchesMethod = filterMethod !== 'Semua' ? d.paymentMethod === filterMethod : true;
    const matchesGang = filterGang !== 'Semua' ? d.gang === filterGang : true;
    
    const dDate = new Date(d.date);
    const matchesMonth = filterMonth ? (dDate.getMonth() + 1).toString() === filterMonth : true;
    const matchesYear = filterYear ? dDate.getFullYear().toString() === filterYear : true;

    return matchesSearch && matchesDate && matchesType && matchesMethod && matchesMonth && matchesYear && matchesGang;
  });

  // Sort back to descending for display (newest first)
  const sortedFilteredDeposits = [...filteredDeposits].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Pagination
  const displayDeposits = itemsPerPage === 'all' ? sortedFilteredDeposits : sortedFilteredDeposits.slice(0, itemsPerPage);

  // Get unique years for filter
  const availableYears = Array.from(new Set(deposits.map(d => new Date(d.date).getFullYear().toString()))).sort().reverse();

  const wasteTypes = ['Plastik', 'Kertas', 'Logam', 'Minyak Jelantah', 'Aluminium', 'Besi'];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    setNewDeposit(prev => {
      const updated = { ...prev, [name]: value };
      
      // Auto-calculate total value only for Pemasukan
      if (updated.transactionType === 'Pemasukan') {
        if (name === 'weight' || name === 'pricePerKg') {
          const w = name === 'weight' ? Number(value) : (prev.weight || 0);
          const p = name === 'pricePerKg' ? Number(value) : (prev.pricePerKg || 0);
          updated.totalValue = w * p;
        }
      }
      
      return updated;
    });
  };

  const handleWasteTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (value === 'Lainnya') {
      setNewDeposit(prev => ({ ...prev, wasteType: '' }));
    } else {
      setNewDeposit(prev => ({ ...prev, wasteType: value }));
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(deposits.map(d => d.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus transaksi ini?')) {
      try {
        await sheetService.deleteBankSampah(id);
        const data = await sheetService.getBankSampah();
        setDeposits(data);
      } catch (error) {
        console.error('Error deleting deposit:', error);
      }
    }
  };

  const handleEdit = (deposit: WasteDeposit) => {
    setNewDeposit(deposit);
    setEditingId(deposit.id);
    setIsModalOpen(true);
  };

  const handleBulkDelete = async () => {
    if (window.confirm(`Apakah Anda yakin ingin menghapus ${selectedIds.length} transaksi terpilih?`)) {
      try {
        await Promise.all(selectedIds.map(id => sheetService.deleteBankSampah(id)));
        const data = await sheetService.getBankSampah();
        setDeposits(data);
        setSelectedIds([]);
      } catch (error) {
        console.error('Error deleting multiple deposits:', error);
      }
    }
  };

  const handleExport = () => {
    const dataToExport = sortedFilteredDeposits.map(d => ({
      Tanggal: d.date,
      Tipe: d.transactionType,
      Metode: d.paymentMethod,
      Jenis_Sampah: d.wasteType,
      Keterangan: d.description,
      Berat_Kg: d.weight,
      Harga_Per_Kg: d.pricePerKg,
      Total_Nilai: d.totalValue,
      Saldo_Kas: d.balance
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Bank Sampah");
    XLSX.writeFile(wb, `Laporan_Bank_Sampah_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary', cellDates: true });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws) as any[];

        const formatDate = (val: any) => {
          if (!val) return new Date().toISOString().split('T')[0];
          if (val instanceof Date) return val.toISOString().split('T')[0];
          return String(val);
        };

        const importedDeposits: WasteDeposit[] = data.map(row => ({
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          residentId: residents[0]?.id || '1',
          date: formatDate(row.Tanggal),
          transactionType: (row.Tipe === 'Pemasukan' || row.Tipe === 'Pengeluaran') ? row.Tipe : 'Pemasukan',
          paymentMethod: (row.Metode === 'Tunai' || row.Metode === 'Transfer') ? row.Metode : 'Tunai',
          wasteType: row.Jenis_Sampah || 'Lainnya',
          description: row.Keterangan || '',
          weight: Number(row.Berat_Kg) || 0,
          pricePerKg: Number(row.Harga_Satuan) || 0,
          totalValue: Number(row.Total_Nilai) || (Number(row.Berat_Kg) * Number(row.Harga_Satuan)) || 0
        }));

        if (window.confirm(`Impor ${importedDeposits.length} data transaksi bank sampah?`)) {
          await Promise.all(importedDeposits.map(d => sheetService.addBankSampah(d)));
          const updatedData = await sheetService.getBankSampah();
          setDeposits(updatedData);
          alert('Impor berhasil!');
        }
      } catch (error) {
        console.error('Error importing file:', error);
        alert('Gagal mengimpor file. Pastikan format sesuai.');
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsBinaryString(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const depositData: WasteDeposit = {
      id: editingId || Date.now().toString(),
      residentId: newDeposit.residentId || residents[0]?.id || '1',
      date: newDeposit.date || new Date().toISOString().split('T')[0],
      transactionType: (newDeposit.transactionType as 'Pemasukan' | 'Pengeluaran') || 'Pemasukan',
      paymentMethod: (newDeposit.paymentMethod as 'Tunai' | 'Transfer') || 'Tunai',
      wasteType: (newDeposit.wasteType as any) || 'Lainnya',
      description: newDeposit.description || '',
      weight: Number(newDeposit.weight) || 0,
      pricePerKg: Number(newDeposit.pricePerKg) || 0,
      totalValue: Number(newDeposit.totalValue) || 0,
      gang: newDeposit.gang || profile.gangs[0] || 'Gang 1'
    };

    try {
      if (editingId) {
        await sheetService.updateBankSampah(depositData);
      } else {
        await sheetService.addBankSampah(depositData);
      }
      
      const data = await sheetService.getBankSampah();
      setDeposits(data);
      setIsModalOpen(false);
      setEditingId(null);
      
      // Reset Form
      setNewDeposit({
        date: new Date().toISOString().split('T')[0],
        transactionType: 'Pemasukan',
        paymentMethod: 'Tunai',
        wasteType: 'Plastik',
        description: '',
        weight: 0,
        pricePerKg: 0,
        totalValue: 0,
        residentId: residents[0]?.id || '',
        gang: profile.gangs[0] || 'Gang 1'
      });
    } catch (error) {
      console.error('Error saving deposit:', error);
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setNewDeposit({
      date: new Date().toISOString().split('T')[0],
      transactionType: 'Pemasukan',
      paymentMethod: 'Tunai',
      wasteType: 'Plastik',
      description: '',
      weight: 0,
      pricePerKg: 0,
      totalValue: 0,
      residentId: residents[0]?.id || '',
      gang: profile.gangs[0] || 'Gang 1'
    });
    setIsModalOpen(true);
  };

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
          <h1 className="text-2xl font-bold text-slate-900">Bank Sampah Digital</h1>
          <p className="text-slate-500 text-sm">Tabungan warga melalui pengelolaan sampah daur ulang.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleImport} 
            accept=".xlsx, .xls" 
            className="hidden" 
          />
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center px-4 py-2.5 bg-white text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-all border border-slate-200"
          >
            <Upload className="w-4 h-4 mr-2" />
            Impor XLS
          </button>
          <button 
            onClick={handleExport}
            className="inline-flex items-center justify-center px-4 py-2.5 bg-white text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-all border border-slate-200"
          >
            <Download className="w-4 h-4 mr-2" />
            Ekspor XLS
          </button>
          {selectedIds.length > 0 && (
            <div className="flex items-center gap-3 animate-fadeIn">
              <span className="text-sm font-bold text-slate-900 bg-slate-100 px-3 py-2 rounded-xl border border-slate-200">
                {selectedIds.length} Terpilih
              </span>
              <button 
                onClick={handleBulkDelete}
                className="inline-flex items-center justify-center px-4 py-2.5 bg-rose-50 text-rose-600 rounded-xl text-sm font-semibold hover:bg-rose-100 transition-all border border-rose-200"
              >
                Hapus
              </button>
            </div>
          )}
          <button 
            onClick={openAddModal}
            className="inline-flex items-center justify-center px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700 transition-all shadow-md"
          >
             Tambah Data Transaksi
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
         <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
            <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Total Pemasukan</h4>
            <div className="flex flex-col gap-1">
               <span className="text-2xl font-bold text-emerald-600">Rp {totalIncome.toLocaleString('id-ID')}</span>
               <div className="flex flex-col gap-1 text-[10px] font-medium text-slate-400 mt-1">
                 <span>Tunai: Rp {(deposits.filter(d => d.transactionType === 'Pemasukan' && d.paymentMethod === 'Tunai').reduce((acc, curr) => acc + curr.totalValue, 0)).toLocaleString('id-ID')}</span>
                 <span>Transfer: Rp {(deposits.filter(d => d.transactionType === 'Pemasukan' && d.paymentMethod === 'Transfer').reduce((acc, curr) => acc + curr.totalValue, 0)).toLocaleString('id-ID')}</span>
               </div>
            </div>
         </div>
         <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
            <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Total Pengeluaran</h4>
            <div className="flex flex-col gap-1">
               <span className="text-2xl font-bold text-rose-600">Rp {totalExpense.toLocaleString('id-ID')}</span>
               <div className="flex flex-col gap-1 text-[10px] font-medium text-slate-400 mt-1">
                 <span>Tunai: Rp {(deposits.filter(d => d.transactionType === 'Pengeluaran' && d.paymentMethod === 'Tunai').reduce((acc, curr) => acc + curr.totalValue, 0)).toLocaleString('id-ID')}</span>
                 <span>Transfer: Rp {(deposits.filter(d => d.transactionType === 'Pengeluaran' && d.paymentMethod === 'Transfer').reduce((acc, curr) => acc + curr.totalValue, 0)).toLocaleString('id-ID')}</span>
               </div>
            </div>
         </div>
         <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
            <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Saldo KAS</h4>
            <div className="flex flex-col gap-1">
               <span className="text-2xl font-bold text-slate-900">Rp {(cashBalance + transferBalance).toLocaleString('id-ID')}</span>
               <div className="flex flex-col gap-1 text-[10px] font-medium text-slate-400 mt-1">
                 <span>Tunai: Rp {cashBalance.toLocaleString('id-ID')}</span>
                 <span>Transfer: Rp {transferBalance.toLocaleString('id-ID')}</span>
               </div>
            </div>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
           <div className="p-6 border-b border-slate-100 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <h3 className="font-bold text-slate-900">Riwayat Transaksi</h3>
                  {selectedIds.length > 0 && (
                    <div className="flex items-center gap-3 animate-fadeIn">
                      <span className="text-sm font-bold text-slate-900 bg-slate-100 px-3 py-2 rounded-xl border border-slate-200">
                        {selectedIds.length} Terpilih
                      </span>
                      <button 
                        onClick={handleBulkDelete}
                        className="inline-flex items-center justify-center px-4 py-2 bg-rose-50 text-rose-600 border border-rose-200 rounded-xl text-xs font-bold hover:bg-rose-100 transition-all shadow-sm"
                      >
                        Hapus
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Tampilkan</span>
                  <select 
                    value={itemsPerPage} 
                    onChange={(e) => setItemsPerPage(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                    className="px-2 py-1 border border-slate-200 rounded-lg text-xs outline-none focus:border-emerald-500"
                  >
                    <option value={10}>10</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                    <option value={500}>500</option>
                    <option value="all">Semua</option>
                  </select>
                  <span className="text-xs text-slate-500">data</span>
                </div>
              </div>
              
              {/* Filters */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3">
                <input 
                  type="text" 
                  placeholder="Cari..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500"
                />
                <select 
                  value={filterGang} 
                  onChange={(e) => setFilterGang(e.target.value)}
                  className="px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500"
                >
                  <option value="Semua">Semua Gang</option>
                  {profile.gangs.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
                <input 
                  type="date" 
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500"
                />
                <select 
                  value={filterType} 
                  onChange={(e) => setFilterType(e.target.value)}
                  className="px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500"
                >
                  <option value="Semua">Semua Tipe</option>
                  <option value="Pemasukan">Pemasukan</option>
                  <option value="Pengeluaran">Pengeluaran</option>
                </select>
                <select 
                  value={filterMethod} 
                  onChange={(e) => setFilterMethod(e.target.value)}
                  className="px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500"
                >
                  <option value="Semua">Semua Metode</option>
                  <option value="Tunai">Tunai</option>
                  <option value="Transfer">Transfer</option>
                </select>
                <select 
                  value={filterMonth} 
                  onChange={(e) => setFilterMonth(e.target.value)}
                  className="px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500"
                >
                  <option value="">Semua Bulan</option>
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
                  value={filterYear} 
                  onChange={(e) => setFilterYear(e.target.value)}
                  className="px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500"
                >
                  <option value="">Semua Tahun</option>
                  {availableYears.map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
           </div>
           <div className="overflow-x-auto text-sm">
              <table className="w-full text-left">
                 <thead>
                    <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                       <th className="px-6 py-3 w-10">
                         <input 
                           type="checkbox" 
                           onChange={handleSelectAll}
                           checked={selectedIds.length === deposits.length && deposits.length > 0}
                           className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                         />
                       </th>
                       <th className="px-6 py-3">Tanggal</th>
                       <th className="px-6 py-3">Gang</th>
                       <th className="px-6 py-3">Keterangan</th>
                       <th className="px-6 py-3">Metode</th>
                       <th className="px-6 py-3 text-right">Pemasukan</th>
                       <th className="px-6 py-3 text-right">Pengeluaran</th>
                       <th className="px-6 py-3 text-right">Saldo Kas</th>
                       <th className="px-6 py-3 text-right">Aksi</th>
                    </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-100">
                    {displayDeposits.map(d => (
                      <tr key={d.id} className="hover:bg-slate-50/50">
                         <td className="px-6 py-4">
                           <input 
                             type="checkbox" 
                             checked={selectedIds.includes(d.id)}
                             onChange={() => handleSelectRow(d.id)}
                             className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                           />
                         </td>
                         <td className="px-6 py-4 text-slate-500">{d.date}</td>
                         <td className="px-6 py-4">
                           <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 text-slate-600 rounded uppercase">
                             {d.gang || '-'}
                           </span>
                         </td>
                         <td className="px-6 py-4 font-medium text-slate-700">
                           <div>{d.description || '-'}</div>
                           <div className="text-xs text-slate-400">{d.wasteType} • {d.weight} Kg</div>
                         </td>
                         <td className="px-6 py-4 text-xs text-slate-500">{d.paymentMethod}</td>
                         <td className="px-6 py-4 text-right font-bold text-emerald-600">
                           {d.transactionType === 'Pemasukan' ? `Rp ${d.totalValue.toLocaleString('id-ID')}` : '-'}
                         </td>
                         <td className="px-6 py-4 text-right font-bold text-rose-600">
                           {d.transactionType === 'Pengeluaran' ? `Rp ${d.totalValue.toLocaleString('id-ID')}` : '-'}
                         </td>
                         <td className="px-6 py-4 text-right font-mono font-bold text-slate-700">
                           Rp {d.balance.toLocaleString('id-ID')}
                         </td>
                         <td className="px-6 py-4 text-right">
                           <div className="flex justify-end gap-2">
                             <button 
                               onClick={() => handleEdit(d)}
                               className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                             >
                               <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                               </svg>
                             </button>
                             <button 
                               onClick={() => handleDelete(d.id)}
                               className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                             >
                               <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                               </svg>
                             </button>
                           </div>
                         </td>
                      </tr>
                    ))}
                 </tbody>
                  <tfoot className="bg-slate-50 font-bold border-t-2 border-slate-200 sticky bottom-0 z-10">
                    <tr>
                      <td colSpan={4} className="px-6 py-4 text-right text-slate-900 uppercase tracking-wider text-[10px]">Total Terfilter:</td>
                      <td className="px-6 py-4 text-right text-emerald-600">
                        Rp {sortedFilteredDeposits.filter(d => d.transactionType === 'Pemasukan').reduce((acc, curr) => acc + curr.totalValue, 0).toLocaleString('id-ID')}
                      </td>
                      <td className="px-6 py-4 text-right text-rose-600">
                        Rp {sortedFilteredDeposits.filter(d => d.transactionType === 'Pengeluaran').reduce((acc, curr) => acc + curr.totalValue, 0).toLocaleString('id-ID')}
                      </td>
                      <td className="px-6 py-4 text-right text-slate-900 font-mono">
                        Rp {(sortedFilteredDeposits.filter(d => d.transactionType === 'Pemasukan').reduce((acc, curr) => acc + curr.totalValue, 0) - sortedFilteredDeposits.filter(d => d.transactionType === 'Pengeluaran').reduce((acc, curr) => acc + curr.totalValue, 0)).toLocaleString('id-ID')}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
              </table>
           </div>
        </div>
      </div>

      {/* Add/Edit Transaction Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-y-auto max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white z-10">
              <h2 className="text-xl font-bold text-slate-900">{editingId ? 'Edit Transaksi' : 'Catat Transaksi Baru'}</h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Gang</label>
                  <select 
                    name="gang" 
                    value={newDeposit.gang} 
                    onChange={handleInputChange} 
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none"
                  >
                    {profile.gangs.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Tipe Transaksi</label>
                  <select 
                    name="transactionType" 
                    value={newDeposit.transactionType} 
                    onChange={handleInputChange} 
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none"
                  >
                    <option value="Pemasukan">Pemasukan</option>
                    <option value="Pengeluaran">Pengeluaran</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Tanggal</label>
                  <input 
                    type="date" 
                    name="date" 
                    value={newDeposit.date} 
                    onChange={handleInputChange} 
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Metode Pembayaran</label>
                  <select 
                    name="paymentMethod" 
                    value={newDeposit.paymentMethod} 
                    onChange={handleInputChange} 
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none"
                  >
                    <option value="Tunai">Tunai</option>
                    <option value="Transfer">Transfer</option>
                  </select>
                </div>
              </div>
                {newDeposit.transactionType === 'Pemasukan' && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase">Jenis Sampah</label>
                    <select 
                      name="wasteType" 
                      value={wasteTypes.includes(newDeposit.wasteType || '') ? newDeposit.wasteType : 'Lainnya'}
                      onChange={handleWasteTypeChange} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none"
                    >
                      {wasteTypes.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                      <option value="Lainnya">Lainnya</option>
                    </select>
                    {!wasteTypes.includes(newDeposit.wasteType || '') && (
                      <input 
                        type="text" 
                        name="wasteType" 
                        value={newDeposit.wasteType} 
                        onChange={handleInputChange} 
                        className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none mt-2 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                        placeholder="Masukkan jenis sampah..."
                        autoFocus
                      />
                    )}
                  </div>
                )}

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Keterangan</label>
                <textarea 
                  name="description" 
                  rows={2}
                  value={newDeposit.description} 
                  onChange={handleInputChange} 
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none"
                  placeholder="Contoh: Setor botol plastik 1 karung"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                {newDeposit.transactionType === 'Pemasukan' ? (
                  <>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">Berat (Kg)</label>
                      <input 
                        type="number" 
                        name="weight" 
                        min="0"
                        step="0.1"
                        value={newDeposit.weight} 
                        onChange={handleInputChange} 
                        className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">Harga / Kg</label>
                      <input 
                        type="text" 
                        name="pricePerKg" 
                        value={newDeposit.pricePerKg ? Number(newDeposit.pricePerKg).toLocaleString('id-ID') : ''}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\./g, '');
                          if (!isNaN(Number(val))) {
                            handleInputChange({
                              target: { name: 'pricePerKg', value: val }
                            } as any);
                          }
                        }}
                        className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none"
                        placeholder="0"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">Total (Rp)</label>
                      <input 
                        type="text" 
                        name="totalValue" 
                        readOnly
                        value={newDeposit.totalValue ? Number(newDeposit.totalValue).toLocaleString('id-ID') : '0'}
                        className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm bg-slate-50 font-bold text-emerald-600"
                      />
                    </div>
                  </>
                ) : (
                  <div className="space-y-2 col-span-3">
                    <label className="text-xs font-bold text-slate-500 uppercase">Total (Rp)</label>
                    <input 
                      type="text" 
                      name="totalValue" 
                      value={newDeposit.totalValue ? Number(newDeposit.totalValue).toLocaleString('id-ID') : ''}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\./g, '');
                        if (!isNaN(Number(val))) {
                          handleInputChange({
                            target: { name: 'totalValue', value: val }
                          } as any);
                        }
                      }}
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none font-bold text-rose-600 focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                      placeholder="0"
                    />
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)} 
                  className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2.5 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20"
                >
                  Simpan Transaksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BankSampahPage;
