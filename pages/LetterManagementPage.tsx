import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { sheetService } from '../services/sheetService';
import { Letter, Resident, FamilyMember } from '../types';
import { Copy, Check, Printer, History, Search, UserPlus, Download, Settings, ChevronDown, FileText, Home, Eye } from 'lucide-react';
import { useProfile } from '../context/ProfileContext';
import LetterPreview from '../components/LetterPreview';

const LetterManagementPage: React.FC = () => {
  const { profile } = useProfile();
  const location = useLocation();
  const [letters, setLetters] = useState<Letter[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'preview' | 'history'>('preview');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [residentSearch, setResidentSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedResident, setSelectedResident] = useState<Resident | null>(null);
  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const suggestionRef = useRef<HTMLDivElement>(null);
  const configRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const [newLetter, setNewLetter] = useState<Partial<Letter>>({
    type: 'Surat Pengantar KTP',
    date: new Date().toISOString().split('T')[0],
    notes: '',
    status: 'Disetujui'
  });

  const letterTypes = [
    'Surat Pengantar KTP',
    'Surat Pengantar KK',
    'Surat Keterangan Domisili',
    'Surat Keterangan Tidak Mampu',
    'Surat Keterangan Banjir',
    'Surat Pengantar Nikah',
    'Surat Keterangan Kematian',
    'Surat Keterangan Pindah'
  ];

  useEffect(() => {
    fetchData();
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
      if (suggestionRef.current && !suggestionRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const section = searchParams.get('section');
    if (section === 'config' && configRef.current) {
      setView('preview');
      setTimeout(() => configRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    } else if (section === 'preview' && previewRef.current) {
      setView('preview');
      setTimeout(() => previewRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }
  }, [location.search]);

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

  const handlePrint = () => {
    const printContent = document.getElementById('letter-preview');
    if (!printContent) return;
    
    const originalContents = document.body.innerHTML;
    document.body.innerHTML = printContent.innerHTML;
    window.print();
    document.body.innerHTML = originalContents;
    window.location.reload(); // Reload to restore React state
  };

  const handleSaveLetter = async () => {
    if (!selectedResident || !selectedMember) {
      alert('Mohon pilih warga terlebih dahulu!');
      return;
    }

    const letterData: Letter = {
      id: Date.now().toString(),
      residentId: selectedResident.id,
      residentName: selectedMember.nama,
      type: newLetter.type || 'Surat Pengantar',
      date: newLetter.date || new Date().toISOString().split('T')[0],
      status: 'Disetujui',
      notes: newLetter.notes || '',
      referenceNumber: `00${letters.length + 1}/RT011/${new Date().getMonth() + 1}/${new Date().getFullYear()}`
    };

    try {
      await sheetService.addLetter(letterData);
      alert('Surat berhasil disimpan ke riwayat!');
      fetchData();
    } catch (error) {
      console.error('Error saving letter:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Sub Header Navigation */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 text-emerald-600 font-bold">
            <FileText className="w-6 h-6" />
            <span className="text-lg">Sistem Surat RT.011</span>
          </div>
          
          <nav className="hidden md:flex items-center gap-2">
            <div className="relative" ref={dropdownRef}>
              <button 
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${isDropdownOpen ? 'bg-emerald-50 text-emerald-600' : 'text-slate-500 hover:bg-slate-50'}`}
              >
                Data Pemohon
                <ChevronDown className={`w-4 h-4 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              
              {isDropdownOpen && (
                <div className="absolute top-full left-0 mt-2 w-64 bg-white border border-slate-100 rounded-xl shadow-xl z-50 overflow-hidden animate-fadeIn">
                  <div className="p-2 space-y-1">
                    <div className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Aksi Cepat</div>
                    <button 
                      onClick={() => { setShowSuggestions(true); setIsDropdownOpen(false); setView('preview'); }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 rounded-lg transition-colors"
                    >
                      <Search className="w-4 h-4" />
                      Cari Data (NIK / Nama)
                    </button>
                    <button className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 rounded-lg transition-colors">
                      <UserPlus className="w-4 h-4" />
                      Input / Edit Data
                    </button>
                    <button className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 rounded-lg transition-colors">
                      <Download className="w-4 h-4" />
                      Export / Import Data
                    </button>
                    <div className="h-px bg-slate-100 my-1"></div>
                    <button className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 rounded-lg transition-colors">
                      <Settings className="w-4 h-4" />
                      Pengaturan (Konfigurasi)
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button 
              onClick={() => { setView('preview'); setTimeout(() => configRef.current?.scrollIntoView({ behavior: 'smooth' }), 100); }}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${view === 'preview' ? 'text-slate-500 hover:bg-slate-50' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              <Settings className="w-4 h-4" />
              Konfigurasi Surat
            </button>

            <button 
              onClick={() => { setView('preview'); setTimeout(() => previewRef.current?.scrollIntoView({ behavior: 'smooth' }), 100); }}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${view === 'preview' ? 'bg-emerald-50 text-emerald-600' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              <Eye className="w-4 h-4" />
              Preview Surat
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => setView('history')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${view === 'history' ? 'bg-slate-100 text-slate-900' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
          >
            <History className="w-4 h-4" />
            Riwayat
          </button>
          <button 
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 transition-all shadow-md shadow-emerald-600/20"
          >
            <Printer className="w-4 h-4" />
            Cetak / PDF
          </button>
        </div>
      </div>

      {view === 'preview' ? (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_350px] gap-6 items-start">
          {/* Main Preview Area */}
          <div className="space-y-4" ref={previewRef}>
            <div className="flex items-center gap-3 mb-2">
              <FileText className="w-5 h-5 text-emerald-600" />
              <h2 className="text-xl font-bold text-slate-900">Pratinjau Surat (A4)</h2>
              <span className="text-[10px] text-slate-400 italic">Tampilan ini adalah simulasi ukuran kertas A4</span>
            </div>
            
            <div className="bg-slate-100 rounded-2xl border border-slate-200 p-8 overflow-x-auto min-h-[800px] flex justify-center">
              <LetterPreview 
                letter={newLetter} 
                resident={selectedResident || undefined} 
                member={selectedMember || undefined} 
              />
            </div>
          </div>

          {/* Configuration Sidebar */}
          <div className="space-y-6 sticky top-6" ref={configRef}>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-6">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <Settings className="w-4 h-4 text-emerald-600" />
                Konfigurasi Surat
              </h3>

              <div className="space-y-4">
                <div className="space-y-2 relative" ref={suggestionRef}>
                  <label className="text-xs font-bold text-slate-500 uppercase">Cari Warga</label>
                  <div className="relative">
                    <input 
                      type="text"
                      placeholder="Ketik nama atau NIK..."
                      value={residentSearch}
                      onChange={(e) => {
                        setResidentSearch(e.target.value);
                        setShowSuggestions(true);
                      }}
                      onFocus={() => setShowSuggestions(true)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                    />
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  </div>

                  {showSuggestions && residentSearch && (
                    <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-64 overflow-y-auto animate-fadeIn">
                      {residents
                        .flatMap(r => r.members.map(m => ({ ...m, resident: r })))
                        .filter(m => m.nama.toLowerCase().includes(residentSearch.toLowerCase()) || m.nik.includes(residentSearch))
                        .map((person, idx) => (
                          <button
                            key={`${person.resident.id}-${idx}`}
                            className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
                            onClick={() => {
                              setSelectedResident(person.resident);
                              setSelectedMember(person);
                              setResidentSearch(person.nama);
                              setShowSuggestions(false);
                            }}
                          >
                            <div className="font-bold text-slate-900 text-sm">{person.nama}</div>
                            <div className="text-[10px] text-slate-500 flex items-center gap-2 mt-0.5">
                              <span>NIK: {person.nik}</span>
                              <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                              <span>Blok {person.resident.blok}/{person.resident.noRumah}</span>
                            </div>
                          </button>
                        ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Jenis Surat</label>
                  <select 
                    value={newLetter.type}
                    onChange={(e) => setNewLetter(prev => ({ ...prev, type: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                  >
                    {letterTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Keperluan</label>
                  <textarea 
                    value={newLetter.notes}
                    onChange={(e) => setNewLetter(prev => ({ ...prev, notes: e.target.value }))}
                    rows={3}
                    placeholder="Contoh: Persyaratan pembuatan KTP baru"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all resize-none"
                  />
                </div>

                <button 
                  onClick={handleSaveLetter}
                  className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20"
                >
                  Simpan ke Riwayat
                </button>
              </div>
            </div>

            {selectedResident && (
              <div className="bg-emerald-50 rounded-2xl border border-emerald-100 p-6 animate-fadeIn">
                <h4 className="text-xs font-bold text-emerald-700 uppercase mb-3 tracking-wider">Informasi Pemohon</h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-emerald-600/60">Nama</span>
                    <span className="font-bold text-emerald-900">{selectedMember?.nama}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-emerald-600/60">NIK</span>
                    <span className="font-bold text-emerald-900">{selectedMember?.nik}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-emerald-600/60">Alamat</span>
                    <span className="font-bold text-emerald-900 text-right">Blok {selectedResident.blok}/{selectedResident.noRumah}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden animate-fadeIn">
          <div className="p-6 border-b border-slate-100">
            <h3 className="font-bold text-slate-900">Riwayat Surat Keluar</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <th className="px-6 py-3">No. Surat</th>
                  <th className="px-6 py-3">Tanggal</th>
                  <th className="px-6 py-3">Warga</th>
                  <th className="px-6 py-3">Jenis Surat</th>
                  <th className="px-6 py-3">Keperluan</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {letters.length > 0 ? (
                  letters.map((letter) => (
                    <tr key={letter.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 text-xs font-mono text-slate-500">{letter.referenceNumber}</td>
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
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-slate-500 text-sm">
                      Belum ada riwayat surat.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default LetterManagementPage;
