
import React, { useState, useEffect } from 'react';
import { sheetService } from '../services/sheetService';
import { generateAnnouncement } from '../services/geminiService';
import { Announcement } from '../types';
import AdminPasswordModal from '../components/AdminPasswordModal';
import { useAdminConfirm } from '../hooks/useAdminConfirm';
import { useProfile } from '../context/ProfileContext';

const AnnouncementsPage: React.FC = () => {
  const { profile } = useProfile();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [topic, setTopic] = useState('');
  const [showOnDashboard, setShowOnDashboard] = useState(true);

  const {
    isAdminPasswordModalOpen,
    confirmAdmin,
    onConfirm,
    onClose
  } = useAdminConfirm();

  // Manual Add State
  const [isManualMode, setIsManualMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newAnnouncement, setNewAnnouncement] = useState<Partial<Announcement>>({
    title: '',
    content: '',
    category: 'Info',
    showOnDashboard: true
  });

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        const data = await sheetService.getAnnouncements();
        setAnnouncements(data);
      } catch (error) {
        console.error('Error fetching announcements:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchAnnouncements();
  }, []);

  const handleSmartGenerate = async () => {
    if (!topic) return;
    setIsGenerating(true);
    try {
      const content = await generateAnnouncement(topic);
      const newAnn: Announcement = {
        id: Date.now().toString(),
        title: topic,
        content: content,
        date: new Date().toISOString().split('T')[0],
        category: 'Info',
        showOnDashboard: showOnDashboard
      };
      await sheetService.addAnnouncement(newAnn);
      const data = await sheetService.getAnnouncements();
      setAnnouncements(data);
      setTopic('');
    } catch (error) {
      console.error('Error generating announcement:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ann: Announcement = {
      id: editingId || Date.now().toString(),
      title: newAnnouncement.title || '',
      content: newAnnouncement.content || '',
      date: newAnnouncement.date || new Date().toISOString().split('T')[0],
      category: (newAnnouncement.category as 'Urgent' | 'Info' | 'Kegiatan') || 'Info',
      showOnDashboard: newAnnouncement.showOnDashboard || false
    };
    
    if (editingId) {
      await sheetService.updateAnnouncement(ann);
    } else {
      await sheetService.addAnnouncement(ann);
    }
    
    const data = await sheetService.getAnnouncements();
    setAnnouncements(data);
    setIsManualMode(false);
    setEditingId(null);
    setNewAnnouncement({ title: '', content: '', category: 'Info', showOnDashboard: true });
  };

  const handleEdit = (ann: Announcement) => {
    setEditingId(ann.id);
    setNewAnnouncement(ann);
    setIsManualMode(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    confirmAdmin(async () => {
      await sheetService.deleteAnnouncement(id);
      const data = await sheetService.getAnnouncements();
      setAnnouncements(data);
    });
  };

  const toggleDashboardVisibility = async (ann: Announcement) => {
    const updatedAnn = { ...ann, showOnDashboard: !ann.showOnDashboard };
    await sheetService.updateAnnouncement(updatedAnn);
    const data = await sheetService.getAnnouncements();
    setAnnouncements(data);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pengumuman & Berita</h1>
          <p className="text-slate-500 text-sm">Sampaikan informasi penting kepada seluruh warga.</p>
        </div>
        
        <div className="flex gap-4">
          <button 
            onClick={() => {
              if (isManualMode) {
                setIsManualMode(false);
                setEditingId(null);
                setNewAnnouncement({ title: '', content: '', category: 'Info', showOnDashboard: true });
              } else {
                setIsManualMode(true);
              }
            }}
            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-50 transition-all shadow-sm"
          >
            {isManualMode ? 'Batal' : 'Tulis Manual'}
          </button>
        </div>
      </div>

      {/* Manual Form */}
      {isManualMode && (
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm animate-fadeIn">
          <h3 className="font-bold text-slate-900 mb-4">{editingId ? 'Edit Pengumuman' : 'Buat Pengumuman Baru'}</h3>
          <form onSubmit={handleManualSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Judul</label>
              <input 
                type="text" 
                required
                className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none"
                value={newAnnouncement.title}
                onChange={e => setNewAnnouncement({...newAnnouncement, title: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Isi Pengumuman</label>
              <textarea 
                required
                rows={4}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none"
                value={newAnnouncement.content}
                onChange={e => setNewAnnouncement({...newAnnouncement, content: e.target.value})}
              />
            </div>
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Kategori</label>
                <select 
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none"
                  value={newAnnouncement.category}
                  onChange={e => setNewAnnouncement({...newAnnouncement, category: e.target.value as any})}
                >
                  <option value="Info">Info</option>
                  <option value="Kegiatan">Kegiatan</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 text-amber-500 rounded focus:ring-amber-500"
                    checked={newAnnouncement.showOnDashboard}
                    onChange={e => setNewAnnouncement({...newAnnouncement, showOnDashboard: e.target.checked})}
                  />
                  <span className="text-sm text-slate-700 font-medium">Tampilkan di Dashboard</span>
                </label>
              </div>
            </div>
            <div className="flex justify-end pt-2 gap-3">
              {editingId && (
                <button 
                  type="button" 
                  onClick={() => {
                    setIsManualMode(false);
                    setEditingId(null);
                    setNewAnnouncement({ title: '', content: '', category: 'Info', showOnDashboard: true });
                  }}
                  className="px-6 py-2 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200"
                >
                  Batal
                </button>
              )}
              <button type="submit" className="px-6 py-2 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 shadow-lg">
                {editingId ? 'Simpan Perubahan' : 'Publikasikan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* AI Generator */}
      {!isManualMode && (
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
           <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2 flex items-center gap-1">
             <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 text-amber-500" viewBox="0 0 20 20" fill="currentColor">
               <path fillRule="evenodd" d="M11.3 1.047a1 1 0 00-1.6 0l-8.6 11.4a1 1 0 00.8 1.6h16a1 1 0 00.8-1.6l-8.6-11.4zM10 5a1 1 0 100 2 1 1 0 000-2z" clipRule="evenodd" />
             </svg>
             Buat Pengumuman Cerdas (AI)
           </label>
           <div className="flex flex-col md:flex-row gap-4">
             <div className="flex-1 flex gap-2">
               <input 
                type="text" 
                placeholder="Contoh: Kerja bakti hari minggu..." 
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                disabled={isGenerating}
               />
               <button 
                onClick={handleSmartGenerate}
                disabled={isGenerating || !topic}
                className={`px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl transition-all ${isGenerating ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800 shadow-lg'}`}
               >
                 {isGenerating ? 'Menyusun...' : 'Generate'}
               </button>
             </div>
             <div className="flex items-center">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 text-amber-500 rounded focus:ring-amber-500"
                    checked={showOnDashboard}
                    onChange={(e) => setShowOnDashboard(e.target.checked)}
                  />
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">Tampilkan di Dashboard</span>
                </label>
             </div>
           </div>
        </div>
      )}

      <div className="space-y-6">
        {announcements.map((ann) => (
          <div key={ann.id} className="bg-white rounded-2xl p-8 border border-slate-100 shadow-sm transition-all hover:shadow-md relative group">
            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
              <button 
                onClick={() => handleEdit(ann)}
                className="p-2 bg-white border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
                title="Edit"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
              {profile.role === 'admin' && (
                <button 
                  onClick={() => handleDelete(ann.id)}
                  className="p-2 bg-white border border-slate-200 text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                  title="Hapus"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              )}
              <button 
                onClick={() => toggleDashboardVisibility(ann)}
                className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-colors ${
                  ann.showOnDashboard 
                    ? 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100' 
                    : 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {ann.showOnDashboard ? 'Tampil di Dashboard' : 'Sembunyikan'}
              </button>
            </div>
            
            <div className="flex flex-col md:flex-row gap-6">
               <div className="md:w-1/4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${ann.category === 'Urgent' ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'}`}>
                      {ann.category}
                    </span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase">{ann.date}</span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 leading-tight">{ann.title}</h3>
                  {ann.showOnDashboard && (
                    <div className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                        <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                      </svg>
                      Di Dashboard
                    </div>
                  )}
               </div>
               <div className="md:w-3/4 text-slate-600 leading-relaxed whitespace-pre-wrap text-sm border-l-2 border-slate-50 md:pl-8">
                  {ann.content}
               </div>
            </div>
          </div>
        ))}
      </div>
      <AdminPasswordModal 
        isOpen={isAdminPasswordModalOpen}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    </div>
  );
};

export default AnnouncementsPage;
