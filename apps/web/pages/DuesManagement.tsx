
import React, { useState, useEffect, useRef } from 'react';
import { sheetService } from '../services/sheetService';
import { Resident, DueRecord } from '../types';
import * as XLSX from 'xlsx';
import { Download, Upload, MessageSquare, Settings2, Home, Zap, RefreshCw } from 'lucide-react';
import { excelService } from '../services/excelService';
import AdminPasswordModal from '../components/AdminPasswordModal';
import { useAdminConfirm } from '../hooks/useAdminConfirm';
import { useProfile } from '../context/ProfileContext';
import { Link } from 'react-router-dom';

const DuesManagement: React.FC = () => {
  const { profile } = useProfile();
  const [residents, setResidents] = useState<Resident[]>([]);
  const [dues, setDues] = useState<DueRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('Semua Tipe');
  const [searchTerm, setSearchTerm] = useState('');
  const [residentSearch, setResidentSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestionRef = useRef<HTMLDivElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canEditRecord = (due: DueRecord) => {
    if (['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role)) return true;
    if (profile.role === 'warga' && due.residentId === profile.appUser?.residentId) return true;
    return false;
  };

  const canAddRecord = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'warga'].includes(profile.role);
  const canDelete = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role);

  const {
    isAdminPasswordModalOpen,
    confirmAdmin,
    onConfirm,
    onClose
  } = useAdminConfirm();

  const [newDue, setNewDue] = useState<Partial<DueRecord>>({
    residentId: '',
    type: 'Bulanan',
    amount: 50000,
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    status: 'Lunas',
    date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionRef.current && !suggestionRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [resData, duesData] = await Promise.all([
          sheetService.getResidents(),
          sheetService.getDues()
        ]);
        setResidents(resData);
        setDues(duesData);
        if (resData.length > 0) {
          if (profile.role === 'warga' && profile.appUser?.residentId) {
            setNewDue(prev => ({ ...prev, residentId: profile.appUser?.residentId }));
            const resident = resData.find(r => r.id === profile.appUser?.residentId);
            if (resident) {
              setResidentSearch(resident.kepalaKeluarga);
            }
          } else {
            setNewDue(prev => ({ ...prev, residentId: resData[0].id }));
          }
        }
      } catch (error) {
        console.error('Error fetching dues data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resData, duesData] = await Promise.all([
        sheetService.getResidents(),
        sheetService.getDues()
      ]);
      setResidents(resData);
      setDues(duesData);
      if (resData.length > 0 && !editingId) {
        if (profile.role === 'warga' && profile.appUser?.residentId) {
          setNewDue(prev => ({ ...prev, residentId: profile.appUser?.residentId }));
          const resident = resData.find(r => r.id === profile.appUser?.residentId);
          if (resident) {
            setResidentSearch(resident.kepalaKeluarga);
          }
        } else {
          setNewDue(prev => ({ ...prev, residentId: resData[0].id }));
        }
      }
    } catch (error) {
      console.error('Error fetching dues data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (due: DueRecord) => {
    setEditingId(due.id);
    setNewDue(due);
    setResidentSearch(getResidentName(due.residentId));
  };

  const handleDelete = async (id: string) => {
    confirmAdmin(async () => {
      try {
        await sheetService.deleteDue(id);
        fetchData();
      } catch (error) {
        console.error('Error deleting due:', error);
      }
    });
  };

  const handleGenerateDues = async () => {
    setIsGenerating(true);
    try {
      const result = await sheetService.generateDues();
      await fetchData();
      alert(
        result.created > 0
          ? `✓ ${result.created} tagihan baru dibuat dari Master Iuran & Iuran per Rumah yang aktif.${
              result.skipped > 0 ? ` (${result.skipped} sudah pernah dibuat sebelumnya, dilewati.)` : ''
            }`
          : `Tidak ada tagihan baru. ${result.skipped > 0 ? `Semua ${result.skipped} tagihan untuk periode ini sudah pernah dibuat.` : 'Belum ada Master Iuran / Iuran per Rumah yang aktif.'}`
      );
    } catch (error) {
      console.error('Error generating dues:', error);
      alert('Gagal generate tagihan. Silakan coba lagi.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExport = () => {
    const dataToExport = filteredDues.map(due => ({
      Tanggal: due.date,
      Nama_Warga: getResidentName(due.residentId),
      Tipe_Iuran: due.type,
      Bulan: due.type === 'Bulanan' ? months[due.month - 1] : '-',
      Tahun: due.year,
      Jumlah: due.amount,
      Status: due.status
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Iuran Warga");
    XLSX.writeFile(wb, `Laporan_Iuran_Warga_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const data = await excelService.readExcel(file);

      const importedDues: DueRecord[] = data.map(row => {
        // Find resident by name
        const residentName = row.Nama_Warga || row.Nama || row.Kepala_Keluarga || '';
        const resident = residents.find(r => r.kepalaKeluarga.toLowerCase() === residentName.toLowerCase());
        const monthIndex = months.indexOf(row.Bulan || row.Month);
        
        return {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          residentId: resident?.id || residents[0]?.id || '1',
          type: (row.Tipe_Iuran === 'Bulanan' || row.Tipe_Iuran === 'Gang' || row.Tipe_Iuran === 'Sampah') ? row.Tipe_Iuran : 'Bulanan',
          amount: Number(row.Jumlah || row.Amount || row.Total || 0),
          month: monthIndex !== -1 ? monthIndex + 1 : (Number(row.Bulan || row.Month) || 1),
          year: Number(row.Tahun || row.Year) || new Date().getFullYear(),
          status: 'Lunas',
          date: excelService.formatDate(row.Tanggal || row.Date)
        };
      });

      if (importedDues.length > 0) {
        if (window.confirm(`Impor ${importedDues.length} data iuran warga?`)) {
          await sheetService.bulkAddToCollection('dues', importedDues);
          await fetchData();
          alert('Impor berhasil!');
        }
      } else {
        alert('Tidak ada data valid untuk diimpor.');
      }
    } catch (error) {
      console.error('Error importing file:', error);
      alert('Gagal mengimpor file. Pastikan format sesuai.');
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDue.residentId) return;

    const dueData: DueRecord = {
      id: editingId || Date.now().toString(),
      residentId: newDue.residentId,
      type: (newDue.type as 'Bulanan' | 'Gang' | 'Sampah') || 'Bulanan',
      amount: newDue.amount || 0,
      month: newDue.month || 1,
      year: newDue.year || 2023,
      status: 'Lunas',
      date: newDue.date || new Date().toISOString().split('T')[0]
    };

    try {
      if (editingId) {
        await sheetService.updateDue(dueData);
      } else {
        await sheetService.addDue(dueData);
      }
      
      setEditingId(null);
      setResidentSearch('');
      setNewDue({
        residentId: residents[0]?.id || '',
        type: 'Bulanan',
        amount: 50000,
        month: new Date().getMonth() + 1,
        year: new Date().getFullYear(),
        status: 'Lunas',
        date: new Date().toISOString().split('T')[0]
      });
      
      await fetchData();
    } catch (error) {
      console.error('Error saving due:', error);
    }
  };

  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    setNewDue({ ...newDue, amount: parseInt(value) || 0 });
  };

  const displayAmount = newDue.amount ? newDue.amount.toLocaleString('id-ID') : '';

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const getResidentName = (id: string) => {
    return residents.find(r => r.id === id)?.kepalaKeluarga || 'Warga';
  };

  const filteredDues = dues.filter(due => {
    const matchesType = filterType === 'Semua Tipe' || due.type === filterType;
    const residentName = getResidentName(due.residentId).toLowerCase();
    const matchesSearch = residentName.includes(searchTerm.toLowerCase());
    
    // Filter by residentId if user is warga
    const isWarga = profile.role === 'warga';
    const matchesResident = !isWarga || due.residentId === profile.appUser?.residentId;
    
    return matchesType && matchesSearch && matchesResident;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manajemen Iuran</h1>
          <p className="text-slate-500 text-sm">Monitor pembayaran bulanan, iuran gang, dan iuran sampah.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role) && (
            <Link
              to="/app/iuran/master"
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-50 transition-all"
            >
              <Settings2 className="w-4 h-4 text-amber-500" />
              Master Iuran
            </Link>
          )}
          {['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role) && (
            <Link
              to="/app/iuran/rumah"
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-50 transition-all"
            >
              <Home className="w-4 h-4 text-amber-500" />
              Iuran per Rumah
            </Link>
          )}
          {['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role) && (
            <button
              onClick={handleGenerateDues}
              disabled={isGenerating}
              title="Buat tagihan dari Master Iuran & Iuran per Rumah yang jadwalnya jatuh hari ini"
              className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-slate-900 text-sm font-bold rounded-xl hover:bg-amber-400 transition-all shadow-lg shadow-amber-500/20 disabled:opacity-60"
            >
              {isGenerating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
              Generate Tagihan Sekarang
            </button>
          )}
          {['admin', 'bendahara', 'sekertaris'].includes(profile.role) && (
            <Link
              to="/app/wa-gateway"
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-sm font-bold rounded-xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20"
            >
              <MessageSquare className="w-4 h-4" />
              Kirim Pengingat WA
            </Link>
          )}
          <button 
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-50 transition-all"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
           <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
             <h3 className="font-bold">Daftar Pembayaran</h3>
             <div className="flex flex-1 max-w-md gap-2">
               <div className="relative flex-1">
                 <input 
                   type="text" 
                   placeholder="Cari nama warga..." 
                   className="w-full pl-9 pr-4 py-1.5 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-amber-500/20 outline-none"
                   value={searchTerm}
                   onChange={(e) => setSearchTerm(e.target.value)}
                 />
                 <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 absolute left-3 top-2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                 </svg>
               </div>
               <select 
                className="text-xs font-semibold px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none bg-white"
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
               >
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
                    <th className="px-6 py-3">Tanggal</th>
                    <th className="px-6 py-3">Warga</th>
                    <th className="px-6 py-3">Tipe Iuran</th>
                    <th className="px-6 py-3">Jumlah</th>
                    <th className="px-6 py-3">Status</th>
                    {canAddRecord && <th className="px-6 py-3 text-center">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDues.map(due => (
                    <tr key={due.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 text-xs text-slate-500 font-medium">
                        {new Date(due.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-700">{getResidentName(due.residentId)}</td>
                      <td className="px-6 py-4 text-xs">{due.type}</td>
                      <td className="px-6 py-4 text-xs font-semibold">Rp {due.amount.toLocaleString('id-ID')}</td>
                      <td className="px-6 py-4"><span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded uppercase">{due.status}</span></td>
                      {canAddRecord && (
                        <td className="px-6 py-4">
                          {canEditRecord(due) && (
                            <div className="flex items-center justify-center gap-2">
                              <button 
                                onClick={() => handleEdit(due)}
                                className="p-1 text-slate-400 hover:text-emerald-600 transition-colors"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>
                              {canDelete && (
                                <button 
                                  onClick={() => handleDelete(due.id)}
                                  className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                  {filteredDues.length === 0 && (
                    <tr>
                      <td colSpan={canAddRecord ? 6 : 5} className="px-6 py-8 text-center text-slate-500 text-sm">Belum ada data pembayaran.</td>
                    </tr>
                  )}
                </tbody>
             </table>
           </div>
        </div>

        <div className="space-y-6">
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-xl">
             <h3 className="text-sm font-medium text-slate-400 mb-1">Total Saldo Kas</h3>
             <p className="text-3xl font-bold mb-4">Rp {dues.reduce((acc, curr) => acc + curr.amount, 0).toLocaleString('id-ID')}</p>
          </div>

          {canAddRecord && (
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
               <h4 className="font-bold text-slate-900 mb-4">{editingId ? 'Edit Pembayaran' : 'Input Pembayaran Baru'}</h4>
               <form onSubmit={handleSubmit} className="space-y-4">
                <div className="relative" ref={suggestionRef}>
                  <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Cari Warga</label>
                  <div className="relative">
                    <input 
                      type="text"
                      placeholder="Ketik nama warga..."
                      value={residentSearch}
                      onChange={(e) => {
                        const val = e.target.value;
                        setResidentSearch(val);
                        setShowSuggestions(true);
                        
                        // Reset selection if typing
                        setNewDue(prev => ({ ...prev, residentId: '' }));
                      }}
                      onFocus={() => setShowSuggestions(true)}
                      disabled={profile.role === 'warga'}
                      className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 disabled:bg-slate-50 disabled:text-slate-500"
                    />
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  
                  {showSuggestions && residentSearch && profile.role !== 'warga' && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                      {residents
                        .filter(r => r.kepalaKeluarga.toLowerCase().includes(residentSearch.toLowerCase()))
                        .map(r => (
                          <button
                            key={r.id}
                            type="button"
                            className="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
                            onClick={() => {
                              setResidentSearch(r.kepalaKeluarga);
                              setNewDue(prev => ({ ...prev, residentId: r.id }));
                              setShowSuggestions(false);
                            }}
                          >
                            <div className="font-medium text-slate-900">{r.kepalaKeluarga}</div>
                            <div className="text-[10px] text-slate-400">Blok {r.blok}/{r.noRumah} • {r.gang}</div>
                          </button>
                        ))}
                      {residents.filter(r => r.kepalaKeluarga.toLowerCase().includes(residentSearch.toLowerCase())).length === 0 && (
                        <div className="px-4 py-3 text-xs text-slate-400 italic">Warga tidak ditemukan</div>
                      )}
                    </div>
                  )}
                  {newDue.residentId && (
                    <div className="flex items-center gap-2 mt-1 px-2 py-1 bg-emerald-50 rounded-lg border border-emerald-100 animate-fadeIn">
                      <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></div>
                      <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Warga Terpilih</span>
                    </div>
                  )}
                </div>
                <div>
                   <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Tipe</label>
                   <div className="grid grid-cols-3 gap-2">
                      {['Bulanan', 'Gang', 'Sampah'].map(type => (
                        <button 
                          key={type}
                          type="button" 
                          onClick={() => setNewDue({...newDue, type: type as any})}
                          className={`text-[10px] font-bold border p-2 rounded-lg transition-colors ${newDue.type === type ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-200 hover:bg-slate-50'}`}
                        >
                          {type}
                        </button>
                      ))}
                   </div>
                </div>
                {newDue.type === 'Bulanan' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Bulan</label>
                      <select 
                        className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                        value={newDue.month}
                        onChange={e => setNewDue({...newDue, month: parseInt(e.target.value)})}
                      >
                        {months.map((m, i) => (
                          <option key={m} value={i + 1}>{m}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Tahun</label>
                      <select 
                        className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                        value={newDue.year}
                        onChange={e => setNewDue({...newDue, year: parseInt(e.target.value)})}
                      >
                        {[2023, 2024, 2025, 2026].map(y => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Jumlah (Rp)</label>
                  <input 
                    type="text"
                    className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 outline-none"
                    value={displayAmount}
                    onChange={handleAmountChange}
                    placeholder="Contoh: 50.000"
                  />
                </div>
                <div className="flex gap-2">
                  <button 
                    type="submit"
                    className="flex-1 py-3 bg-amber-500 text-slate-900 font-bold rounded-xl text-sm shadow-lg shadow-amber-500/20 hover:bg-amber-400 transition-all"
                  >
                    {editingId ? 'Simpan Perubahan' : 'Simpan Transaksi'}
                  </button>
                  {editingId && (
                    <button 
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setResidentSearch('');
                        setNewDue({
                          residentId: residents[0]?.id || '',
                          type: 'Bulanan',
                          amount: 50000,
                          month: new Date().getMonth() + 1,
                          year: new Date().getFullYear(),
                          status: 'Lunas',
                          date: new Date().toISOString().split('T')[0]
                        });
                      }}
                      className="px-4 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl text-sm hover:bg-slate-50 transition-all"
                    >
                      Batal
                    </button>
                  )}
                </div>
             </form>
          </div>
          )}
        </div>
      </div>
      <AdminPasswordModal 
        isOpen={isAdminPasswordModalOpen}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    </div>
  );
};

export default DuesManagement;
