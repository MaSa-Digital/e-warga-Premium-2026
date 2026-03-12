
import React, { useState, useEffect, useRef } from 'react';
import { sheetService } from '../services/sheetService';
import { Transaction } from '../types';
import * as XLSX from 'xlsx';
import { Download, Upload } from 'lucide-react';
import { useProfile } from '../context/ProfileContext';

const KasRTPage: React.FC = () => {
  const { profile } = useProfile();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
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
  const [itemsPerPage, setItemsPerPage] = useState<number | 'all'>(10);

  const [newTransaction, setNewTransaction] = useState<Partial<Transaction>>({
    date: new Date().toISOString().split('T')[0],
    description: '',
    amount: 0,
    type: 'Masuk',
    category: 'Kas',
    paymentMethod: 'Tunai',
    quantity: 1,
    unitPrice: 0,
    notes: ''
  });

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        const data = await sheetService.getKasRT();
        setTransactions(data);
      } catch (error) {
        console.error('Error fetching transactions:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchTransactions();
  }, []);

  const categories = ['Iuran', 'Gaji Linmas', 'Kas', 'Dana Sosial', 'Bayar Sampah', 'Posyandu', 'Konsumsi', 'Kasbon', 'Donasi', 'Jasa', 'Lainnya'];

  const canEdit = profile.role === 'admin' || profile.role === 'petugas';
  const canDelete = profile.role === 'admin';

  // Calculate Totals
  const totalIncome = transactions
    .filter(t => t.type === 'Masuk')
    .reduce((acc, curr) => acc + curr.amount, 0);

  const totalExpense = transactions
    .filter(t => t.type === 'Keluar')
    .reduce((acc, curr) => acc + curr.amount, 0);

  const cashBalance = transactions
    .filter(t => t.paymentMethod === 'Tunai')
    .reduce((acc, curr) => curr.type === 'Masuk' ? acc + curr.amount : acc - curr.amount, 0);

  const transferBalance = transactions
    .filter(t => t.paymentMethod === 'Transfer')
    .reduce((acc, curr) => curr.type === 'Masuk' ? acc + curr.amount : acc - curr.amount, 0);

  // Apply Filters
  const filteredTransactions = transactions.filter(t => {
    const matchesSearch = (t.description || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (t.category || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDate = filterDate ? t.date === filterDate : true;
    const matchesType = filterType !== 'Semua' ? t.type === filterType : true;
    const matchesMethod = filterMethod !== 'Semua' ? t.paymentMethod === filterMethod : true;
    
    const tDate = new Date(t.date);
    const matchesMonth = filterMonth ? (tDate.getMonth() + 1).toString() === filterMonth : true;
    const matchesYear = filterYear ? tDate.getFullYear().toString() === filterYear : true;

    return matchesSearch && matchesDate && matchesType && matchesMethod && matchesMonth && matchesYear;
  });

  // Sort by date descending (newest first)
  const sortedTransactions = [...filteredTransactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Pagination
  const displayTransactions = itemsPerPage === 'all' ? sortedTransactions : sortedTransactions.slice(0, itemsPerPage);

  // Get unique years for filter
  const availableYears = Array.from(new Set(transactions.map(t => new Date(t.date).getFullYear().toString()))).sort().reverse();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    setNewTransaction(prev => {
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

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (value === 'Lainnya') {
      setNewTransaction(prev => ({ ...prev, category: '' }));
    } else {
      setNewTransaction(prev => ({ ...prev, category: value }));
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(displayTransactions.map(t => t.id));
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
        await sheetService.deleteKasRT(id);
        const data = await sheetService.getKasRT();
        setTransactions(data);
      } catch (error) {
        console.error('Error deleting transaction:', error);
      }
    }
  };

  const handleEdit = (transaction: Transaction) => {
    setNewTransaction(transaction);
    setEditingId(transaction.id);
    setIsModalOpen(true);
  };

  const handleBulkDelete = async () => {
    if (window.confirm(`Apakah Anda yakin ingin menghapus ${selectedIds.length} transaksi terpilih?`)) {
      try {
        await Promise.all(selectedIds.map(id => sheetService.deleteKasRT(id)));
        const data = await sheetService.getKasRT();
        setTransactions(data);
        setSelectedIds([]);
      } catch (error) {
        console.error('Error deleting multiple transactions:', error);
      }
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setNewTransaction({
      date: new Date().toISOString().split('T')[0],
      description: '',
      amount: 0,
      type: 'Masuk',
      category: 'Kas',
      paymentMethod: 'Tunai',
      quantity: 1,
      unitPrice: 0,
      notes: ''
    });
    setIsModalOpen(true);
  };

  const handleExport = () => {
    const dataToExport = sortedTransactions.map(t => ({
      Tanggal: t.date,
      Jenis: t.type,
      Metode: t.paymentMethod,
      Kategori: t.category,
      Keterangan: t.description,
      Harga_Satuan: t.unitPrice,
      Qty: t.quantity,
      Total: t.amount,
      Catatan: t.notes
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Kas RT");
    XLSX.writeFile(wb, `Laporan_Kas_RT_${new Date().toISOString().split('T')[0]}.xlsx`);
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
            // If it's a Date object from Excel (usually UTC midnight), 
            // we want the calendar date.
            const year = val.getUTCFullYear();
            const month = String(val.getUTCMonth() + 1).padStart(2, '0');
            const day = String(val.getUTCDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
          }
          return String(val);
        };

        const importedTransactions: Transaction[] = data.map(row => {
          const type = (row.Jenis || row.Tipe || '').toLowerCase();
          const isKeluar = type.includes('keluar') || type.includes('pengeluaran') || type.includes('out');
          
          const method = (row.Metode || '').toLowerCase();
          const isTransfer = method.includes('transfer') || method.includes('bank');

          const unitPrice = Number(row.Harga_Satuan || row['Harga Satuan'] || row.Harga || 0);
          const quantity = Number(row.Qty || row.Jumlah_Barang || row.Kuantitas || 1);
          const total = Number(row.Total || row.Jumlah || row.Amount || (unitPrice * quantity) || 0);

          return {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            date: formatDate(row.Tanggal || row.Date),
            type: isKeluar ? 'Keluar' : 'Masuk',
            paymentMethod: isTransfer ? 'Transfer' : 'Tunai',
            category: row.Kategori || row.Category || 'Lainnya',
            description: row.Keterangan || row.Description || '',
            unitPrice: unitPrice,
            quantity: quantity,
            amount: total,
            notes: row.Catatan || row.Notes || ''
          };
        });

        if (window.confirm(`Impor ${importedTransactions.length} transaksi?`)) {
          await sheetService.bulkAddToCollection('kasRT', importedTransactions);
          const updatedData = await sheetService.getKasRT();
          setTransactions(updatedData);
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
    
    const transactionData: Transaction = {
      id: editingId || Date.now().toString(),
      date: newTransaction.date || new Date().toISOString().split('T')[0],
      description: newTransaction.description || '',
      amount: Number(newTransaction.amount) || 0,
      type: (newTransaction.type as 'Masuk' | 'Keluar') || 'Masuk',
      category: newTransaction.category || 'Lainnya',
      paymentMethod: (newTransaction.paymentMethod as 'Tunai' | 'Transfer') || 'Tunai',
      quantity: Number(newTransaction.quantity) || 1,
      unitPrice: Number(newTransaction.unitPrice) || 0,
      notes: newTransaction.notes || ''
    };

    try {
      if (editingId) {
        await sheetService.updateKasRT(transactionData);
      } else {
        await sheetService.addKasRT(transactionData);
      }

      const data = await sheetService.getKasRT();
      setTransactions(data);
      setIsModalOpen(false);
      setEditingId(null);
      
      // Reset Form
      setNewTransaction({
        date: new Date().toISOString().split('T')[0],
        description: '',
        amount: 0,
        type: 'Masuk',
        category: 'Kas',
        paymentMethod: 'Tunai',
        quantity: 1,
        unitPrice: 0,
        notes: ''
      });
    } catch (error) {
      console.error('Error saving transaction:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kas RT</h1>
          <p className="text-slate-500 text-sm">Laporan keuangan operasional Rukun Tetangga.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit && (
            <button 
              onClick={openAddModal}
              className="inline-flex items-center justify-center px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 transition-all shadow-md"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Catat Transaksi
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
           <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Dana Masuk</h4>
           <div className="flex flex-col gap-1">
              <span className="text-2xl font-bold text-emerald-600">Rp {totalIncome.toLocaleString('id-ID')}</span>
              <div className="flex flex-col gap-1 text-[10px] font-medium text-slate-400 mt-1">
                <span>Tunai: Rp {(transactions.filter(t => t.type === 'Masuk' && t.paymentMethod === 'Tunai').reduce((acc, curr) => acc + curr.amount, 0)).toLocaleString('id-ID')}</span>
                <span>Transfer: Rp {(transactions.filter(t => t.type === 'Masuk' && t.paymentMethod === 'Transfer').reduce((acc, curr) => acc + curr.amount, 0)).toLocaleString('id-ID')}</span>
              </div>
           </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
           <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Dana Keluar</h4>
           <div className="flex flex-col gap-1">
              <span className="text-2xl font-bold text-rose-600">Rp {totalExpense.toLocaleString('id-ID')}</span>
              <div className="flex flex-col gap-1 text-[10px] font-medium text-slate-400 mt-1">
                <span>Tunai: Rp {(transactions.filter(t => t.type === 'Keluar' && t.paymentMethod === 'Tunai').reduce((acc, curr) => acc + curr.amount, 0)).toLocaleString('id-ID')}</span>
                <span>Transfer: Rp {(transactions.filter(t => t.type === 'Keluar' && t.paymentMethod === 'Transfer').reduce((acc, curr) => acc + curr.amount, 0)).toLocaleString('id-ID')}</span>
              </div>
           </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
           <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Saldo Kas</h4>
           <div className="flex flex-col gap-1">
              <span className="text-2xl font-bold text-slate-900">Rp {(cashBalance + transferBalance).toLocaleString('id-ID')}</span>
              <div className="flex flex-col gap-1 text-[10px] font-medium text-slate-400 mt-1">
                <span>Tunai: Rp {cashBalance.toLocaleString('id-ID')}</span>
                <span>Transfer: Rp {transferBalance.toLocaleString('id-ID')}</span>
              </div>
           </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h3 className="font-bold text-slate-900">Riwayat Transaksi</h3>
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
                className="px-2 py-1 border border-slate-200 rounded-lg text-xs outline-none focus:border-indigo-500"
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
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <input 
              type="text" 
              placeholder="Cari..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-indigo-500"
            />
            <input 
              type="date" 
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-indigo-500"
            />
            <select 
              value={filterType} 
              onChange={(e) => setFilterType(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-indigo-500"
            >
              <option value="Semua">Semua Jenis</option>
              <option value="Masuk">Masuk</option>
              <option value="Keluar">Keluar</option>
            </select>
            <select 
              value={filterMethod} 
              onChange={(e) => setFilterMethod(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-indigo-500"
            >
              <option value="Semua">Semua Metode</option>
              <option value="Tunai">Tunai</option>
              <option value="Transfer">Transfer</option>
            </select>
            <select 
              value={filterMonth} 
              onChange={(e) => setFilterMonth(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-indigo-500"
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
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-indigo-500"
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
              <tr className="bg-white text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                <th className="px-6 py-3 w-10">
                   <input 
                     type="checkbox" 
                     onChange={handleSelectAll}
                     checked={displayTransactions.length > 0 && displayTransactions.every(t => selectedIds.includes(t.id))}
                     className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                   />
                </th>
                <th className="px-6 py-3">Tanggal</th>
                <th className="px-6 py-3">Jenis</th>
                <th className="px-6 py-3">Metode</th>
                <th className="px-6 py-3">Keterangan</th>
                <th className="px-6 py-3">Catatan</th>
                <th className="px-6 py-3 text-right">Jumlah</th>
                <th className="px-6 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayTransactions.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/50">
                  <td className="px-6 py-4">
                     <input 
                       type="checkbox" 
                       checked={selectedIds.includes(t.id)}
                       onChange={() => handleSelectRow(t.id)}
                       className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                     />
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-500">{t.date}</td>
                  <td className="px-6 py-4">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${t.type === 'Masuk' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {t.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-500">{t.paymentMethod}</td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-700">
                    <div>{t.description}</div>
                    <div className="text-xs text-slate-400 mt-0.5">{t.category}</div>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-500 italic">{t.notes || '-'}</td>
                  <td className={`px-6 py-4 text-sm font-bold text-right ${t.type === 'Masuk' ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {t.type === 'Masuk' ? '+' : '-'}Rp {t.amount.toLocaleString('id-ID')}
                  </td>
                  <td className="px-6 py-4 text-right">
                     <div className="flex justify-end gap-2">
                       {canEdit && (
                         <button 
                           onClick={() => handleEdit(t)}
                           className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                         >
                           <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                           </svg>
                         </button>
                       )}
                       {canDelete && (
                         <button 
                           onClick={() => handleDelete(t.id)}
                           className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                         >
                           <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                           </svg>
                         </button>
                       )}
                     </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 font-bold border-t-2 border-slate-200 sticky bottom-0 z-10">
              <tr>
                <td colSpan={6} className="px-6 py-4 text-right text-slate-900 uppercase tracking-wider text-[10px]">Total Terfilter:</td>
                <td className="px-6 py-4 text-right">
                  <div className="text-emerald-600">
                    Masuk: Rp {filteredTransactions.filter(t => t.type === 'Masuk').reduce((acc, curr) => acc + curr.amount, 0).toLocaleString('id-ID')}
                  </div>
                  <div className="text-rose-600">
                    Keluar: Rp {filteredTransactions.filter(t => t.type === 'Keluar').reduce((acc, curr) => acc + curr.amount, 0).toLocaleString('id-ID')}
                  </div>
                  <div className="text-slate-900 border-t border-slate-200 mt-1 pt-1">
                    Saldo: Rp {(filteredTransactions.filter(t => t.type === 'Masuk').reduce((acc, curr) => acc + curr.amount, 0) - filteredTransactions.filter(t => t.type === 'Keluar').reduce((acc, curr) => acc + curr.amount, 0)).toLocaleString('id-ID')}
                  </div>
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Add Transaction Modal */}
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
                  <label className="text-xs font-bold text-slate-500 uppercase">Tanggal</label>
                  <input 
                    type="date" 
                    name="date"
                    required
                    value={newTransaction.date}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Jenis Transaksi</label>
                  <select 
                    name="type" 
                    value={newTransaction.type} 
                    onChange={handleInputChange} 
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none"
                  >
                    <option value="Masuk">Pemasukan</option>
                    <option value="Keluar">Pengeluaran</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Kategori</label>
                <select 
                  name="category" 
                  value={categories.includes(newTransaction.category || '') ? newTransaction.category : 'Lainnya'}
                  onChange={handleCategoryChange} 
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none"
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                {!categories.includes(newTransaction.category || '') && (
                  <input 
                    type="text" 
                    name="category" 
                    value={newTransaction.category} 
                    onChange={handleInputChange} 
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none mt-2 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    placeholder="Masukkan kategori..."
                    autoFocus
                  />
                )}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Deskripsi</label>
                <input 
                  type="text" 
                  name="description"
                  required
                  value={newTransaction.description}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none"
                  placeholder="Contoh: Iuran Kebersihan, Beli Lampu..."
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Harga Satuan</label>
                  <input 
                    type="text" 
                    name="unitPrice"
                    value={newTransaction.unitPrice ? Number(newTransaction.unitPrice).toLocaleString('id-ID') : ''}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\./g, '');
                      if (!isNaN(Number(val))) {
                        handleInputChange({
                          target: { name: 'unitPrice', value: val }
                        } as any);
                      }
                    }}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none"
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Qty</label>
                  <input 
                    type="number" 
                    name="quantity"
                    min="1"
                    value={newTransaction.quantity}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Jumlah (Rp)</label>
                  <input 
                    type="text" 
                    name="amount"
                    readOnly
                    value={newTransaction.amount ? Number(newTransaction.amount).toLocaleString('id-ID') : '0'}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm bg-slate-50 font-bold text-indigo-600"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Metode Pembayaran</label>
                <select 
                  name="paymentMethod" 
                  value={newTransaction.paymentMethod} 
                  onChange={handleInputChange} 
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none"
                >
                  <option value="Tunai">Tunai</option>
                  <option value="Transfer">Transfer</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Catatan (Opsional)</label>
                <textarea 
                  name="notes" 
                  rows={2}
                  value={newTransaction.notes} 
                  onChange={handleInputChange} 
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none"
                  placeholder="Tambahkan catatan tambahan..."
                />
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
                  className="px-5 py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/20"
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

export default KasRTPage;
