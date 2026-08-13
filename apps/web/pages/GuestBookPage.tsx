import React, { useState, useEffect, useMemo } from 'react';
import { sheetService } from '../services/sheetService';
import { GuestBookEntry, Resident } from '../types';
import { useProfile } from '../context/ProfileContext';
import { Search, Filter, RefreshCw, Eye, LogOut, Edit, Trash2 } from 'lucide-react';
import AdminPasswordModal from '../components/AdminPasswordModal';
import { useAdminConfirm } from '../hooks/useAdminConfirm';

const GuestBookPage: React.FC = () => {
  const { profile } = useProfile();
  const [guests, setGuests] = useState<GuestBookEntry[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const {
    isAdminPasswordModalOpen,
    confirmAdmin,
    onConfirm,
    onClose
  } = useAdminConfirm();
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('Semua Status');
  const [filterType, setFilterType] = useState('Semua Tipe');
  const [filterDate, setFilterDate] = useState('');

  // View Modal
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewingGuest, setViewingGuest] = useState<GuestBookEntry | null>(null);
  
  const [formData, setFormData] = useState<Partial<GuestBookEntry>>({
    name: '',
    visitDate: new Date().toISOString().split('T')[0],
    visitTime: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    purpose: '',
    hostResidentId: '',
    hostName: '',
    vehicleNumber: '',
    photo: '',
    status: 'Sedang di dalam',
    type: 'Tamu'
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [guestData, residentData] = await Promise.all([
        sheetService.getGuestBookEntries(),
        sheetService.getResidents()
      ]);
      setGuests(guestData);
      setResidents(residentData);
    } catch (error) {
      console.error('Failed to fetch data', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenModal = (guest?: GuestBookEntry) => {
    if (guest) {
      setEditingId(guest.id);
      setFormData({ ...guest });
    } else {
      setEditingId(null);
      setFormData({
        name: '',
        visitDate: new Date().toISOString().split('T')[0],
        visitTime: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        purpose: '',
        hostResidentId: '',
        hostName: '',
        vehicleNumber: '',
        photo: '',
        status: 'Sedang di dalam',
        type: 'Tamu'
      });
    }
    setIsModalOpen(true);
  };

  const handleHostChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const selectedResident = residents.find(r => `${r.kepalaKeluarga} - Blok ${r.blok}/${r.noRumah}` === value);
    
    setFormData({
      ...formData,
      hostName: value,
      hostResidentId: selectedResident ? selectedResident.id : ''
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await sheetService.updateGuestBookEntry({ ...formData, id: editingId } as GuestBookEntry);
      } else {
        await sheetService.addGuestBookEntry({ ...formData, id: Date.now().toString() } as GuestBookEntry);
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
        await sheetService.deleteGuestBookEntry(id);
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
        await Promise.all(selectedIds.map(id => sheetService.deleteGuestBookEntry(id)));
        fetchData();
        setSelectedIds([]);
      } catch (error) {
        console.error('Error bulk deleting records', error);
      }
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === guests.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(guests.map(r => r.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const getResidentName = (id?: string, name?: string) => {
    if (name) return name;
    if (!id) return '-';
    const resident = residents.find(r => r.id === id);
    return resident ? resident.kepalaKeluarga : 'Unknown Resident';
  };

  const getResidentBlok = (id?: string) => {
    if (!id) return '';
    const resident = residents.find(r => r.id === id);
    return resident ? `Blok ${resident.blok}/${resident.noRumah}` : '';
  };

  const handleCheckout = async (guest: GuestBookEntry) => {
    if (window.confirm(`Konfirmasi checkout untuk tamu ${guest.name}?`)) {
      try {
        const updatedGuest: GuestBookEntry = {
          ...guest,
          status: 'Checkout',
          checkoutDate: new Date().toISOString().split('T')[0],
          checkoutTime: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
        };
        await sheetService.updateGuestBookEntry(updatedGuest);
        fetchData();
      } catch (error) {
        console.error('Error during checkout', error);
      }
    }
  };

  const handleView = (guest: GuestBookEntry) => {
    setViewingGuest(guest);
    setIsViewModalOpen(true);
  };

  const resetFilters = () => {
    setSearchTerm('');
    setFilterStatus('Semua Status');
    setFilterType('Semua Tipe');
    setFilterDate('');
  };

  const canEdit = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'satpam'].includes(profile.role);

  // Statistics
  const today = new Date().toISOString().split('T')[0];
  const stats = useMemo(() => {
    return {
      today: guests.filter(g => g.visitDate === today).length,
      inside: guests.filter(g => g.status === 'Sedang di dalam' || !g.status).length,
      overnight: guests.filter(g => g.status === 'Menginap').length,
      total: guests.length
    };
  }, [guests, today]);

  // Filtering
  const filteredGuests = useMemo(() => {
    return guests.filter(guest => {
      const searchLower = searchTerm.toLowerCase();
      const residentBlok = getResidentBlok(guest.hostResidentId).toLowerCase();
      const matchesSearch = 
        guest.name.toLowerCase().includes(searchLower) ||
        (guest.hostName && guest.hostName.toLowerCase().includes(searchLower)) ||
        residentBlok.includes(searchLower) ||
        (guest.vehicleNumber && guest.vehicleNumber.toLowerCase().includes(searchLower));

      const matchesStatus = filterStatus === 'Semua Status' || guest.status === filterStatus || (!guest.status && filterStatus === 'Sedang di dalam');
      const matchesType = filterType === 'Semua Tipe' || guest.type === filterType || (!guest.type && filterType === 'Tamu');
      const matchesDate = filterDate === '' || guest.visitDate === filterDate;

      return matchesSearch && matchesStatus && matchesType && matchesDate;
    });
  }, [guests, searchTerm, filterStatus, filterType, filterDate, residents]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Buku Tamu</h1>
          <p className="text-slate-500">Catatan kunjungan tamu lingkungan.</p>
        </div>
        <div className="flex items-center gap-3">
          {selectedIds.length > 0 && canEdit && (
            <button 
              onClick={handleBulkDelete}
              className="px-4 py-2 bg-rose-50 text-rose-600 font-bold rounded-xl hover:bg-rose-100 transition-all flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Hapus ({selectedIds.length})
            </button>
          )}
          {canEdit && (
            <button 
              onClick={() => handleOpenModal()}
              className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20"
            >
              + Catat Tamu
            </button>
          )}
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-center">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Tamu Hari Ini</p>
          <p className="text-2xl font-black text-slate-900">{stats.today}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-center">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Sedang di Dalam</p>
          <p className="text-2xl font-black text-amber-600">{stats.inside}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-center">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Tamu Menginap</p>
          <p className="text-2xl font-black text-indigo-600">{stats.overnight}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-center">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Total Semua Tamu</p>
          <p className="text-2xl font-black text-emerald-600">{stats.total}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Cari nama, blok, plat nomor..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
          <select 
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none bg-white min-w-[140px]"
          >
            <option value="Semua Status">Semua Status</option>
            <option value="Sedang di dalam">Sedang di dalam</option>
            <option value="Menginap">Menginap</option>
            <option value="Checkout">Checkout</option>
          </select>
          <select 
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none bg-white min-w-[140px]"
          >
            <option value="Semua Tipe">Semua Tipe</option>
            <option value="Tamu">Tamu</option>
            <option value="Keluarga">Keluarga</option>
            <option value="Kurir">Kurir</option>
            <option value="Pekerja">Pekerja</option>
            <option value="Lainnya">Lainnya</option>
          </select>
          <input 
            type="date" 
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none bg-white"
          />
          <button 
            onClick={resetFilters}
            className="p-2 border border-slate-200 text-slate-500 rounded-xl hover:bg-slate-50 transition-colors flex items-center justify-center"
            title="Reset Filter"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wider">
                {canEdit && (
                  <th className="px-6 py-4 w-10">
                    <input 
                      type="checkbox" 
                      className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                      checked={filteredGuests.length > 0 && selectedIds.length === filteredGuests.length}
                      onChange={toggleSelectAll}
                    />
                  </th>
                )}
                <th className="px-6 py-4">Waktu</th>
                <th className="px-6 py-4">Nama Tamu</th>
                <th className="px-6 py-4">Tipe & Status</th>
                <th className="px-6 py-4">Mengunjungi</th>
                <th className="px-6 py-4">Kendaraan</th>
                {canEdit && <th className="px-6 py-4 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={canEdit ? 7 : 5} className="px-6 py-8 text-center text-slate-500">Memuat data...</td>
                </tr>
              ) : filteredGuests.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 7 : 5} className="px-6 py-8 text-center text-slate-500">Belum ada data tamu.</td>
                </tr>
              ) : (
                filteredGuests.map((guest) => (
                  <tr key={guest.id} className={`hover:bg-slate-50/50 transition-colors ${selectedIds.includes(guest.id) ? 'bg-slate-50' : ''}`}>
                    {canEdit && (
                      <td className="px-6 py-4">
                        <input 
                          type="checkbox" 
                          className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                          checked={selectedIds.includes(guest.id)}
                          onChange={() => toggleSelectOne(guest.id)}
                        />
                      </td>
                    )}
                    <td className="px-6 py-4 text-slate-600 text-xs">
                      <div className="font-bold text-slate-900">{guest.visitDate}</div>
                      <div>{guest.visitTime}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900">{guest.name}</div>
                      <div className="text-xs text-slate-500">{guest.purpose}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1 items-start">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-xs font-medium">
                          {guest.type || 'Tamu'}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                          guest.status === 'Checkout' ? 'bg-slate-100 text-slate-600' :
                          guest.status === 'Menginap' ? 'bg-indigo-50 text-indigo-600' :
                          'bg-amber-50 text-amber-600'
                        }`}>
                          {guest.status || 'Sedang di dalam'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600 text-sm">
                      <div className="font-medium">{getResidentName(guest.hostResidentId, guest.hostName)}</div>
                      <div className="text-xs">{getResidentBlok(guest.hostResidentId)}</div>
                    </td>
                    <td className="px-6 py-4">
                      {guest.vehicleNumber ? (
                        <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs font-mono font-bold">
                          {guest.vehicleNumber}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {canEdit && (
                        <div className="flex justify-end gap-1">
                          {(!guest.status || guest.status === 'Sedang di dalam' || guest.status === 'Menginap') && (
                            <button 
                              onClick={() => handleCheckout(guest)}
                              className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                              title="Konfirmasi Checkout"
                            >
                              <LogOut className="w-4 h-4" />
                            </button>
                          )}
                          <button 
                            onClick={() => handleView(guest)}
                            className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Lihat Detail"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleOpenModal(guest)}
                            className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDelete(guest.id)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Hapus"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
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
              <h2 className="text-xl font-bold text-slate-900">{editingId ? 'Edit Tamu' : 'Catat Tamu Baru'}</h2>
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
                    <label className="text-xs font-bold text-slate-500">Nama Tamu</label>
                    <input 
                      type="text" 
                      required 
                      value={formData.name} 
                      onChange={(e) => setFormData({...formData, name: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                      placeholder="Nama Lengkap Tamu"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Tipe Tamu</label>
                    <select 
                      value={formData.type || 'Tamu'} 
                      onChange={(e) => setFormData({...formData, type: e.target.value as any})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none bg-white"
                    >
                      <option value="Tamu">Tamu</option>
                      <option value="Keluarga">Keluarga</option>
                      <option value="Kurir">Kurir</option>
                      <option value="Pekerja">Pekerja</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Status</label>
                    <select 
                      value={formData.status || 'Sedang di dalam'} 
                      onChange={(e) => setFormData({...formData, status: e.target.value as any})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none bg-white"
                    >
                      <option value="Sedang di dalam">Sedang di dalam</option>
                      <option value="Menginap">Menginap</option>
                      <option value="Checkout">Checkout</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Tanggal Berkunjung</label>
                    <input 
                      type="date" 
                      required 
                      value={formData.visitDate} 
                      onChange={(e) => setFormData({...formData, visitDate: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Jam Berkunjung</label>
                    <input 
                      type="time" 
                      required 
                      value={formData.visitTime} 
                      onChange={(e) => setFormData({...formData, visitTime: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                    />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <label className="text-xs font-bold text-slate-500">Keperluan</label>
                    <input 
                      type="text" 
                      required 
                      value={formData.purpose} 
                      onChange={(e) => setFormData({...formData, purpose: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                      placeholder="Contoh: Silaturahmi, Mengantar Paket"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Mengunjungi Warga (Opsional)</label>
                    <input 
                      type="text" 
                      list="resident-list"
                      value={formData.hostName || ''} 
                      onChange={handleHostChange} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none"
                      placeholder="Ketik nama warga atau pilih dari list..."
                    />
                    <datalist id="resident-list">
                      {residents.map(r => (
                        <option key={r.id} value={`${r.kepalaKeluarga} - Blok ${r.blok}/${r.noRumah}`} />
                      ))}
                    </datalist>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Nomor Kendaraan (Opsional)</label>
                    <input 
                      type="text" 
                      value={formData.vehicleNumber} 
                      onChange={(e) => setFormData({...formData, vehicleNumber: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                      placeholder="B 1234 ABC"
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

      {/* View Modal */}
      {isViewModalOpen && viewingGuest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center shrink-0">
              <h2 className="text-xl font-bold text-slate-900">Detail Tamu</h2>
              <button 
                onClick={() => setIsViewModalOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-sm text-slate-500">Nama Tamu</p>
                  <p className="font-bold text-slate-900 text-lg">{viewingGuest.name}</p>
                </div>
                <div className="text-right">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    viewingGuest.status === 'Checkout' ? 'bg-slate-100 text-slate-600' :
                    viewingGuest.status === 'Menginap' ? 'bg-indigo-50 text-indigo-600' :
                    'bg-amber-50 text-amber-600'
                  }`}>
                    {viewingGuest.status || 'Sedang di dalam'}
                  </span>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500 font-bold">Tipe Tamu</p>
                  <p className="text-sm text-slate-900">{viewingGuest.type || 'Tamu'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-bold">Kendaraan</p>
                  <p className="text-sm text-slate-900 font-mono">{viewingGuest.vehicleNumber || '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-bold">Waktu Masuk</p>
                  <p className="text-sm text-slate-900">{viewingGuest.visitDate} {viewingGuest.visitTime}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-bold">Waktu Keluar</p>
                  <p className="text-sm text-slate-900">
                    {viewingGuest.checkoutDate ? `${viewingGuest.checkoutDate} ${viewingGuest.checkoutTime}` : '-'}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-slate-500 font-bold">Keperluan</p>
                  <p className="text-sm text-slate-900">{viewingGuest.purpose}</p>
                </div>
                <div className="col-span-2 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <p className="text-xs text-slate-500 font-bold mb-1">Mengunjungi</p>
                  <p className="text-sm font-medium text-slate-900">{getResidentName(viewingGuest.hostResidentId, viewingGuest.hostName)}</p>
                  <p className="text-xs text-slate-600">{getResidentBlok(viewingGuest.hostResidentId)}</p>
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-slate-100 bg-slate-50 rounded-b-2xl flex justify-end">
              <button 
                onClick={() => setIsViewModalOpen(false)}
                className="px-5 py-2.5 bg-white border border-slate-200 text-slate-700 font-medium rounded-xl hover:bg-slate-50 transition-colors"
              >
                Tutup
              </button>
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

export default GuestBookPage;
