
import React, { useState, useEffect } from 'react';
import { useProfile } from '../context/ProfileContext';
import { sheetService } from '../services/sheetService';
import { Suggestion } from '../types';
import AdminPasswordModal from '../components/AdminPasswordModal';
import { useAdminConfirm } from '../hooks/useAdminConfirm';

const SuggestionBoxPage: React.FC = () => {
  const { profile } = useProfile();
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newSuggestion, setNewSuggestion] = useState({
    subject: '',
    content: ''
  });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const {
    isAdminPasswordModalOpen,
    confirmAdmin,
    onConfirm,
    onClose
  } = useAdminConfirm();

  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    fetchSuggestions();
  }, []);

  const fetchSuggestions = async () => {
    setLoading(true);
    try {
      const data = await sheetService.getSuggestions();
      setSuggestions(data);
    } catch (error) {
      console.error('Error fetching suggestions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const suggestion: Suggestion = {
      id: Date.now().toString(),
      residentId: profile.appUser?.residentId,
      name: profile.name || 'Warga Anonim',
      date: new Date().toISOString(),
      subject: newSuggestion.subject,
      content: newSuggestion.content,
      status: 'Pending'
    };

    try {
      await sheetService.addSuggestion(suggestion);
      await fetchSuggestions();
      setNewSuggestion({ subject: '', content: '' });
      setIsModalOpen(false);
      setMessage({ type: 'success', text: 'Saran Anda berhasil dikirim! Terima kasih atas masukannya.' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      setMessage({ type: 'error', text: 'Gagal mengirim saran. Silakan coba lagi.' });
    }
  };

  const handleUpdateStatus = async (id: string, status: Suggestion['status']) => {
    const suggestion = suggestions.find(s => s.id === id);
    if (suggestion) {
      try {
        await sheetService.updateSuggestion({ ...suggestion, status });
        await fetchSuggestions();
      } catch (error) {
        console.error('Error updating status:', error);
      }
    }
  };

  const handleDelete = async (id: string) => {
    confirmAdmin(async () => {
      try {
        await sheetService.deleteSuggestion(id);
        await fetchSuggestions();
        setSelectedIds(prev => prev.filter(i => i !== id));
      } catch (error) {
        console.error('Error deleting suggestion:', error);
      }
    });
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(suggestions.map(s => s.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    confirmAdmin(async () => {
      try {
        await Promise.all(selectedIds.map(id => sheetService.deleteSuggestion(id)));
        await fetchSuggestions();
        setSelectedIds([]);
      } catch (error) {
        console.error('Error deleting multiple suggestions:', error);
      }
    });
  };

  const canEdit = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role);
  const canDelete = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role);
  const canManageSuggestion = (s: Suggestion) => {
    if (['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role)) return true;
    if (profile.role === 'warga' && s.residentId === profile.appUser?.residentId) return true;
    return false;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kotak Saran</h1>
          <p className="text-slate-500 text-sm">Sampaikan aspirasi, keluhan, atau saran untuk kemajuan lingkungan kita.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canDelete && suggestions.length > 0 && (
            <div className="flex items-center gap-3 mr-2">
              <label className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 cursor-pointer hover:bg-slate-50 transition-colors">
                <input 
                  type="checkbox" 
                  onChange={handleSelectAll}
                  checked={selectedIds.length === suggestions.length && suggestions.length > 0}
                  className="rounded border-slate-300 text-slate-900 focus:ring-slate-500"
                />
                Pilih Semua
              </label>
              
              {selectedIds.length > 0 && (
                <div className="flex items-center gap-2 animate-fadeIn">
                  <span className="text-xs font-bold text-slate-900 bg-slate-100 px-3 py-2 rounded-xl border border-slate-200">
                    {selectedIds.length} Terpilih
                  </span>
                  <button 
                    onClick={handleBulkDelete}
                    className="inline-flex items-center justify-center px-4 py-2 bg-rose-50 text-rose-600 border border-rose-200 rounded-xl text-xs font-bold hover:bg-rose-100 transition-all shadow-sm"
                  >
                    Hapus
                  </button>
                </div>
              )}
            </div>
          )}
          <button 
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center justify-center px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 transition-all shadow-md"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Kirim Saran
          </button>
        </div>
      </div>

      {message && (
        <div className={`p-4 rounded-2xl text-sm font-medium animate-in fade-in slide-in-from-top-2 duration-300 ${message.type === 'success' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-rose-50 text-rose-600 border border-rose-100'}`}>
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {suggestions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
            </div>
            <h3 className="text-slate-900 font-bold">Belum Ada Saran</h3>
            <p className="text-slate-500 text-sm mt-1">Jadilah yang pertama memberikan masukan untuk lingkungan kita.</p>
          </div>
        ) : (
          suggestions.map((s) => (
            <div key={s.id} className={`bg-white rounded-2xl border transition-all p-6 relative ${selectedIds.includes(s.id) ? 'border-slate-900 bg-slate-50/50 shadow-md' : 'border-slate-100 shadow-sm hover:shadow-md'}`}>
              {profile.role === 'admin' && (
                <div className="absolute top-6 left-2">
                  <input 
                    type="checkbox" 
                    checked={selectedIds.includes(s.id)}
                    onChange={() => handleSelectRow(s.id)}
                    className="rounded border-slate-300 text-slate-900 focus:ring-slate-500 w-4 h-4"
                  />
                </div>
              )}
              <div className={`flex justify-between items-start mb-4 ${profile.role === 'admin' ? 'pl-6' : ''}`}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-500 font-bold uppercase">
                    {s.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">{s.subject}</h4>
                    <p className="text-xs text-slate-500">{s.name} • {new Date(s.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    s.status === 'Pending' ? 'bg-amber-100 text-amber-600' : 
                    s.status === 'Read' ? 'bg-blue-100 text-blue-600' : 
                    'bg-emerald-100 text-emerald-600'
                  }`}>
                    {s.status}
                  </span>
                  {canManageSuggestion(s) && (
                    <div className="flex gap-1">
                      {(profile.role === 'admin' || profile.role === 'petugas') && (
                        <>
                          <button 
                            onClick={() => handleUpdateStatus(s.id, 'Read')}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Tandai Dibaca"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </button>
                          <button 
                            onClick={() => handleUpdateStatus(s.id, 'Responded')}
                            className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="Tandai Direspon"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          </button>
                        </>
                      )}
                      {(profile.role === 'admin' || (profile.role === 'warga' && s.residentId === profile.appUser?.residentId)) && (
                        <button 
                          onClick={() => handleDelete(s.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Hapus"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
                {s.content}
              </p>
            </div>
          ))
        )}
      </div>

      {/* Modal Kirim Saran */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-300">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h2 className="text-xl font-bold text-slate-900">Kirim Saran</h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Subjek / Topik</label>
                <input 
                  type="text" 
                  required
                  value={newSuggestion.subject}
                  onChange={(e) => setNewSuggestion({...newSuggestion, subject: e.target.value})}
                  className="w-full px-4 py-3 border border-slate-200 rounded-2xl text-sm outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 transition-all"
                  placeholder="Contoh: Perbaikan Lampu Jalan"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Isi Saran / Aspirasi</label>
                <textarea 
                  required
                  rows={5}
                  value={newSuggestion.content}
                  onChange={(e) => setNewSuggestion({...newSuggestion, content: e.target.value})}
                  className="w-full px-4 py-3 border border-slate-200 rounded-2xl text-sm outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 transition-all resize-none"
                  placeholder="Tuliskan saran atau aspirasi Anda di sini..."
                />
              </div>
              <div className="pt-2">
                <button 
                  type="submit"
                  className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold text-sm hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20 active:scale-[0.98]"
                >
                  Kirim Sekarang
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

export default SuggestionBoxPage;
