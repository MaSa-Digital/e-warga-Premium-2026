
import React, { useState, useEffect, useRef } from 'react';
import { sheetService } from '../services/sheetService';
import { KasGangRecord } from '../types';
import * as XLSX from 'xlsx';
import { Download, Upload } from 'lucide-react';
import { useProfile } from '../context/ProfileContext';

const KasGangPage: React.FC = () => {
  const { profile } = useProfile();
  const [gangRecords, setGangRecords] = useState<KasGangRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const canEdit = profile.role === 'admin' || profile.role === 'petugas';
  const canDelete = profile.role === 'admin';
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterGang, setFilterGang] = useState('Semua');
  const [filterDate, setFilterDate] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [itemsPerPage, setItemsPerPage] = useState<number | 'all'>(10);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [newRecord, setNewRecord] = useState<Partial<KasGangRecord>>({
    gangName: profile.gangs[0] || 'Gang 1',
    date: new Date().toISOString().split('T')[0],
    description: '',
    amount: 0,
    type: 'Masuk',
    category: 'Iuran Bulanan',
    paymentMethod: 'Tunai',
    quantity: 1,
    unitPrice: 0
  });
  
  const gangs = profile.gangs;

  useEffect(() => {
    fetchRecords();
  }, []);

  const filteredRecords = gangRecords.filter(r => {
    const matchesSearch = r.description.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          r.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesGang = filterGang !== 'Semua' ? r.gangName === filterGang : true;
    const matchesDate = filterDate ? r.date === filterDate : true;
    
    // Month/Year filter
    const tDate = new Date(r.date);
    const matchesMonth = filterMonth ? (tDate.getMonth() + 1).toString() === filterMonth : true;
    const matchesYear = filterYear ? tDate.getFullYear().toString() === filterYear : true;
    
    return matchesSearch && matchesGang && matchesDate && matchesMonth && matchesYear;
  });

  const sortedRecords = [...filteredRecords].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const displayRecords = itemsPerPage === 'all' ? sortedRecords : sortedRecords.slice(0, itemsPerPage);

  const availableYears = Array.from(new Set(gangRecords.map(r => new Date(r.date).getFullYear().toString()))).sort().reverse();

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const data = await sheetService.getKasGang();
      setGangRecords(data);
    } catch (error) {
      console.error('Error fetching gang records:', error);
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setNewRecord({
      gangName: profile.gangs[0] || 'Gang 1',
      date: new Date().toISOString().split('T')[0],
      description: '',
      amount: 0,
      type: 'Masuk',
      category: 'Iuran Bulanan',
      paymentMethod: 'Tunai',
      quantity: 1,
      unitPrice: 0
    });
    setIsModalOpen(true);
  };

  const openEditModal = (record: KasGangRecord) => {
    setEditingId(record.id);
    setNewRecord(record);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus data ini?')) {
      try {
        await sheetService.deleteKasGang(id);
        fetchRecords();
        setSelectedIds(prev => prev.filter(i => i !== id));
      } catch (error) {
        console.error('Error deleting record:', error);
      }
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(displayRecords.map(r => r.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    if (window.confirm(`Apakah Anda yakin ingin menghapus ${selectedIds.length} data terpilih?`)) {
      try {
        await Promise.all(selectedIds.map(id => sheetService.deleteKasGang(id)));
        fetchRecords();
        setSelectedIds([]);
      } catch (error) {
        console.error('Error deleting multiple records:', error);
      }
    }
  };

  const handleExport = () => {
    const dataToExport = gangRecords.map(r => ({
      Gang: r.gangName,
      Tanggal: r.date,
      Jenis: r.type,
      Metode: r.paymentMethod,
      Kategori: r.category,
      Keterangan: r.description,
      Harga_Satuan: r.unitPrice || r.amount,
      Qty: r.quantity || 1,
      Total: r.amount,
      Catatan: r.notes || ''
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Kas Gang");
    XLSX.writeFile(wb, `Laporan_Kas_Gang_${new Date().toISOString().split('T')[0]}.xlsx`);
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
          if (val instanceof Date) {
            const year = val.getUTCFullYear();
            const month = String(val.getUTCMonth() + 1).padStart(2, '0');
            const day = String(val.getUTCDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
          }
          return String(val);
        };

        const importedRecords: KasGangRecord[] = data.map(row => {
          const type = (row.Jenis || row.Tipe || '').toLowerCase();
          const isKeluar = type.includes('keluar') || type.includes('pengeluaran') || type.includes('out');
          
          const method = (row.Metode || '').toLowerCase();
          const isTransfer = method.includes('transfer') || method.includes('bank');

          const unitPrice = Number(row.Harga_Satuan || row['Harga Satuan'] || row.Harga || 0);
          const quantity = Number(row.Qty || row.Jumlah_Barang || row.Kuantitas || 1);
          const total = Number(row.Jumlah || row.Total || row.Amount || (unitPrice * quantity) || 0);

          return {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            gangName: row.Gang || row.GangName || 'Gang 1',
            date: formatDate(row.Tanggal || row.Date),
            type: isKeluar ? 'Keluar' : 'Masuk',
            category: row.Kategori || row.Category || 'Iuran Bulanan',
            paymentMethod: isTransfer ? 'Transfer' : 'Tunai',
            description: row.Keterangan || row.Description || '',
            amount: total,
            quantity: quantity,
            unitPrice: unitPrice
          };
        });

        if (window.confirm(`Impor ${importedRecords.length} data kas gang?`)) {
          await sheetService.bulkAddToCollection('kasGang', importedRecords);
          fetchRecords();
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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    setNewRecord(prev => {
      const updated = { ...prev, [name]: value };
      
      // Auto-calculate total amount
      if (name === 'quantity' || name === 'unitPrice') {
        const qty = name === 'quantity' ? Number(value) : (prev.quantity || 0);
        const price = name === 'unitPrice' ? Number(value) : (prev.unitPrice || 0);
        updated.amount = qty * price;
      }
      
      return updated;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const recordData = {
        ...newRecord,
        id: editingId || Date.now().toString(),
        amount: Number(newRecord.amount) || 0,
        quantity: Number(newRecord.quantity) || 1,
        unitPrice: Number(newRecord.unitPrice) || 0
      } as KasGangRecord;

      if (editingId) {
        await sheetService.updateKasGang(recordData);
      } else {
        await sheetService.addKasGang(recordData);
      }
      setIsModalOpen(false);
      fetchRecords();
    } catch (error) {
      console.error('Error saving record:', error);
    }
  };

  if (loading && gangRecords.length === 0) {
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
        <div className="flex flex-wrap gap-2">
           <button 
            onClick={openAddModal}
            className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 shadow-lg shadow-emerald-600/20"
           >
            Tambah Iuran Gang
           </button>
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
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h3 className="font-bold text-slate-900">Riwayat Kas Gang</h3>
              {selectedIds.length > 0 && (
                <button 
                  onClick={handleBulkDelete}
                  className="inline-flex items-center justify-center px-4 py-2 bg-rose-50 text-rose-600 rounded-xl text-xs font-bold hover:bg-rose-100 transition-all border border-rose-200 animate-fadeIn"
                >
                  Hapus ({selectedIds.length})
                </button>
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

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mt-4">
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
              {gangs.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
            <input 
              type="date" 
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500"
            />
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
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                <th className="px-6 py-3 w-10">
                  <input 
                    type="checkbox" 
                    onChange={handleSelectAll}
                    checked={displayRecords.length > 0 && displayRecords.every(r => selectedIds.includes(r.id))}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                </th>
                <th className="px-6 py-3">Gang</th>
                <th className="px-6 py-3">Tanggal</th>
                <th className="px-6 py-3">Keterangan</th>
                <th className="px-6 py-3 text-right">Pemasukan</th>
                <th className="px-6 py-3 text-right">Pengeluaran</th>
                <th className="px-6 py-3 text-right">Saldo</th>
                <th className="px-6 py-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {displayRecords.map(r => (
                <tr key={r.id} className={`hover:bg-slate-50/50 transition-colors ${selectedIds.includes(r.id) ? 'bg-slate-50' : ''}`}>
                  <td className="px-6 py-4">
                    <input 
                      type="checkbox" 
                      checked={selectedIds.includes(r.id)}
                      onChange={() => handleSelectRow(r.id)}
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                  </td>
                  <td className="px-6 py-4 font-bold text-slate-900">Gg. {r.gangName}</td>
                  <td className="px-6 py-4 text-slate-500">{r.date}</td>
                  <td className="px-6 py-4 text-slate-700">
                    <div>{r.description}</div>
                    <div className="text-[10px] text-slate-400 uppercase tracking-tighter">{r.category} • {r.paymentMethod}</div>
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-emerald-600">
                    {r.type === 'Masuk' ? `Rp ${r.amount.toLocaleString('id-ID')}` : '-'}
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-rose-600">
                    {r.type === 'Keluar' ? `Rp ${r.amount.toLocaleString('id-ID')}` : '-'}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-slate-900">
                    Rp {r.amount.toLocaleString('id-ID')}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button 
                        onClick={() => openEditModal(r)}
                        className="p-1.5 text-slate-400 hover:text-emerald-600 transition-colors"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button 
                        onClick={() => handleDelete(r.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors"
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
                  Rp {sortedRecords.filter(r => r.type === 'Masuk').reduce((acc, curr) => acc + curr.amount, 0).toLocaleString('id-ID')}
                </td>
                <td className="px-6 py-4 text-right text-rose-600">
                  Rp {sortedRecords.filter(r => r.type === 'Keluar').reduce((acc, curr) => acc + curr.amount, 0).toLocaleString('id-ID')}
                </td>
                <td className="px-6 py-4 text-right text-slate-900 font-mono">
                  Rp {(sortedRecords.filter(r => r.type === 'Masuk').reduce((acc, curr) => acc + curr.amount, 0) - sortedRecords.filter(r => r.type === 'Keluar').reduce((acc, curr) => acc + curr.amount, 0)).toLocaleString('id-ID')}
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">{editingId ? 'Edit Transaksi' : 'Tambah Transaksi Gang'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Gang</label>
                  <select 
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    value={newRecord.gangName}
                    onChange={e => setNewRecord({...newRecord, gangName: e.target.value})}
                    required
                  >
                    {gangs.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Tipe</label>
                  <select 
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    value={newRecord.type}
                    onChange={e => setNewRecord({...newRecord, type: e.target.value as any})}
                    required
                  >
                    <option value="Masuk">Pemasukan</option>
                    <option value="Keluar">Pengeluaran</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Tanggal</label>
                <input 
                  type="date"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  value={newRecord.date}
                  onChange={e => setNewRecord({...newRecord, date: e.target.value})}
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Keterangan</label>
                <input 
                  type="text"
                  placeholder="Contoh: Iuran Bulanan Warga"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  value={newRecord.description}
                  onChange={handleInputChange}
                  name="description"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Harga Satuan</label>
                  <input 
                    type="text"
                    name="unitPrice"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    value={newRecord.unitPrice ? Number(newRecord.unitPrice).toLocaleString('id-ID') : ''}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\./g, '');
                      if (!isNaN(Number(val))) {
                        handleInputChange({
                          target: { name: 'unitPrice', value: val }
                        } as any);
                      }
                    }}
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Qty</label>
                  <input 
                    type="number"
                    name="quantity"
                    min="1"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    value={newRecord.quantity}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Jumlah (Rp)</label>
                  <input 
                    type="text"
                    readOnly
                    className="w-full p-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm font-bold text-emerald-600"
                    value={newRecord.amount ? Number(newRecord.amount).toLocaleString('id-ID') : '0'}
                  />
                </div>
              </div>

              <div className="pt-4">
                <button 
                  type="submit"
                  className="w-full py-3 bg-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all"
                >
                  {editingId ? 'Simpan Perubahan' : 'Tambah Transaksi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default KasGangPage;
