import React, { useState, useEffect } from 'react';
import { sheetService } from '../services/sheetService';
import { Letter, Resident } from '../types';
import { Copy, Check } from 'lucide-react';
import { useProfile } from '../context/ProfileContext';

const LetterManagementPage: React.FC = () => {
  const { profile } = useProfile();
  const [letters, setLetters] = useState<Letter[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [customType, setCustomType] = useState('');
  const [residentSearch, setResidentSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const suggestionRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionRef.current && !suggestionRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [newLetter, setNewLetter] = useState<Partial<Letter>>({
    residentId: '',
    residentName: '',
    type: 'Pengantar KTP',
    date: new Date().toISOString().split('T')[0],
    notes: '',
    status: 'Disetujui'
  });

  const letterTypes = [
    'Pengantar KTP',
    'Pengantar KK',
    'Keterangan Domisili',
    'Keterangan Tidak Mampu',
    'Keterangan banjir',
    'Pengantar Nikah',
    'Lainnya'
  ];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [lettersData, residentsData] = await Promise.all([
        sheetService.getLetters(),
        sheetService.getResidents()
      ]);
      setLetters(lettersData);
      setResidents(residentsData);
    } catch (error) {
      console.error('Error fetching letters data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setNewLetter(prev => ({ ...prev, [name]: value }));
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const generateReferenceNumber = (type: string, date: string) => {
    // Simple reference number generator: 470/XXX/RT.011/ROMAN_MONTH/YEAR
    const count = letters.length + 1;
    const countStr = count.toString().padStart(3, '0');
    const dateObj = new Date(date);
    const year = dateObj.getFullYear();
    const month = dateObj.getMonth() + 1;
    
    const romanMonths = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    const romanMonth = romanMonths[month - 1];

    return `470/${countStr}/RT.011/${romanMonth}/${year}`;
  };

  const canEdit = profile.role === 'admin' || profile.role === 'petugas' || profile.role === 'warga';
  const canDelete = profile.role === 'admin';

  const filteredLetters = letters.filter(l => {
    if (profile.role === 'admin' || profile.role === 'petugas') return true;
    if (profile.role === 'warga') {
      // Find the resident associated with this letter
      const resident = residents.find(r => r.id === l.residentId);
      return resident?.noKK === profile.appUser?.noKK;
    }
    return false;
  });

  const handleEdit = (letter: Letter) => {
    setEditingId(letter.id);
    setResidentSearch(letter.residentName);
    if (!letterTypes.includes(letter.type)) {
      setNewLetter({ ...letter, type: 'Lainnya' });
      setCustomType(letter.type);
    } else {
      setNewLetter(letter);
      setCustomType('');
    }
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus surat ini?')) {
      try {
        await sheetService.deleteLetter(id);
        fetchData();
        setSelectedIds(prev => prev.filter(i => i !== id));
      } catch (error) {
        console.error('Error deleting letter:', error);
      }
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(letters.map(l => l.id));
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
    if (window.confirm(`Apakah Anda yakin ingin menghapus ${selectedIds.length} surat terpilih?`)) {
      try {
        await Promise.all(selectedIds.map(id => sheetService.deleteLetter(id)));
        fetchData();
        setSelectedIds([]);
      } catch (error) {
        console.error('Error deleting multiple letters:', error);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newLetter.residentId || !newLetter.type || !newLetter.date) {
      alert('Mohon lengkapi data wajib!');
      return;
    }

    const selectedResident = residents.find(r => r.id === newLetter.residentId);
    if (!selectedResident) return;

    const finalType = newLetter.type === 'Lainnya' ? customType : newLetter.type;
    if (!finalType) {
      alert('Mohon isi jenis surat!');
      return;
    }

    const letterData: Letter = {
      id: editingId || Date.now().toString(),
      residentId: newLetter.residentId,
      residentName: newLetter.residentName || '',
      type: finalType,
      date: newLetter.date,
      status: 'Disetujui',
      notes: newLetter.notes || '',
      referenceNumber: newLetter.referenceNumber || generateReferenceNumber(finalType, newLetter.date)
    };

    try {
      if (editingId) {
        await sheetService.updateLetter(letterData);
      } else {
        await sheetService.addLetter(letterData);
      }
      
      setIsModalOpen(false);
      setEditingId(null);
      setCustomType('');
      setResidentSearch('');
      setNewLetter({
        residentId: '',
        residentName: '',
        type: 'Pengantar KTP',
        date: new Date().toISOString().split('T')[0],
        notes: '',
        status: 'Disetujui'
      });
      fetchData();
    } catch (error) {
      console.error('Error saving letter:', error);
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
          <h1 className="text-2xl font-bold text-slate-900">Kelola Surat</h1>
          <p className="text-slate-500 text-sm">Buat dan kelola surat pengantar untuk warga.</p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => {
            setEditingId(null);
            setResidentSearch('');
            setNewLetter({
              residentId: '',
              residentName: '',
              type: 'Pengantar KTP',
              date: new Date().toISOString().split('T')[0],
              notes: '',
              status: 'Disetujui'
            });
            setIsModalOpen(true);
          }}
          className="inline-flex items-center justify-center px-4 py-2.5 bg-amber-500 text-slate-900 rounded-xl text-sm font-bold hover:bg-amber-400 transition-all shadow-md"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          Buat Surat Baru
        </button>
      </div>
    </div>

    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <h3 className="font-bold text-slate-900">Riwayat Surat Keluar</h3>
          {selectedIds.length > 0 && (
            <div className="flex items-center gap-3 animate-fadeIn">
              <span className="text-sm font-bold text-slate-900 bg-slate-100 px-3 py-2 rounded-xl border border-slate-200">
                {selectedIds.length} Terpilih
              </span>
              <button 
                onClick={handleBulkDelete}
                className="inline-flex items-center justify-center px-4 py-2.5 bg-rose-50 text-rose-600 border border-rose-200 rounded-xl text-sm font-semibold hover:bg-rose-100 transition-all shadow-sm"
              >
                Hapus
              </button>
            </div>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                <th className="px-6 py-3 w-10">
                  <input 
                    type="checkbox" 
                    onChange={handleSelectAll}
                    checked={selectedIds.length === letters.length && letters.length > 0}
                    className="rounded border-slate-300 text-slate-900 focus:ring-slate-500"
                  />
                </th>
                <th className="px-6 py-3">No. Surat</th>
                <th className="px-6 py-3">Tanggal</th>
                <th className="px-6 py-3">Warga</th>
                <th className="px-6 py-3">Jenis Surat</th>
                <th className="px-6 py-3">Keperluan</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLetters.length > 0 ? (
                filteredLetters.map((letter) => (
                  <tr key={letter.id} className={`hover:bg-slate-50/50 transition-colors ${selectedIds.includes(letter.id) ? 'bg-slate-50' : ''}`}>
                    <td className="px-6 py-4">
                      <input 
                        type="checkbox" 
                        checked={selectedIds.includes(letter.id)}
                        onChange={() => handleSelectRow(letter.id)}
                        className="rounded border-slate-300 text-slate-900 focus:ring-slate-500"
                      />
                    </td>
                    <td className="px-6 py-4 text-xs font-mono text-slate-500">
                      <div className="flex items-center gap-2 group">
                        <span>{letter.referenceNumber}</span>
                        <button 
                          onClick={() => handleCopy(letter.referenceNumber, letter.id)}
                          className={`p-1 rounded transition-all ${copiedId === letter.id ? 'text-emerald-500 bg-emerald-50' : 'text-slate-300 hover:text-amber-500 hover:bg-amber-50 opacity-0 group-hover:opacity-100'}`}
                          title="Salin No. Surat"
                        >
                          {copiedId === letter.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-900">{letter.date}</td>
                    <td className="px-6 py-4 text-sm font-medium text-slate-900">{letter.residentName}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                        {letter.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500 italic">{letter.notes || '-'}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                        {letter.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        {canEdit && (
                          <button 
                            onClick={() => handleEdit(letter)}
                            className="p-1 text-slate-400 hover:text-emerald-600 transition-colors"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                        )}
                        {canDelete && (
                          <button 
                            onClick={() => handleDelete(letter.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-slate-500 text-sm">
                    Belum ada riwayat surat.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Letter Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white">
              <h2 className="text-xl font-bold text-slate-900">{editingId ? 'Edit Surat Pengantar' : 'Buat Surat Pengantar'}</h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-2 relative">
                <label className="text-xs font-bold text-slate-500 uppercase">Pilih Warga</label>
                <div className="relative" ref={suggestionRef}>
                  <input 
                    type="text"
                    placeholder="Ketik nama warga..."
                    value={residentSearch}
                    onChange={(e) => {
                      const val = e.target.value;
                      setResidentSearch(val);
                      setShowSuggestions(true);
                      
                      // Reset selection if typing
                      setNewLetter(prev => ({ ...prev, residentId: '', residentName: '' }));
                    }}
                    onFocus={() => setShowSuggestions(true)}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  />
                  {showSuggestions && residentSearch && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-64 overflow-y-auto">
                      {residents
                        .flatMap(r => r.members.map(m => ({ ...m, residentId: r.id, address: `Blok ${r.blok}/${r.noRumah} • ${r.gang}` })))
                        .filter(person => person.nama.toLowerCase().includes(residentSearch.toLowerCase()))
                        .map((person, idx) => (
                          <button
                            key={`${person.residentId}-${idx}`}
                            type="button"
                            className="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
                            onClick={() => {
                              setResidentSearch(person.nama);
                              setNewLetter(prev => ({ ...prev, residentId: person.residentId, residentName: person.nama }));
                              setShowSuggestions(false);
                            }}
                          >
                            <div className="flex justify-between items-center">
                              <div className="font-medium text-slate-900">{person.nama}</div>
                              <div className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${person.peran === 'Kepala Keluarga' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>
                                {person.peran}
                              </div>
                            </div>
                            <div className="text-[10px] text-slate-400">{person.address}</div>
                          </button>
                        ))}
                      {residents.flatMap(r => r.members).filter(m => m.nama.toLowerCase().includes(residentSearch.toLowerCase())).length === 0 && (
                        <div className="px-4 py-3 text-xs text-slate-400 italic">Warga tidak ditemukan</div>
                      )}
                    </div>
                  )}
                </div>
                {newLetter.residentId && (
                  <div className="flex items-center gap-2 mt-1 px-2 py-1 bg-emerald-50 rounded-lg border border-emerald-100 animate-fadeIn">
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></div>
                    <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Warga Terpilih</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Jenis Surat</label>
                <select 
                  name="type" 
                  value={newLetter.type} 
                  onChange={handleInputChange} 
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                >
                  {letterTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              {newLetter.type === 'Lainnya' && (
                <div className="space-y-2 animate-fadeIn">
                  <label className="text-xs font-bold text-slate-500 uppercase">Jenis Surat Manual</label>
                  <input 
                    type="text" 
                    value={customType}
                    onChange={(e) => setCustomType(e.target.value)}
                    placeholder="Masukkan jenis surat..."
                    required
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  />
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Tanggal Surat</label>
                <input 
                  type="date" 
                  name="date"
                  value={newLetter.date}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Keperluan / Catatan</label>
                <textarea 
                  name="notes" 
                  value={newLetter.notes} 
                  onChange={handleInputChange} 
                  rows={3}
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  placeholder="Contoh: Untuk persyaratan pembuatan KTP baru"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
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
                  {editingId ? 'Simpan Perubahan' : 'Buat Surat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LetterManagementPage;
