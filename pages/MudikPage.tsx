import React, { useState, useEffect } from 'react';
import { sheetService } from '../services/sheetService';
import { MudikRecord, Resident } from '../types';
import { useProfile } from '../context/ProfileContext';
import AdminPasswordModal from '../components/AdminPasswordModal';
import { useAdminConfirm } from '../hooks/useAdminConfirm';

const MudikPage: React.FC = () => {
  const { profile } = useProfile();
  const [mudikRecords, setMudikRecords] = useState<MudikRecord[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [securityGuards, setSecurityGuards] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterGang, setFilterGang] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const {
    isAdminPasswordModalOpen,
    confirmAdmin,
    onConfirm,
    onClose
  } = useAdminConfirm();

  const [formData, setFormData] = useState<Partial<MudikRecord>>({
    residentId: '',
    residentName: '',
    alamat: '',
    blok: '',
    noRumah: '',
    gang: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    destination: '',
    emergencyContact: '',
    status: 'Mudik',
    notes: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [mudikData, residentsData, guardsData] = await Promise.all([
        sheetService.getMudikRecords(),
        sheetService.getResidents(),
        sheetService.getSecurityGuards()
      ]);
      setMudikRecords(mudikData);
      setResidents(residentsData);
      setSecurityGuards(guardsData);
    } catch (error) {
      console.error('Failed to fetch data', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenModal = (record?: MudikRecord) => {
    if (record) {
      setEditingId(record.id);
      const resident = getResidentDetails(record.residentId);
      setFormData({ 
        ...record,
        residentName: getResidentName(record.residentId, record.residentName),
        alamat: record.alamat || resident?.alamat || '',
        blok: record.blok || resident?.blok || '',
        noRumah: record.noRumah || resident?.noRumah || '',
        gang: record.gang || resident?.gang || ''
      });
    } else {
      setEditingId(null);
      setFormData({
        residentId: '',
        residentName: '',
        alamat: '',
        blok: '',
        noRumah: '',
        gang: '',
        startDate: new Date().toISOString().split('T')[0],
        endDate: '',
        destination: '',
        emergencyContact: '',
        status: 'Mudik',
        notes: ''
      });
    }
    setIsModalOpen(true);
  };

  const handleResidentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const selectedResident = residents.find(r => `${r.kepalaKeluarga} - Blok ${r.blok}/${r.noRumah}` === value || r.kepalaKeluarga === value);
    
    if (selectedResident) {
      setFormData({
        ...formData,
        residentName: selectedResident.kepalaKeluarga,
        residentId: selectedResident.id,
        alamat: selectedResident.alamat || '',
        blok: selectedResident.blok || '',
        noRumah: selectedResident.noRumah || '',
        gang: selectedResident.gang || ''
      });
    } else {
      setFormData({
        ...formData,
        residentName: value,
        residentId: ''
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.residentId) {
      alert('Silakan pilih warga dari daftar yang tersedia.');
      return;
    }

    // Check for duplicate name in Mudik
    const isDuplicateMudik = mudikRecords.some(
      record => getResidentName(record.residentId, record.residentName).toLowerCase() === (formData.residentName || '').toLowerCase() && record.id !== editingId
    );
    
    if (isDuplicateMudik) {
      alert('Nama warga sudah ada di Data Mudik!');
      return;
    }

    // Check for duplicate name in Satpam Jaga
    const isDuplicateSatpam = securityGuards.some(
      guard => guard.name?.toLowerCase() === formData.residentName?.toLowerCase()
    );

    if (isDuplicateSatpam) {
      alert('Nama warga sudah terdaftar di Jadwal Satpam Jaga! Tidak dapat ditambahkan ke Data Mudik.');
      return;
    }

    try {
      const dataToSave = { ...formData };
      if (dataToSave.status === 'Tidak Mudik') {
        dataToSave.startDate = '';
        dataToSave.endDate = '';
        dataToSave.destination = '';
      }

      if (editingId) {
        await sheetService.updateMudikRecord({ ...dataToSave, id: editingId } as MudikRecord);
      } else {
        await sheetService.addMudikRecord({ ...dataToSave, id: Date.now().toString() } as MudikRecord);
      }
      fetchData();
      setIsModalOpen(false);
    } catch (error) {
      console.error('Error saving record', error);
    }
  };

  const handleDelete = async (id: string) => {
    confirmAdmin(async () => {
      try {
        await sheetService.deleteMudikRecord(id);
        fetchData();
        setSelectedIds(prev => prev.filter(selectedId => selectedId !== id));
      } catch (error) {
        console.error('Error deleting record', error);
      }
    });
  };

  const handleBulkDelete = async () => {
    confirmAdmin(async () => {
      try {
        await Promise.all(selectedIds.map(id => sheetService.deleteMudikRecord(id)));
        fetchData();
        setSelectedIds([]);
      } catch (error) {
        console.error('Error bulk deleting records', error);
      }
    });
  };

  const getResidentName = (id?: string, name?: string, record?: any) => {
    if (name) return name;
    if (record?.reportedBy) return record.reportedBy;
    const resId = id || record?.resident_id;
    if (!resId) return 'Unknown Resident';
    const resident = residents.find(r => r.id === resId || r.$id === resId);
    return resident ? resident.kepalaKeluarga : 'Unknown Resident';
  };

  const getResidentDetails = (id?: string, record?: any) => {
    const resId = id || record?.resident_id;
    if (!resId) return null;
    return residents.find(r => r.id === resId || r.$id === resId) || null;
  };

  const filteredRecords = mudikRecords.filter(record => {
    const resident = getResidentDetails(record.residentId, record);
    const nameMatch = getResidentName(record.residentId, record.residentName, record).toLowerCase().includes(searchTerm.toLowerCase());
    const destMatch = (record.destination || '').toLowerCase().includes(searchTerm.toLowerCase());
    const searchMatch = nameMatch || destMatch;

    const startDate = record.startDate || record.departureDate || '';
    const endDate = record.endDate || record.returnDate || '';
    const dateMatch = filterDate ? (startDate === filterDate || endDate === filterDate) : true;
    const recordGang = record.gang || resident?.gang || '';
    const gangMatch = filterGang ? recordGang === filterGang : true;
    const statusMatch = filterStatus ? record.status === filterStatus : true;

    return searchMatch && dateMatch && gangMatch && statusMatch;
  });

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredRecords.length && filteredRecords.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredRecords.map(r => r.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const canEditRecord = (record: MudikRecord) => {
    if (['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role)) return true;
    if (profile.role === 'warga' && record.residentId === profile.appUser?.residentId) return true;
    return false;
  };
  
  const canAddRecord = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'warga'].includes(profile.role);
  const canBulkDelete = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role);

  // Get unique gangs for filter dropdown
  const uniqueGangs = Array.from(new Set(mudikRecords.map(r => r.gang || getResidentDetails(r.residentId)?.gang).filter(Boolean))).sort();

  const stats = {
    total: mudikRecords.length,
    active: mudikRecords.filter(r => ['Mudik', 'Berangkat', 'Dalam Perjalanan'].includes(r.status)).length,
    notMudik: mudikRecords.filter(r => ['Tidak Mudik', 'Kembali', 'Selesai'].includes(r.status)).length,
    today: mudikRecords.filter(r => (r.startDate || r.departureDate) === new Date().toISOString().split('T')[0]).length
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Data Warga Mudik</h1>
          <p className="text-slate-500">Pantau warga yang sedang bepergian/mudik.</p>
        </div>
        <div className="flex items-center gap-3">
          {selectedIds.length > 0 && canBulkDelete && (
            <button 
              onClick={handleBulkDelete}
              className="px-4 py-2 bg-rose-50 text-rose-600 font-bold rounded-xl hover:bg-rose-100 transition-all flex items-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Hapus ({selectedIds.length})
            </button>
          )}
          {canAddRecord && (
            <button 
              onClick={() => handleOpenModal()}
              className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20"
            >
              + Catat Mudik
            </button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Total Data</p>
              <h3 className="text-2xl font-bold text-slate-900">{stats.total}</h3>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Sedang Mudik</p>
              <h3 className="text-2xl font-bold text-amber-600">{stats.active}</h3>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Tidak Mudik</p>
              <h3 className="text-2xl font-bold text-emerald-600">{stats.notMudik}</h3>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2-2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Berangkat Hari Ini</p>
              <h3 className="text-2xl font-bold text-blue-600">{stats.today}</h3>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input 
            type="text" 
            placeholder="Cari nama atau tujuan..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-slate-900/20 outline-none"
          />
        </div>
        <div className="flex flex-wrap md:flex-nowrap gap-4">
          <input 
            type="date" 
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-slate-900/20 outline-none"
          />
          <select 
            value={filterGang}
            onChange={(e) => setFilterGang(e.target.value)}
            className="px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-slate-900/20 outline-none"
          >
            <option value="">Semua Gang</option>
            {uniqueGangs.map(g => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <select 
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-slate-900/20 outline-none"
          >
            <option value="">Semua Status</option>
            <option value="Mudik">Mudik</option>
            <option value="Tidak Mudik">Tidak Mudik</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wider">
                <th className="px-6 py-4 w-10">
                  <input 
                    type="checkbox" 
                    className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                    checked={filteredRecords.length > 0 && selectedIds.length === filteredRecords.length}
                    onChange={toggleSelectAll}
                  />
                </th>
                <th className="px-6 py-4">Nama Warga</th>
                <th className="px-6 py-4">Alamat</th>
                <th className="px-6 py-4">Tujuan</th>
                <th className="px-6 py-4">Tanggal</th>
                <th className="px-6 py-4">Kontak Darurat</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-slate-500">Memuat data...</td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-slate-500">Belum ada data mudik.</td>
                </tr>
              ) : (
                filteredRecords.map((record) => {
                  const resident = getResidentDetails(record.residentId, record);
                  const alamat = record.alamat || resident?.alamat || '';
                  const blok = record.blok || resident?.blok || '';
                  const noRumah = record.noRumah || resident?.noRumah || '';
                  const startDate = record.startDate || record.departureDate || '';
                  const endDate = record.endDate || record.returnDate || '';
                  const isMudik = ['Mudik', 'Berangkat', 'Dalam Perjalanan'].includes(record.status);
                  
                  return (
                  <tr key={record.id} className={`hover:bg-slate-50/50 transition-colors ${selectedIds.includes(record.id) ? 'bg-slate-50' : ''}`}>
                    <td className="px-6 py-4">
                      <input 
                        type="checkbox" 
                        className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                        checked={selectedIds.includes(record.id)}
                        onChange={() => toggleSelectOne(record.id)}
                      />
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-900">{getResidentName(record.residentId, record.residentName, record)}</td>
                    <td className="px-6 py-4 text-slate-600">
                      {alamat ? `${alamat} ` : ''}
                      {blok || noRumah ? `Blok ${blok}/${noRumah}` : ''}
                    </td>
                    <td className="px-6 py-4 text-slate-600">{isMudik || record.status === 'Selesai' ? record.destination : '-'}</td>
                    <td className="px-6 py-4 text-slate-600 text-xs">
                      {isMudik || record.status === 'Selesai' ? `${startDate} s/d ${endDate || '?'}` : '-'}
                    </td>
                    <td className="px-6 py-4 text-slate-600">{record.emergencyContact || '-'}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
                        isMudik ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'
                      }`}>
                        {record.status === 'Berangkat' ? 'Mudik' : (record.status === 'Kembali' ? 'Tidak Mudik' : record.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {canEditRecord(record) && (
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => handleOpenModal(record)}
                            className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button 
                            onClick={() => handleDelete(record.id)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )})
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center shrink-0">
              <h2 className="text-xl font-bold text-slate-900">{editingId ? 'Edit Data Mudik' : 'Catat Warga Mudik'}</h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="overflow-y-auto p-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2 col-span-2">
                    <label className="text-xs font-bold text-slate-500">Nama Warga</label>
                    <input 
                      type="text" 
                      required 
                      list="resident-list"
                      value={formData.residentName || ''} 
                      onChange={handleResidentChange} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none"
                      placeholder="Ketik nama warga atau pilih dari list..."
                    />
                    <datalist id="resident-list">
                      {residents.map(r => (
                        <option key={r.id} value={`${r.kepalaKeluarga} - Blok ${r.blok}/${r.noRumah}`} />
                      ))}
                    </datalist>
                  </div>

                  <div className="space-y-2 col-span-2">
                    <label className="text-xs font-bold text-slate-500">Alamat</label>
                    <input 
                      type="text" 
                      value={formData.alamat || ''} 
                      onChange={(e) => setFormData({...formData, alamat: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                      placeholder="Contoh: Jl. Melati"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Blok</label>
                    <input 
                      type="text" 
                      value={formData.blok || ''} 
                      onChange={(e) => setFormData({...formData, blok: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                      placeholder="Contoh: A"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">No Rumah</label>
                    <input 
                      type="text" 
                      value={formData.noRumah || ''} 
                      onChange={(e) => setFormData({...formData, noRumah: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                      placeholder="Contoh: 01"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Gang</label>
                    <input 
                      type="text" 
                      value={formData.gang || ''} 
                      onChange={(e) => setFormData({...formData, gang: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                      placeholder="Contoh: Gang 1"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Status</label>
                    <select 
                      value={formData.status} 
                      onChange={(e) => setFormData({...formData, status: e.target.value as any})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none"
                    >
                      <option value="Mudik">Mudik</option>
                      <option value="Tidak Mudik">Tidak Mudik</option>
                    </select>
                  </div>

                  {formData.status === 'Mudik' && (
                    <>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-500">Tanggal Berangkat</label>
                        <input 
                          type="date" 
                          required 
                          value={formData.startDate} 
                          onChange={(e) => setFormData({...formData, startDate: e.target.value})} 
                          className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-500">Tanggal Kembali (Rencana)</label>
                        <input 
                          type="date" 
                          value={formData.endDate} 
                          onChange={(e) => setFormData({...formData, endDate: e.target.value})} 
                          className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                        />
                      </div>
                      <div className="space-y-2 col-span-2">
                        <label className="text-xs font-bold text-slate-500">Tujuan Mudik</label>
                        <input 
                          type="text" 
                          required 
                          value={formData.destination} 
                          onChange={(e) => setFormData({...formData, destination: e.target.value})} 
                          className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                          placeholder="Contoh: Surabaya"
                        />
                      </div>
                    </>
                  )}

                  <div className="space-y-2 col-span-2">
                    <label className="text-xs font-bold text-slate-500">Kontak Darurat</label>
                    <input 
                      type="text" 
                      required 
                      value={formData.emergencyContact} 
                      onChange={(e) => setFormData({...formData, emergencyContact: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                      placeholder="No HP / Keluarga"
                    />
                  </div>
                  
                  <div className="space-y-2 col-span-2">
                    <label className="text-xs font-bold text-slate-500">Catatan Tambahan</label>
                    <textarea 
                      value={formData.notes} 
                      onChange={(e) => setFormData({...formData, notes: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                      placeholder="Contoh: Titip kunci di satpam, lampu teras nyala"
                      rows={3}
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors">Batal</button>
                  <button type="submit" className="px-5 py-2.5 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20">Simpan</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      <AdminPasswordModal 
        isOpen={isAdminPasswordModalOpen}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    </div>
  );
};

export default MudikPage;
