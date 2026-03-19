import React, { useState, useEffect } from 'react';
import { sheetService } from '../services/sheetService';
import { SecurityGuard } from '../types';
import { useProfile } from '../context/ProfileContext';
import { ICONS } from '../constants';
import AdminPasswordModal from '../components/AdminPasswordModal';
import { useAdminConfirm } from '../hooks/useAdminConfirm';

const SecuritySchedulePage: React.FC = () => {
  const { profile } = useProfile();
  const [guards, setGuards] = useState<SecurityGuard[]>([]);
  const [mudikRecords, setMudikRecords] = useState<any[]>([]);
  const [residents, setResidents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  const {
    isAdminPasswordModalOpen,
    confirmAdmin,
    onConfirm,
    onClose
  } = useAdminConfirm();
  
  const [formData, setFormData] = useState<Partial<SecurityGuard>>({
    name: '',
    shift: 'Malam',
    date: new Date().toISOString().split('T')[0],
    location: 'Pos Utama',
    notes: '',
    photo: '',
    whatsapp: ''
  });

  const getGoogleDrivePreview = (url: string) => {
    if (!url) return null;
    // Extract file ID from various Google Drive link formats
    const regExp = /[-\w]{25,}/;
    const match = url.match(regExp);
    if (match) {
      // Using thumbnail API is more reliable for embedding images
      return `https://drive.google.com/thumbnail?id=${match[0]}&sz=w1000`;
    }
    return url;
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [data, mudikData, residentsData] = await Promise.all([
        sheetService.getSecurityGuards(),
        sheetService.getMudikRecords(),
        sheetService.getResidents()
      ]);
      setGuards(data);
      setMudikRecords(mudikData);
      setResidents(residentsData);
    } catch (error) {
      console.error('Failed to fetch data', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenModal = (guard?: SecurityGuard) => {
    if (guard) {
      setEditingId(guard.id);
      setFormData({ ...guard });
    } else {
      setEditingId(null);
      setFormData({
        name: '',
        shift: 'Malam',
        date: new Date().toISOString().split('T')[0],
        location: 'Pos Utama',
        notes: '',
        photo: '',
        whatsapp: ''
      });
    }
    setIsModalOpen(true);
  };

  const getResidentName = (id?: string, name?: string) => {
    if (name) return name;
    if (!id) return 'Unknown Resident';
    const resident = residents.find(r => r.id === id);
    return resident ? resident.kepalaKeluarga : 'Unknown Resident';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Check for duplicate name in Satpam Jaga
    const isDuplicateSatpam = guards.some(
      guard => guard.name?.toLowerCase() === formData.name?.toLowerCase() && guard.id !== editingId
    );
    
    if (isDuplicateSatpam) {
      alert('Nama satpam sudah ada di Jadwal Satpam Jaga!');
      return;
    }

    // Check for duplicate name in Mudik
    const isDuplicateMudik = mudikRecords.some(
      record => getResidentName(record.residentId, record.residentName).toLowerCase() === (formData.name || '').toLowerCase()
    );

    if (isDuplicateMudik) {
      alert('Nama satpam sudah terdaftar di Data Mudik! Tidak dapat ditambahkan ke Jadwal Satpam Jaga.');
      return;
    }

    try {
      if (editingId) {
        await sheetService.updateSecurityGuard({ ...formData, id: editingId } as SecurityGuard);
      } else {
        await sheetService.addSecurityGuard({ ...formData, id: Date.now().toString() } as SecurityGuard);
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
        await sheetService.deleteSecurityGuard(id);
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
        await Promise.all(selectedIds.map(id => sheetService.deleteSecurityGuard(id)));
        fetchData();
        setSelectedIds([]);
      } catch (error) {
        console.error('Error bulk deleting records', error);
      }
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === guards.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(guards.map(r => r.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const canEdit = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'satpam'].includes(profile.role);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Jadwal Satpam Jaga</h1>
          <p className="text-slate-500">Kelola jadwal piket keamanan lingkungan.</p>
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
              + Tambah Satpam
            </button>
          )}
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
                    checked={guards.length > 0 && selectedIds.length === guards.length}
                    onChange={toggleSelectAll}
                  />
                </th>
                <th className="px-6 py-4">Tanggal</th>
                <th className="px-6 py-4">Nama Satpam</th>
                <th className="px-6 py-4">WhatsApp</th>
                <th className="px-6 py-4">Photo</th>
                <th className="px-6 py-4">Shift</th>
                <th className="px-6 py-4">Lokasi Jaga</th>
                <th className="px-6 py-4">Catatan</th>
                <th className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">Memuat data...</td>
                </tr>
              ) : guards.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">Belum ada jadwal satpam.</td>
                </tr>
              ) : (
                guards.map((guard) => (
                  <tr key={guard.id} className={`hover:bg-slate-50/50 transition-colors ${selectedIds.includes(guard.id) ? 'bg-slate-50' : ''}`}>
                    <td className="px-6 py-4">
                      <input 
                        type="checkbox" 
                        className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                        checked={selectedIds.includes(guard.id)}
                        onChange={() => toggleSelectOne(guard.id)}
                      />
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-900">{guard.date}</td>
                    <td className="px-6 py-4 text-slate-700 font-bold">{guard.name}</td>
                    <td className="px-6 py-4">
                      {guard.whatsapp ? (
                        <a 
                          href={`https://wa.me/${guard.whatsapp.replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 text-emerald-600 hover:text-emerald-700 font-medium transition-colors"
                        >
                          <ICONS.WhatsApp />
                          <span className="text-xs">{guard.whatsapp}</span>
                        </a>
                      ) : (
                        <span className="text-slate-400 text-xs">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {guard.photo ? (
                        <button 
                          onClick={() => setSelectedPhoto(guard.photo || null)}
                          className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                          title="Lihat Photo"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        </button>
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-slate-50 border border-dashed border-slate-200 flex items-center justify-center text-[10px] text-slate-400">
                          No Photo
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
                        guard.shift === 'Malam' ? 'bg-indigo-100 text-indigo-600' : 
                        'bg-sky-100 text-sky-600'
                      }`}>
                        {guard.shift}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{guard.location}</td>
                    <td className="px-6 py-4 text-slate-500 text-xs max-w-xs truncate">{guard.notes || '-'}</td>
                    <td className="px-6 py-4 text-right">
                      {canEdit && (
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => handleOpenModal(guard)}
                            className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button 
                            onClick={() => handleDelete(guard.id)}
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
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center shrink-0">
              <h2 className="text-xl font-bold text-slate-900">{editingId ? 'Edit Jadwal' : 'Tambah Jadwal Jaga'}</h2>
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
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Nama Satpam</label>
                    <input 
                      type="text" 
                      required 
                      value={formData.name || ''} 
                      onChange={(e) => setFormData({...formData, name: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                      placeholder="Nama Lengkap"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">No. WhatsApp</label>
                    <input 
                      type="text" 
                      value={formData.whatsapp || ''} 
                      onChange={(e) => setFormData({...formData, whatsapp: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                      placeholder="Contoh: 08123456789"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Tanggal Jaga</label>
                    <input 
                      type="date" 
                      required 
                      value={formData.date} 
                      onChange={(e) => setFormData({...formData, date: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Shift</label>
                    <select 
                      value={formData.shift} 
                      onChange={(e) => setFormData({...formData, shift: e.target.value as any})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none"
                    >
                      <option value="Pagi">Pagi (08:00 ~ 20:00)</option>
                      <option value="Malam">Malam (20:00 ~ 08:00)</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Lokasi Pos</label>
                    <input 
                      type="text" 
                      required 
                      value={formData.location} 
                      onChange={(e) => setFormData({...formData, location: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                      placeholder="Pos Utama / Pos Belakang"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Link Photo (Google Drive)</label>
                    <input 
                      type="text" 
                      value={formData.photo || ''} 
                      onChange={(e) => setFormData({...formData, photo: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                      placeholder="https://drive.google.com/file/d/..."
                    />
                    {formData.photo && (
                      <div className="mt-2 w-20 h-20 rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
                        <img 
                          src={getGoogleDrivePreview(formData.photo) || ''} 
                          alt="Preview" 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Catatan</label>
                    <textarea 
                      value={formData.notes} 
                      onChange={(e) => setFormData({...formData, notes: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                      placeholder="Catatan khusus..."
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
      {/* Photo Preview Modal */}
      {selectedPhoto && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" onClick={() => setSelectedPhoto(null)}>
          <div className="relative bg-white p-2 rounded-2xl shadow-2xl max-w-sm w-full" onClick={e => e.stopPropagation()}>
            <button 
              onClick={() => setSelectedPhoto(null)}
              className="absolute -top-12 right-0 p-2 text-white hover:text-slate-300 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <div className="aspect-[4/6] w-full bg-slate-100 rounded-xl overflow-hidden border border-slate-200">
              <img 
                src={getGoogleDrivePreview(selectedPhoto) || ''} 
                alt="Photo Satpam" 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x600?text=Photo+Tidak+Tersedia';
                }}
              />
            </div>
            <div className="mt-4 text-center pb-2">
              <p className="text-slate-500 text-sm font-medium">Ukuran Photo 4x6</p>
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

export default SecuritySchedulePage;
