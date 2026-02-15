
import React, { useState } from 'react';
import { sheetService } from '../services/sheetService';
import { generateAnnouncement } from '../services/geminiService';
import { Announcement } from '../types';

const AnnouncementsPage: React.FC = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>(sheetService.getAnnouncements());
  const [isGenerating, setIsGenerating] = useState(false);
  const [topic, setTopic] = useState('');

  const handleSmartGenerate = async () => {
    if (!topic) return;
    setIsGenerating(true);
    const content = await generateAnnouncement(topic);
    const newAnn: Announcement = {
      id: Date.now().toString(),
      title: topic,
      content: content,
      date: new Date().toISOString().split('T')[0],
      category: 'Info'
    };
    sheetService.addAnnouncement(newAnn);
    setAnnouncements(sheetService.getAnnouncements());
    setTopic('');
    setIsGenerating(false);
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pengumuman & Berita</h1>
          <p className="text-slate-500 text-sm">Sampaikan informasi penting kepada seluruh warga.</p>
        </div>
        
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex-1 max-w-md">
           <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2 flex items-center gap-1">
             <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 text-amber-500" viewBox="0 0 20 20" fill="currentColor">
               <path fillRule="evenodd" d="M11.3 1.047a1 1 0 00-1.6 0l-8.6 11.4a1 1 0 00.8 1.6h16a1 1 0 00.8-1.6l-8.6-11.4zM10 5a1 1 0 100 2 1 1 0 000-2z" clipRule="evenodd" />
             </svg>
             Buat Pengumuman Cerdas (AI)
           </label>
           <div className="flex gap-2">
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
        </div>
      </div>

      <div className="space-y-6">
        {announcements.map((ann) => (
          <div key={ann.id} className="bg-white rounded-2xl p-8 border border-slate-100 shadow-sm transition-all hover:shadow-md">
            <div className="flex flex-col md:flex-row gap-6">
               <div className="md:w-1/4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${ann.category === 'Urgent' ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'}`}>
                      {ann.category}
                    </span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase">{ann.date}</span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 leading-tight">{ann.title}</h3>
               </div>
               <div className="md:w-3/4 text-slate-600 leading-relaxed whitespace-pre-wrap text-sm border-l-2 border-slate-50 md:pl-8">
                  {ann.content}
               </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AnnouncementsPage;
