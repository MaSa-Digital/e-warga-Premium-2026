
import React, { useState } from 'react';
import { sheetService } from '../services/sheetService';
import { Activity } from '../types';

const ActivitiesPage: React.FC = () => {
  const [activities, setActivities] = useState<Activity[]>(sheetService.getActivities());
  const [newActivity, setNewActivity] = useState<Partial<Activity>>({
    name: '',
    date: '',
    time: '',
    location: '',
    description: ''
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setNewActivity(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newActivity.name || !newActivity.date || !newActivity.time || !newActivity.location) {
      alert('Mohon lengkapi semua data wajib!');
      return;
    }

    const activityData: Activity = {
      id: Date.now().toString(),
      name: newActivity.name || '',
      date: newActivity.date || '',
      time: newActivity.time || '',
      location: newActivity.location || '',
      description: newActivity.description || ''
    };

    sheetService.addActivity(activityData);
    setActivities(sheetService.getActivities());
    setNewActivity({
      name: '',
      date: '',
      time: '',
      location: '',
      description: ''
    });
  };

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
                         <h4 className="text-lg font-bold text-slate-900">{act.name}</h4>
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
              <h3 className="text-xl font-bold mb-2">Punya Agenda Baru?</h3>
              <p className="text-slate-400 text-sm mb-6">Tambahkan agenda warga baru dan beritahukan otomatis lewat WhatsApp blast.</p>
              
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
                 <button type="submit" className="w-full bg-amber-500 text-slate-900 py-4 rounded-2xl font-bold hover:bg-amber-400 transition-all shadow-xl shadow-amber-500/10 mt-4">
                   Publikasikan Agenda
                 </button>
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
    </div>
  );
};

export default ActivitiesPage;
