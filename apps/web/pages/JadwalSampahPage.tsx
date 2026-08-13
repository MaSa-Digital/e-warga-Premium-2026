import React, { useState, useEffect } from 'react';
import { sheetService } from '../services/sheetService';
import { GarbageSchedule } from '../types';
import { useProfile } from '../context/ProfileContext';
import AdminPasswordModal from '../components/AdminPasswordModal';
import { useAdminConfirm } from '../hooks/useAdminConfirm';

const JadwalSampahPage: React.FC = () => {
  const { profile } = useProfile();
  const [schedules, setSchedules] = useState<GarbageSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const {
    isAdminPasswordModalOpen,
    confirmAdmin,
    onConfirm,
    onClose
  } = useAdminConfirm();
  
  // Filter & Pagination State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterGang, setFilterGang] = useState('Semua');
  const [itemsPerPage, setItemsPerPage] = useState<number | 'all'>(10);

  const [newSchedule, setNewSchedule] = useState<Partial<GarbageSchedule>>({
    date: new Date().toISOString().split('T')[0],
    time: '',
    gang: [],
    notes: ''
  });

  useEffect(() => {
    const fetchSchedules = async () => {
      try {
        const data = await sheetService.getGarbageSchedules();
        setSchedules(data);
      } catch (error) {
        console.error('Error fetching schedules:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchSchedules();
  }, []);

  const gangOptions = profile.gangs;

  // Apply Filters
  const filteredSchedules = schedules.filter(s => {
    const matchesSearch = (s.notes || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDate = filterDate ? s.date === filterDate : true;
    const matchesGang = filterGang !== 'Semua' ? (s.gang || []).includes(filterGang) : true;
    
    const sDate = new Date(s.date);
    const matchesMonth = filterMonth ? (sDate.getMonth() + 1).toString() === filterMonth : true;

    return matchesSearch && matchesDate && matchesGang && matchesMonth;
  });

  // Sort by date descending (newest first)
  const sortedSchedules = [...filteredSchedules].sort((a, b) => {
    const dateA = new Date(`${a.date}T${a.time}`);
    const dateB = new Date(`${b.date}T${b.time}`);
    return dateB.getTime() - dateA.getTime();
  });

  // Pagination
  const displaySchedules = itemsPerPage === 'all' ? sortedSchedules : sortedSchedules.slice(0, itemsPerPage);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setNewSchedule(prev => ({ ...prev, [name]: value }));
  };

  const handleGangChange = (gang: string) => {
    setNewSchedule(prev => {
      const currentGangs = prev.gang || [];
      if (currentGangs.includes(gang)) {
        return { ...prev, gang: currentGangs.filter(g => g !== gang) };
      } else {
        return { ...prev, gang: [...currentGangs, gang] };
      }
    });
  };

  const handleToggleAllGangs = () => {
    setNewSchedule(prev => {
      const currentGangs = prev.gang || [];
      if (currentGangs.length === gangOptions.length) {
        return { ...prev, gang: [] };
      } else {
        return { ...prev, gang: [...gangOptions] };
      }
    });
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(schedules.map(s => s.id));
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
    confirmAdmin(async () => {
      try {
        await sheetService.deleteGarbageSchedule(id);
        const data = await sheetService.getGarbageSchedules();
        setSchedules(data);
      } catch (error) {
        console.error('Error deleting schedule:', error);
      }
    });
  };

  const handleEdit = (schedule: GarbageSchedule) => {
    setNewSchedule(schedule);
    setEditingId(schedule.id);
    setIsModalOpen(true);
  };

  const handleBulkDelete = async () => {
    confirmAdmin(async () => {
      try {
        await Promise.all(selectedIds.map(id => sheetService.deleteGarbageSchedule(id)));
        const data = await sheetService.getGarbageSchedules();
        setSchedules(data);
        setSelectedIds([]);
      } catch (error) {
        console.error('Error deleting multiple schedules:', error);
      }
    });
  };

  const openAddModal = () => {
    setEditingId(null);
    setNewSchedule({
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      gang: [],
      notes: ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const scheduleData: GarbageSchedule = {
      id: editingId || Date.now().toString(),
      date: newSchedule.date || new Date().toISOString().split('T')[0],
      time: newSchedule.time || '',
      gang: newSchedule.gang || [],
      notes: newSchedule.notes || ''
    };

    try {
      if (editingId) {
        await sheetService.updateGarbageSchedule(scheduleData);
      } else {
        await sheetService.addGarbageSchedule(scheduleData);
      }

      const data = await sheetService.getGarbageSchedules();
      setSchedules(data);
      setIsModalOpen(false);
      setEditingId(null);
      
      // Reset Form
      setNewSchedule({
        date: new Date().toISOString().split('T')[0],
        time: '',
        gang: [],
        notes: ''
      });
    } catch (error) {
      console.error('Error saving schedule:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Jadwal Sampah</h1>
          <p className="text-slate-500 text-sm">Monitor jadwal pengangkutan sampah di lingkungan warga.</p>
        </div>
        <div className="flex gap-2">
          {selectedIds.length > 0 && (
            <button 
              onClick={handleBulkDelete}
              className="inline-flex items-center justify-center px-4 py-2.5 bg-rose-50 text-rose-600 rounded-xl text-sm font-semibold hover:bg-rose-100 transition-all border border-rose-200"
            >
              Hapus ({selectedIds.length})
            </button>
          )}
          <button 
            onClick={openAddModal}
            className="inline-flex items-center justify-center px-4 py-2.5 bg-amber-500 text-slate-900 rounded-xl text-sm font-bold hover:bg-amber-400 transition-all shadow-md"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Catat Jadwal
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900">Riwayat Pengangkutan</h3>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Tampilkan</span>
              <select 
                value={itemsPerPage} 
                onChange={(e) => setItemsPerPage(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                className="px-2 py-1 border border-slate-200 rounded-lg text-xs outline-none focus:border-amber-500"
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
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input 
              type="text" 
              placeholder="Cari catatan..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-amber-500"
            />
            <input 
              type="date" 
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-amber-500"
            />
            <select 
              value={filterMonth} 
              onChange={(e) => setFilterMonth(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-amber-500"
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
              value={filterGang} 
              onChange={(e) => setFilterGang(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-amber-500"
            >
              <option value="Semua">Semua Gang</option>
              {gangOptions.map(gang => (
                <option key={gang} value={gang}>{gang}</option>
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
                     checked={selectedIds.length === schedules.length && schedules.length > 0}
                     className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                   />
                </th>
                <th className="px-6 py-3">Tanggal</th>
                <th className="px-6 py-3">Waktu</th>
                <th className="px-6 py-3">Gang</th>
                <th className="px-6 py-3">Catatan</th>
                <th className="px-6 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displaySchedules.length > 0 ? (
                displaySchedules.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4">
                       <input 
                         type="checkbox" 
                         checked={selectedIds.includes(s.id)}
                         onChange={() => handleSelectRow(s.id)}
                         className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                       />
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-900 font-medium">{s.date}</td>
                    <td className="px-6 py-4 text-sm text-slate-500">{s.time}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {(s.gang || []).map((g, idx) => (
                          <span key={idx} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800">
                            {g}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500 italic">{s.notes || '-'}</td>
                    <td className="px-6 py-4 text-right">
                       <div className="flex justify-end gap-2">
                         <button 
                           onClick={() => handleEdit(s)}
                           className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                         >
                           <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                           </svg>
                         </button>
                         <button 
                           onClick={() => handleDelete(s.id)}
                           className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                         >
                           <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                           </svg>
                         </button>
                       </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500 text-sm">
                    Belum ada data jadwal sampah.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white">
              <h2 className="text-xl font-bold text-slate-900">{editingId ? 'Edit Jadwal' : 'Catat Jadwal Baru'}</h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="flex flex-col max-h-[85vh]">
              <div className="p-6 space-y-6 overflow-y-auto">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Tanggal</label>
                  <input 
                    type="date" 
                    name="date"
                    required
                    value={newSchedule.date}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Waktu</label>
                  <input 
                    type="time" 
                    name="time"
                    required
                    value={newSchedule.time}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-500 uppercase">Lokasi Gang</label>
                    <button 
                      type="button"
                      onClick={handleToggleAllGangs}
                      className="text-[10px] font-bold text-amber-600 hover:text-amber-700 uppercase tracking-wider"
                    >
                      {(newSchedule.gang || []).length === gangOptions.length ? 'Hapus Semua' : 'Pilih Semua'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {gangOptions.map(gang => (
                      <label key={gang} className="flex items-center space-x-2 p-2 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                        <input 
                          type="checkbox" 
                          checked={(newSchedule.gang || []).includes(gang)}
                          onChange={() => handleGangChange(gang)}
                          className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                        />
                        <span className="text-sm text-slate-700">{gang}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Catatan (Opsional)</label>
                  <textarea 
                    name="notes" 
                    rows={3}
                    value={newSchedule.notes} 
                    onChange={handleInputChange} 
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                    placeholder="Contoh: Mobil datang terlambat karena hujan..."
                  />
                </div>
              </div>

              <div className="p-6 border-t border-slate-100 flex justify-end gap-3 bg-white">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2.5 bg-amber-500 text-slate-900 font-bold rounded-xl hover:bg-amber-400 transition-all shadow-lg shadow-amber-500/20"
                >
                  Simpan Jadwal
                </button>
              </div>
            </form>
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

export default JadwalSampahPage;
