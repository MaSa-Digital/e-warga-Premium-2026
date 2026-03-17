
import React, { useState, useEffect } from 'react';
import { sheetService } from '../services/sheetService';
import { Activity } from '../types';
import AdminPasswordModal from '../components/AdminPasswordModal';
import { useAdminConfirm } from '../hooks/useAdminConfirm';
import { useProfile } from '../context/ProfileContext';

const ActivitiesPage: React.FC = () => {
  const { profile } = useProfile();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);

  const {
    isAdminPasswordModalOpen,
    confirmAdmin,
    onConfirm,
    onClose
  } = useAdminConfirm();

  const [newActivity, setNewActivity] = useState<Partial<Activity>>({
    name: '',
    date: '',
    time: '',
    location: '',
    description: ''
  });

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        const data = await sheetService.getActivities();
        setActivities(data);
      } catch (error) {
        console.error('Error fetching activities:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchActivities();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setNewActivity(prev => ({ ...prev, [name]: value }));
  };

  const handleEdit = (activity: Activity) => {
    setEditingId(activity.id);
    setNewActivity({
      name: activity.name,
      date: activity.date,
      time: activity.time,
      location: activity.location,
      description: activity.description
    });
  };

  const handleDelete = async (id: string) => {
    confirmAdmin(async () => {
      try {
        await sheetService.deleteActivity(id);
        const data = await sheetService.getActivities();
        setActivities(data);
        if (editingId === id) {
          handleCancelEdit();
        }
      } catch (error) {
        console.error('Error deleting activity:', error);
      }
    });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setNewActivity({
      name: '',
      date: '',
      time: '',
      location: '',
      description: ''
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newActivity.name || !newActivity.date || !newActivity.time || !newActivity.location) {
      alert('Mohon lengkapi semua data wajib!');
      return;
    }

    const activityData: Activity = {
      id: editingId || Date.now().toString(),
      name: newActivity.name || '',
      date: newActivity.date || '',
      time: newActivity.time || '',
      location: newActivity.location || '',
      description: newActivity.description || ''
    };

    try {
      if (editingId) {
        await sheetService.updateActivity(activityData);
      } else {
        await sheetService.addActivity(activityData);
      }

      const data = await sheetService.getActivities();
      setActivities(data);
      handleCancelEdit();
    } catch (error) {
      console.error('Error saving activity:', error);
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
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Kegiatan Warga</h1>
        <p className="text-slate-500 text-sm">Jadwal acara, arisan, dan pertemuan rutin lingkungan.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
         <div className="space-y-6">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest px-2">Mendatang</h3>
            {activities.length > 0 ? (
              activities.map((act) => {
                const dateObj = new Date(act.date);
                const month = dateObj.toLocaleString('id-ID', { month: 'short' }).toUpperCase();
                const day = dateObj.getDate().toString().padStart(2, '0');

                return (
                  <div key={act.id} className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 overflow-hidden relative group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 -mr-16 -mt-16 rounded-full group-hover:scale-110 transition-transform" />
                    <div className="flex gap-6 items-start relative">
                      <div className="w-14 h-14 bg-slate-900 rounded-2xl flex flex-col items-center justify-center text-white flex-shrink-0">
                        <span className="text-[10px] font-bold opacity-60">{month}</span>
                        <span className="text-lg font-bold">{day}</span>
                      </div>
                      <div className="flex-1">
                         <div className="flex justify-between items-start">
                           <h4 className="text-lg font-bold text-slate-900">{act.name}</h4>
                           <div className="flex gap-2">
                             <button 
                               onClick={() => handleEdit(act)}
                               className="p-1.5 text-slate-400 hover:text-amber-500 hover:bg-amber-50 rounded-lg transition-colors"
                             >
                               <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                               </svg>
                             </button>
                             {profile.role === 'admin' && (
                               <button 
                                 onClick={() => handleDelete(act.id)}
                                 className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                               >
                                 <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                 </svg>
                               </button>
                             )}
                           </div>
                         </div>
                         <div className="flex flex-wrap gap-4 mt-2">
                            <div className="flex items-center text-xs text-slate-500 gap-1.5">
                               <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                               </svg>
                               {act.time} WIB
                            </div>
                            <div className="flex items-center text-xs text-slate-500 gap-1.5">
                               <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                               </svg>
                               {act.location}
                            </div>
                         </div>
                         <p className="text-sm text-slate-500 mt-4 border-t border-slate-50 pt-4 leading-relaxed">
                           {act.description}
                         </p>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-10 text-slate-400 text-sm bg-white rounded-3xl border border-slate-100 border-dashed">
                Belum ada kegiatan mendatang.
              </div>
            )}
         </div>

         <div className="bg-slate-900 rounded-3xl p-8 text-white relative overflow-hidden h-fit sticky top-24">
            <div className="relative z-10">
              <h3 className="text-xl font-bold mb-2">
                {editingId ? 'Edit Agenda' : 'Punya Agenda Baru?'}
              </h3>
              <p className="text-slate-400 text-sm mb-6">
                {editingId ? 'Perbarui detail agenda kegiatan warga.' : 'Tambahkan agenda warga baru dan beritahukan otomatis lewat WhatsApp blast.'}
              </p>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                 <div>
                   <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Nama Acara</label>
                   <input 
                      type="text" 
                      name="name"
                      value={newActivity.name}
                      onChange={handleInputChange}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-amber-500/50 outline-none transition-all" 
                      placeholder="Misal: Perayaan HUT RI" 
                      required
                   />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                   <div>
                     <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Tanggal</label>
                     <input 
                        type="date" 
                        name="date"
                        value={newActivity.date}
                        onChange={handleInputChange}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm outline-none transition-all" 
                        required
                     />
                   </div>
                   <div>
                     <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Waktu</label>
                     <input 
                        type="time" 
                        name="time"
                        value={newActivity.time}
                        onChange={handleInputChange}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm outline-none transition-all" 
                        required
                     />
                   </div>
                 </div>
                 <div>
                   <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Tempat</label>
                   <input 
                      type="text" 
                      name="location"
                      value={newActivity.location}
                      onChange={handleInputChange}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-amber-500/50 outline-none transition-all" 
                      placeholder="Misal: Balai Warga" 
                      required
                   />
                 </div>
                 <div>
                   <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Keterangan</label>
                   <textarea 
                      name="description"
                      value={newActivity.description}
                      onChange={handleInputChange}
                      rows={3}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-amber-500/50 outline-none transition-all" 
                      placeholder="Tambahkan detail acara..." 
                   />
                 </div>
                 <div className="flex gap-3 mt-4">
                   {editingId && (
                     <button 
                       type="button"
                       onClick={handleCancelEdit}
                       className="flex-1 bg-slate-800 text-slate-300 py-4 rounded-2xl font-bold hover:bg-slate-700 transition-all"
                     >
                       Batal
                     </button>
                   )}
                   <button 
                     type="submit" 
                     className="flex-1 bg-amber-500 text-slate-900 py-4 rounded-2xl font-bold hover:bg-amber-400 transition-all shadow-xl shadow-amber-500/10"
                   >
                     {editingId ? 'Simpan Perubahan' : 'Publikasikan Agenda'}
                   </button>
                 </div>
              </form>
            </div>
            
            {/* Decoration */}
            <div className="absolute bottom-0 right-0 opacity-10 pointer-events-none">
              <svg width="200" height="200" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="100" cy="100" r="100" fill="white" />
              </svg>
            </div>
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

export default ActivitiesPage;
