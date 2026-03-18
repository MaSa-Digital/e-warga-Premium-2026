import React, { useState, useEffect } from 'react';
import { sheetService } from '../services/sheetService';
import { Package, Resident } from '../types';
import { useProfile } from '../context/ProfileContext';
import AdminPasswordModal from '../components/AdminPasswordModal';
import { useAdminConfirm } from '../hooks/useAdminConfirm';

const PackagePage: React.FC = () => {
  const { profile } = useProfile();
  const [packages, setPackages] = useState<Package[]>([]);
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
  
  const [formData, setFormData] = useState<Partial<Package>>({
    recipientResidentId: '',
    courier: '',
    arrivalDate: new Date().toISOString().split('T')[0],
    arrivalTime: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    status: 'Diterima Satpam',
    pickupDate: '',
    photo: '',
    receivedBy: profile.name
  });

  const [residentSearch, setResidentSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (formData.status === 'Diterima Satpam' && !formData.receivedBy) {
      setFormData(prev => ({ ...prev, receivedBy: profile.name }));
    }
  }, [formData.status, profile.name]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [packageData, residentData] = await Promise.all([
        sheetService.getPackages(),
        sheetService.getResidents()
      ]);
      setPackages(packageData);
      setResidents(residentData);
    } catch (error) {
      console.error('Failed to fetch data', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenModal = (pkg?: Package) => {
    if (pkg) {
      setEditingId(pkg.id);
      setFormData({ ...pkg });
      const resident = residents.find(r => r.id === pkg.recipientResidentId);
      setResidentSearch(resident ? resident.kepalaKeluarga : '');
    } else {
      setEditingId(null);
      setResidentSearch('');
      setFormData({
        recipientResidentId: '',
        courier: '',
        arrivalDate: new Date().toISOString().split('T')[0],
        arrivalTime: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        status: 'Diterima Satpam',
        pickupDate: '',
        photo: '',
        receivedBy: profile.name
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await sheetService.updatePackage({ ...formData, id: editingId } as Package);
      } else {
        await sheetService.addPackage({ ...formData, id: Date.now().toString() } as Package);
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
        await sheetService.deletePackage(id);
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
        await Promise.all(selectedIds.map(id => sheetService.deletePackage(id)));
        fetchData();
        setSelectedIds([]);
      } catch (error) {
        console.error('Error bulk deleting records', error);
      }
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === packages.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(packages.map(r => r.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handlePickup = async (pkg: Package) => {
    if (window.confirm('Tandai paket sudah diambil warga?')) {
      try {
        await sheetService.updatePackage({ 
          ...pkg, 
          status: 'Diambil Warga', 
          pickupDate: new Date().toISOString().split('T')[0] 
        });
        fetchData();
      } catch (error) {
        console.error('Error updating status', error);
      }
    }
  };

  const getResidentName = (id: string) => {
    const resident = residents.find(r => r.id === id);
    return resident ? resident.kepalaKeluarga : 'Unknown Resident';
  };

  const canEdit = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'satpam'].includes(profile.role);
  const canDelete = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'satpam'].includes(profile.role);

  const filteredPackages = packages.filter(pkg => {
    if (['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'satpam'].includes(profile.role)) return true;
    if (profile.role === 'warga') {
      const resident = residents.find(r => r.id === pkg.recipientResidentId);
      return resident?.noKK === profile.appUser?.noKK;
    }
    return false;
  });

  const stats = {
    total: filteredPackages.length,
    waiting: filteredPackages.filter(p => p.status === 'Diterima Satpam').length,
    pickedUp: filteredPackages.filter(p => p.status === 'Diambil Warga').length,
    today: filteredPackages.filter(p => p.arrivalDate === new Date().toISOString().split('T')[0]).length
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Paket & Kiriman</h1>
          <p className="text-slate-500">Kelola paket yang dititipkan di pos satpam.</p>
        </div>
        <div className="flex items-center gap-3">
          {selectedIds.length > 0 && canEdit && (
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
          {canEdit && (
            <button 
              onClick={() => handleOpenModal()}
              className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20"
            >
              + Catat Paket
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
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Total Paket</p>
              <h3 className="text-2xl font-bold text-slate-900">{stats.total}</h3>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Belum Diambil</p>
              <h3 className="text-2xl font-bold text-amber-600">{stats.waiting}</h3>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Sudah Diambil</p>
              <h3 className="text-2xl font-bold text-emerald-600">{stats.pickedUp}</h3>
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
              <p className="text-sm font-medium text-slate-500">Masuk Hari Ini</p>
              <h3 className="text-2xl font-bold text-blue-600">{stats.today}</h3>
            </div>
          </div>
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
                      checked={filteredPackages.length > 0 && selectedIds.length === filteredPackages.length}
                      onChange={toggleSelectAll}
                    />
                  </th>
                )}
                <th className="px-6 py-4">Waktu Terima</th>
                <th className="px-6 py-4">Penerima</th>
                <th className="px-6 py-4">Kurir</th>
                <th className="px-6 py-4">Diterima Oleh</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Diambil Pada</th>
                {canEdit && <th className="px-6 py-4 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={canEdit ? 8 : 7} className="px-6 py-8 text-center text-slate-500">Memuat data...</td>
                </tr>
              ) : filteredPackages.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 8 : 7} className="px-6 py-8 text-center text-slate-500">Belum ada data paket.</td>
                </tr>
              ) : (
                filteredPackages.map((pkg) => (
                  <tr key={pkg.id} className={`hover:bg-slate-50/50 transition-colors ${selectedIds.includes(pkg.id) ? 'bg-slate-50' : ''}`}>
                    {canEdit && (
                      <td className="px-6 py-4">
                        <input 
                          type="checkbox" 
                          className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                          checked={selectedIds.includes(pkg.id)}
                          onChange={() => toggleSelectOne(pkg.id)}
                        />
                      </td>
                    )}
                    <td className="px-6 py-4 text-slate-600 text-xs">
                      <div className="font-bold text-slate-900">{pkg.arrivalDate}</div>
                      <div>{pkg.arrivalTime}</div>
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-900">{getResidentName(pkg.recipientResidentId)}</td>
                    <td className="px-6 py-4 text-slate-600">{pkg.courier}</td>
                    <td className="px-6 py-4 text-slate-600 text-xs font-medium">{pkg.receivedBy || '-'}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
                        pkg.status === 'Diterima Satpam' ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'
                      }`}>
                        {pkg.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600 text-xs">
                      {pkg.pickupDate || '-'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {canEdit && (
                        <div className="flex justify-end gap-2">
                          {pkg.status === 'Diterima Satpam' && (
                            <button 
                              onClick={() => handlePickup(pkg)}
                              className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                              title="Tandai Diambil"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            </button>
                          )}
                          <button 
                            onClick={() => handleOpenModal(pkg)}
                            className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button 
                            onClick={() => handleDelete(pkg.id)}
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
              <h2 className="text-xl font-bold text-slate-900">{editingId ? 'Edit Paket' : 'Catat Paket Masuk'}</h2>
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
                  <div className="space-y-2 col-span-2 relative">
                    <label className="text-xs font-bold text-slate-500">Penerima (Warga)</label>
                    <input 
                      type="text"
                      required
                      placeholder="Ketik nama warga..."
                      value={residentSearch}
                      onChange={(e) => {
                        const val = e.target.value;
                        setResidentSearch(val);
                        setShowSuggestions(true);
                        const match = residents.find(r => r.kepalaKeluarga.toLowerCase() === val.toLowerCase());
                        if (match) {
                          setFormData({...formData, recipientResidentId: match.id});
                        } else {
                          setFormData({...formData, recipientResidentId: ''});
                        }
                      }}
                      onFocus={() => setShowSuggestions(true)}
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none"
                    />
                    {showSuggestions && residentSearch && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                        {residents
                          .filter(r => r.kepalaKeluarga.toLowerCase().includes(residentSearch.toLowerCase()))
                          .map(r => (
                            <button
                              key={r.id}
                              type="button"
                              onClick={() => {
                                setResidentSearch(r.kepalaKeluarga);
                                setFormData({...formData, recipientResidentId: r.id});
                                setShowSuggestions(false);
                              }}
                              className="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
                            >
                              <div className="font-bold text-slate-900">{r.kepalaKeluarga}</div>
                              <div className="text-xs text-slate-500">Blok {r.blok}/{r.noRumah}</div>
                            </button>
                          ))
                        }
                        {residents.filter(r => r.kepalaKeluarga.toLowerCase().includes(residentSearch.toLowerCase())).length === 0 && (
                          <div className="px-4 py-2 text-sm text-slate-500">Warga tidak ditemukan</div>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Tanggal Terima</label>
                    <input 
                      type="date" 
                      required 
                      value={formData.arrivalDate} 
                      onChange={(e) => setFormData({...formData, arrivalDate: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Jam Terima</label>
                    <input 
                      type="time" 
                      required 
                      value={formData.arrivalTime} 
                      onChange={(e) => setFormData({...formData, arrivalTime: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Kurir / Ekspedisi</label>
                    <input 
                      type="text" 
                      required 
                      value={formData.courier} 
                      onChange={(e) => setFormData({...formData, courier: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                      placeholder="JNE / J&T / Shopee / Gojek"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Status</label>
                    <select 
                      value={formData.status} 
                      onChange={(e) => {
                        const newStatus = e.target.value as any;
                        setFormData({
                          ...formData, 
                          status: newStatus,
                          receivedBy: newStatus === 'Diterima Satpam' ? (formData.receivedBy || profile.name) : formData.receivedBy
                        });
                      }} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none"
                    >
                      <option value="Diterima Satpam">Diterima Satpam</option>
                      <option value="Diambil Warga">Diambil Warga</option>
                    </select>
                  </div>
                  {formData.status === 'Diterima Satpam' && (
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500">Diterima Oleh (Satpam)</label>
                      <input 
                        type="text" 
                        value={formData.receivedBy || ''} 
                        onChange={(e) => setFormData({...formData, receivedBy: e.target.value})} 
                        className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                        placeholder="Nama Satpam"
                      />
                    </div>
                  )}
                  {formData.status === 'Diambil Warga' && (
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500">Tanggal Diambil</label>
                      <input 
                        type="date" 
                        value={formData.pickupDate} 
                        onChange={(e) => setFormData({...formData, pickupDate: e.target.value})} 
                        className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                      />
                    </div>
                  )}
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

export default PackagePage;
