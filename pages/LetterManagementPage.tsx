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
  const [view, setView] = useState<'data' | 'config' | 'preview' | 'history'>('data');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [residentSearch, setResidentSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedResident, setSelectedResident] = useState<Resident | null>(null);
  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState('https://drive.google.com/file/d/1KDdeoL2eFql033FQXlnWrEZs5Fy8jp8V/view?usp=sharing');
  const [signatureUrl, setSignatureUrl] = useState('https://drive.google.com/file/d/1V9GgPxEyn23TMEs26_I-r2fmc-K-4D4K/view?usp=drive_link');
  
  // Manual Data State
  const [manualData, setManualData] = useState({
    nik: '',
    nama: '',
    tempatLahir: '',
    tanggalLahir: '',
    jenisKelamin: '',
    pekerjaan: '',
    alamat: '',
    blok: '',
    noRumah: ''
  });

  // System Configuration States
  const [sysConfig, setSysConfig] = useState({
    kopSurat: 'Jl. Lili Raya, RT.011/RW.008, Sukaraya, Karang Bahagia, Bekasi, Jawa Barat 17530',
    namaRT: 'Abd Rohman',
    namaRW: '',
    kelurahan: 'Sukaraya',
    kecamatan: 'Karang Bahagia',
    kabupaten: 'Kab. Bekasi'
  });

  // History Filter States
  const [historySearch, setHistorySearch] = useState('');
  const [filterType, setFilterType] = useState('Semua');
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [filterDate, setFilterDate] = useState('Semua');
  const [filterMonth, setFilterMonth] = useState('Semua');
  const [filterYear, setFilterYear] = useState('Semua');

  const dropdownRef = useRef<HTMLDivElement>(null);
  const suggestionRef = useRef<HTMLDivElement>(null);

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
    const isStaff = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role);
    const isWarga = profile.role === 'warga';
    
    if (section === 'config' && isStaff) {
      setView('config');
    } else if (section === 'preview' && (isStaff || isWarga)) {
      setView('preview');
    } else if (section === 'history' && (isStaff || isWarga)) {
      setView('history');
    } else {
      setView('data');
    }
  }, [location.search, profile.role]);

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
    if (!manualData.nama || !manualData.nik) {
      alert('Mohon lengkapi data pemohon (Nama dan NIK) terlebih dahulu!');
      return;
    }

    const letterData: Letter = {
      id: Date.now().toString(),
      residentId: selectedResident?.id || 'MANUAL',
      residentName: manualData.nama,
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
        </div>

        <div className="flex items-center gap-3">
          {view === 'preview' && (
            <>
              {['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role) && (
                <button 
                  onClick={() => setView('config')}
                  className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all"
                >
                  Edit Konfigurasi
                </button>
              )}
              <button 
                onClick={handleSaveLetter}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all shadow-md shadow-slate-900/20"
              >
                Simpan ke Riwayat
              </button>
              <button 
                onClick={handlePrint}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 transition-all shadow-md shadow-emerald-600/20"
              >
                <Printer className="w-4 h-4" />
                Cetak / PDF
              </button>
            </>
          )}
        </div>
      </div>

      {view === 'data' && (
        <div className="max-w-2xl mx-auto animate-fadeIn">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-8 space-y-6">
            <div className="flex items-center gap-3 mb-2">
              <UserPlus className="w-6 h-6 text-emerald-600" />
              <h2 className="text-xl font-bold text-slate-900">Data Pemohon</h2>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-2 relative" ref={suggestionRef}>
                <label className="text-xs font-bold text-slate-500 uppercase">Cari Warga (Nama atau NIK)</label>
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
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                  />
                  <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                </div>

                {showSuggestions && residentSearch && (
                  <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-64 overflow-y-auto animate-fadeIn">
                    {residents
                      .filter(r => profile.role !== 'warga' || r.id === profile.appUser?.residentId)
                      .flatMap(r => r.members.map(m => ({ ...m, resident: r })))
                      .filter(m => m.nama.toLowerCase().includes(residentSearch.toLowerCase()) || m.nik.includes(residentSearch))
                      .map((person, idx) => (
                        <button
                          key={`${person.resident.id}-${idx}`}
                          className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
                          onClick={() => {
                            setSelectedResident(person.resident);
                            setSelectedMember(person);
                            setManualData({
                              nik: person.nik,
                              nama: person.nama,
                              tempatLahir: person.tempatLahir || '',
                              tanggalLahir: person.tanggalLahir || '',
                              jenisKelamin: person.jenisKelamin?.toLowerCase() === 'laki-laki' ? 'Laki-laki' : person.jenisKelamin?.toLowerCase() === 'perempuan' ? 'Perempuan' : '',
                              pekerjaan: person.pekerjaan || '',
                              alamat: person.resident.alamat || 'Perum. Puri Nirwana Residences',
                              blok: person.resident.blok || '',
                              noRumah: person.resident.noRumah || ''
                            });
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">NIK</label>
                  <input 
                    type="text" 
                    value={manualData.nik}
                    onChange={(e) => setManualData(prev => ({ ...prev, nik: e.target.value }))}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Nama Lengkap</label>
                  <input 
                    type="text" 
                    value={manualData.nama}
                    onChange={(e) => setManualData(prev => ({ ...prev, nama: e.target.value }))}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Tempat Lahir</label>
                  <input 
                    type="text" 
                    value={manualData.tempatLahir}
                    onChange={(e) => setManualData(prev => ({ ...prev, tempatLahir: e.target.value }))}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Tanggal Lahir</label>
                  <input 
                    type="date" 
                    value={manualData.tanggalLahir}
                    onChange={(e) => setManualData(prev => ({ ...prev, tanggalLahir: e.target.value }))}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Jenis Kelamin</label>
                  <select 
                    value={manualData.jenisKelamin}
                    onChange={(e) => setManualData(prev => ({ ...prev, jenisKelamin: e.target.value }))}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-emerald-500"
                  >
                    <option value="">Pilih</option>
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Pekerjaan</label>
                  <input 
                    type="text" 
                    value={manualData.pekerjaan}
                    onChange={(e) => setManualData(prev => ({ ...prev, pekerjaan: e.target.value }))}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Blok</label>
                  <input 
                    type="text" 
                    value={manualData.blok}
                    onChange={(e) => setManualData(prev => ({ ...prev, blok: e.target.value }))}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Nomor Rumah</label>
                  <input 
                    type="text" 
                    value={manualData.noRumah}
                    onChange={(e) => setManualData(prev => ({ ...prev, noRumah: e.target.value }))}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Alamat Lengkap</label>
                  <textarea 
                    rows={2}
                    value={manualData.alamat}
                    onChange={(e) => setManualData(prev => ({ ...prev, alamat: e.target.value }))}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-emerald-500 resize-none"
                  />
                </div>
              </div>

              <button 
                onClick={() => setView('config')}
                className="w-full mt-6 py-3 bg-emerald-600 text-white rounded-xl font-bold text-sm hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
              >
                Lanjut ke Konfigurasi
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {view === 'config' && (
        <div className="max-w-2xl mx-auto animate-fadeIn">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-8 space-y-6">
            <div className="flex items-center gap-3 mb-2">
              <Settings className="w-6 h-6 text-emerald-600" />
              <h2 className="text-xl font-bold text-slate-900">Konfigurasi Surat</h2>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Jenis Surat</label>
                <select 
                  value={newLetter.type}
                  onChange={(e) => setNewLetter(prev => ({ ...prev, type: e.target.value }))}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                >
                  {letterTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Keperluan / Keterangan</label>
                <textarea 
                  value={newLetter.notes}
                  onChange={(e) => setNewLetter(prev => ({ ...prev, notes: e.target.value }))}
                  rows={4}
                  placeholder="Contoh: Persyaratan pembuatan KTP baru di Kantor Kecamatan"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all resize-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Alamat Lengkap (Kop Surat)</label>
                  <textarea 
                    value={sysConfig.kopSurat}
                    onChange={(e) => setSysConfig(prev => ({ ...prev, kopSurat: e.target.value }))}
                    rows={2}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase">Kelurahan/Desa</label>
                    <input 
                      type="text" 
                      value={sysConfig.kelurahan}
                      onChange={(e) => setSysConfig(prev => ({ ...prev, kelurahan: e.target.value }))}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase">Kecamatan</label>
                    <input 
                      type="text" 
                      value={sysConfig.kecamatan}
                      onChange={(e) => setSysConfig(prev => ({ ...prev, kecamatan: e.target.value }))}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase">Kota/Kabupaten</label>
                    <input 
                      type="text" 
                      value={sysConfig.kabupaten}
                      onChange={(e) => setSysConfig(prev => ({ ...prev, kabupaten: e.target.value }))}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase">Nama Ketua RT</label>
                    <input 
                      type="text" 
                      value={sysConfig.namaRT}
                      onChange={(e) => setSysConfig(prev => ({ ...prev, namaRT: e.target.value }))}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase">Nama Ketua RW (Opsional)</label>
                    <input 
                      type="text" 
                      value={sysConfig.namaRW}
                      onChange={(e) => setSysConfig(prev => ({ ...prev, namaRW: e.target.value }))}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Link Logo (Google Drive)</label>
                  <input 
                    type="text" 
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Link TTD Digital (Google Drive)</label>
                  <input 
                    type="text" 
                    value={signatureUrl}
                    onChange={(e) => setSignatureUrl(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                  />
                </div>
              </div>

              <div className="pt-4 flex gap-4">
                <button 
                  onClick={() => setView('data')}
                  className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold text-sm hover:bg-slate-200 transition-all"
                >
                  Kembali
                </button>
                <button 
                  onClick={() => setView('preview')}
                  className="flex-[2] py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20 flex items-center justify-center gap-2"
                >
                  Lihat Pratinjau
                  <Eye className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {view === 'preview' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="flex flex-col items-center gap-4">
            <div className="flex items-center gap-3">
              <FileText className="w-6 h-6 text-emerald-600" />
              <h2 className="text-2xl font-bold text-slate-900">Pratinjau Surat (A4)</h2>
            </div>
            <p className="text-sm text-slate-500 italic">Pastikan data sudah benar sebelum mencetak.</p>
          </div>
          
          <div className="bg-slate-100 rounded-3xl border border-slate-200 p-4 md:p-12 overflow-x-auto min-h-[800px] flex justify-center shadow-inner">
            <LetterPreview 
              letter={newLetter} 
              resident={selectedResident || undefined} 
              member={selectedMember || undefined} 
              manualData={manualData}
              sysConfig={sysConfig}
              logoUrl={logoUrl}
              signatureUrl={signatureUrl}
            />
          </div>
        </div>
      )}

      {view === 'history' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <h3 className="font-bold text-slate-900">Riwayat Surat Keluar</h3>
              <div className="flex items-center gap-3 flex-1 justify-end">
                <div className="relative flex-1 max-w-md">
                  <input 
                    type="text"
                    placeholder="Cari No. Surat atau Nama Warga..."
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 transition-all"
                  />
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                </div>
                <button
                  onClick={() => {
                    setFilterType('Semua');
                    setFilterStatus('Semua');
                    setFilterDate('Semua');
                    setFilterMonth('Semua');
                    setFilterYear('Semua');
                    setHistorySearch('');
                  }}
                  className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-200 transition-all whitespace-nowrap"
                >
                  Reset Filter
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Jenis Surat</label>
                <select 
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:border-emerald-500"
                >
                  <option value="Semua">Semua</option>
                  {letterTypes.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Status</label>
                <select 
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:border-emerald-500"
                >
                  <option value="Semua">Semua</option>
                  <option value="Disetujui">Disetujui</option>
                  <option value="Pending">Pending</option>
                  <option value="Ditolak">Ditolak</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Tanggal</label>
                <select 
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:border-emerald-500"
                >
                  <option value="Semua">Semua</option>
                  {Array.from({ length: 31 }, (_, i) => (i + 1).toString().padStart(2, '0')).map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Bulan</label>
                <select 
                  value={filterMonth}
                  onChange={(e) => setFilterMonth(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:border-emerald-500"
                >
                  <option value="Semua">Semua</option>
                  {['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Tahun</label>
                <select 
                  value={filterYear}
                  onChange={(e) => setFilterYear(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:border-emerald-500"
                >
                  <option value="Semua">Semua</option>
                  {[...new Set(letters.map(l => l.date.split('-')[0]))].sort().map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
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
                  {(() => {
                    const filteredLetters = letters.filter(l => {
                      const matchesSearch = l.referenceNumber.toLowerCase().includes(historySearch.toLowerCase()) || 
                                          l.residentName.toLowerCase().includes(historySearch.toLowerCase());
                      const matchesType = filterType === 'Semua' || l.type === filterType;
                      const matchesStatus = filterStatus === 'Semua' || l.status === filterStatus;
                      
                      const [y, m, d] = l.date.split('-');
                      const matchesDate = filterDate === 'Semua' || d === filterDate;
                      const matchesMonth = filterMonth === 'Semua' || m === filterMonth;
                      const matchesYear = filterYear === 'Semua' || y === filterYear;

                      // Filter by residentId if user is warga
                      const isWarga = profile.role === 'warga';
                      const matchesResident = !isWarga || l.residentId === profile.appUser?.residentId;
                      
                      return matchesSearch && matchesType && matchesStatus && matchesDate && matchesMonth && matchesYear && matchesResident;
                    });

                    if (filteredLetters.length > 0) {
                      return filteredLetters.map((letter) => (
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
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              letter.status === 'Disetujui' ? 'bg-emerald-50 text-emerald-700' : 
                              letter.status === 'Pending' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'
                            }`}>
                              {letter.status}
                            </span>
                          </td>
                        </tr>
                      ));
                    }

                    return (
                      <tr>
                        <td colSpan={6} className="px-6 py-8 text-center text-slate-500 text-sm">
                          Tidak ada riwayat surat yang sesuai dengan filter.
                        </td>
                      </tr>
                    );
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LetterManagementPage;
