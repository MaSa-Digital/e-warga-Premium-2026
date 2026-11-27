import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { sheetService } from '../services/sheetService';
import { Letter, Resident, FamilyMember, SuratTemplate } from '../types';
import { Copy, Check, Printer, History, Search, UserPlus, Download, Settings, ChevronDown, FileText, Home, Eye, X } from 'lucide-react';
import DOMPurify from 'dompurify';
import { useProfile } from '../context/ProfileContext';
import LetterPreview from '../components/LetterPreview';
import { buildLetterTokens, interpolateTemplate } from '../utils/letterTemplate';
import { canAccessMenu } from '../utils/rbacPermissions';

const LetterManagementPage: React.FC = () => {
  const { profile } = useProfile();
  const location = useLocation();
  const [letters, setLetters] = useState<Letter[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [templates, setTemplates] = useState<SuratTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [extraFieldData, setExtraFieldData] = useState<Record<string, string>>({});
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [viewingLetter, setViewingLetter] = useState<Letter | null>(null);
  const [rejectingLetter, setRejectingLetter] = useState<Letter | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'data' | 'config' | 'preview' | 'history' | 'approval'>('data');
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
    type: '',
    date: new Date().toISOString().split('T')[0],
    notes: '',
    status: 'Pending'
  });

  const isStaff = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role);
  const allowedMenus = profile.appUser?.allowedMenus || [];
  const tenantPlanMenuKeys = profile.tenantPlanMenuKeys || [];
  const checkAccess = (menuKey: string) => canAccessMenu(menuKey, profile.role, allowedMenus, tenantPlanMenuKeys).allowed;
  const canApproval = checkAccess('surat_persetujuan');
  const canConfig = checkAccess('surat_konfigurasi');
  const canPreview = checkAccess('surat_pratinjau');
  const canHistory = checkAccess('surat_riwayat');
  const activeTemplates = templates.filter(t => t.isActive);
  const selectedTemplate = templates.find(t => t.id === selectedTemplateId);
  const historyTypeOptions = [...new Set(letters.map(l => l.type))].sort();
  const pendingLetters = letters
    .filter(l => l.status === 'Pending')
    .sort((a, b) => a.date.localeCompare(b.date));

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

    if (section === 'config' && isStaff && canConfig) {
      setView('config');
    } else if (section === 'preview' && isStaff && canPreview) {
      setView('preview');
    } else if (section === 'approval' && isStaff && canApproval) {
      setView('approval');
    } else if (section === 'history' && canHistory) {
      setView('history');
    } else {
      setView('data');
    }
  }, [location.search, profile.role, canApproval, canConfig, canPreview, canHistory]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [lettersData, residentsData, templatesData] = await Promise.all([
        sheetService.getLetters(),
        sheetService.getResidents(),
        sheetService.getSuratTemplates()
      ]);
      setLetters(lettersData);
      setResidents(residentsData);
      const sortedTemplates = templatesData.sort((a, b) => (a.urutan || 0) - (b.urutan || 0));
      setTemplates(sortedTemplates);
      const firstActive = sortedTemplates.find(t => t.isActive);
      if (firstActive) {
        setSelectedTemplateId(firstActive.id);
        setNewLetter(prev => ({ ...prev, type: prev.type || firstActive.nama }));
      }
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

  const handleExportPdf = async () => {
    const node = document.getElementById('letter-preview');
    if (!node) return;
    setIsExportingPdf(true);
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf')
      ]);
      const canvas = await html2canvas(node, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgHeight = (canvas.height * pageWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, Math.min(imgHeight, pageHeight));
      pdf.save(`${newLetter.type || 'Surat'} - ${manualData.nama || 'Warga'}.pdf`);
    } catch (error) {
      console.error('Error exporting PDF:', error);
      alert('Gagal membuat PDF.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleSaveLetter = async () => {
    if (!manualData.nama || !manualData.nik) {
      alert('Mohon lengkapi data pemohon (Nama dan NIK) terlebih dahulu!');
      return;
    }

    const missingField = selectedTemplate?.fields.find(f => f.required && !extraFieldData[f.key]?.trim());
    if (missingField) {
      alert(`Mohon lengkapi field "${missingField.label}" terlebih dahulu!`);
      return;
    }

    const referenceNumber = `00${letters.length + 1}/RT011/${new Date().getMonth() + 1}/${new Date().getFullYear()}`;
    const dateStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

    let renderedBody = '';
    if (selectedTemplate?.bodyTemplate) {
      const tokens = buildLetterTokens({
        manualData,
        resident: selectedResident || undefined,
        member: selectedMember || undefined,
        sysConfig,
        notes: newLetter.notes,
        referenceNumber,
        dateStr,
        fieldData: extraFieldData
      });
      renderedBody = interpolateTemplate(selectedTemplate.bodyTemplate, tokens);
    }

    const letterData: Letter = {
      id: Date.now().toString(),
      residentId: selectedResident?.id || 'MANUAL',
      residentName: manualData.nama,
      type: newLetter.type || 'Surat Pengantar',
      date: newLetter.date || new Date().toISOString().split('T')[0],
      status: 'Pending',
      notes: newLetter.notes || '',
      referenceNumber,
      templateId: selectedTemplate?.id,
      fieldData: extraFieldData,
      renderedBody
    };

    try {
      await sheetService.addLetter(letterData);
      alert('Permohonan berhasil diajukan dan menunggu persetujuan!');
      fetchData();
    } catch (error) {
      console.error('Error saving letter:', error);
    }
  };

  const handleApprove = async (letter: Letter) => {
    try {
      await sheetService.updateLetter({
        ...letter,
        status: 'Disetujui',
        reviewNote: '',
        reviewedBy: profile.appUser?.name || profile.appUser?.username || profile.role,
        reviewedAt: new Date().toISOString().split('T')[0],
      });
      fetchData();
    } catch (error) {
      console.error('Error approving letter:', error);
    }
  };

  const confirmReject = async () => {
    if (!rejectingLetter) return;
    if (!rejectReason.trim()) {
      alert('Mohon isi alasan penolakan.');
      return;
    }
    try {
      await sheetService.updateLetter({
        ...rejectingLetter,
        status: 'Ditolak',
        reviewNote: rejectReason.trim(),
        reviewedBy: profile.appUser?.name || profile.appUser?.username || profile.role,
        reviewedAt: new Date().toISOString().split('T')[0],
      });
      setRejectingLetter(null);
      setRejectReason('');
      fetchData();
    } catch (error) {
      console.error('Error rejecting letter:', error);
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
          {isStaff && canApproval && view !== 'approval' && pendingLetters.length > 0 && (
            <button
              onClick={() => setView('approval')}
              className="flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-700 border border-amber-200 rounded-xl text-sm font-bold hover:bg-amber-100 transition-all"
            >
              <History className="w-4 h-4" />
              {pendingLetters.length} Menunggu Persetujuan
            </button>
          )}
          {view === 'preview' && (
            <>
              {isStaff && (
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
                Ajukan Permohonan
              </button>
              <button
                onClick={handlePrint}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 transition-all shadow-md shadow-emerald-600/20"
              >
                <Printer className="w-4 h-4" />
                Cetak
              </button>
              <button
                onClick={handleExportPdf}
                disabled={isExportingPdf}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition-all shadow-md shadow-blue-600/20 disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                {isExportingPdf ? 'Membuat PDF...' : 'Unduh PDF'}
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
                  value={selectedTemplateId}
                  onChange={(e) => {
                    const template = templates.find(t => t.id === e.target.value);
                    setSelectedTemplateId(e.target.value);
                    setNewLetter(prev => ({ ...prev, type: template?.nama || '' }));
                    setExtraFieldData({});
                  }}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                >
                  {activeTemplates.length === 0 && <option value="">Belum ada template surat aktif</option>}
                  {activeTemplates.map(template => (
                    <option key={template.id} value={template.id}>{template.nama}</option>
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

              {selectedTemplate && selectedTemplate.fields.length > 0 && (
                <div className="space-y-4 p-4 bg-emerald-50/50 border border-emerald-100 rounded-xl">
                  <p className="text-xs font-bold text-emerald-700 uppercase">Data Tambahan untuk {selectedTemplate.nama}</p>
                  {selectedTemplate.fields.map(field => (
                    <div key={field.key} className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">
                        {field.label}{field.required && <span className="text-rose-500"> *</span>}
                      </label>
                      {field.type === 'textarea' ? (
                        <textarea
                          value={extraFieldData[field.key] || ''}
                          onChange={(e) => setExtraFieldData(prev => ({ ...prev, [field.key]: e.target.value }))}
                          rows={3}
                          className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all resize-none"
                        />
                      ) : field.type === 'select' ? (
                        <select
                          value={extraFieldData[field.key] || ''}
                          onChange={(e) => setExtraFieldData(prev => ({ ...prev, [field.key]: e.target.value }))}
                          className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                        >
                          <option value="">Pilih</option>
                          {(field.options || []).map(opt => <option key={opt} value={opt}>{opt}</option>)}
                        </select>
                      ) : (
                        <input
                          type={field.type === 'date' ? 'date' : field.type === 'number' ? 'number' : 'text'}
                          value={extraFieldData[field.key] || ''}
                          onChange={(e) => setExtraFieldData(prev => ({ ...prev, [field.key]: e.target.value }))}
                          className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}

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
              template={selectedTemplate}
              fieldData={extraFieldData}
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
                  {historyTypeOptions.map(t => <option key={t} value={t}>{t}</option>)}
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
                    <th className="px-6 py-3 text-center">Aksi</th>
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
                          <td className="px-6 py-4 text-center">
                            <button
                              onClick={() => setViewingLetter(letter)}
                              className="p-1 text-slate-400 hover:text-emerald-600 transition-colors"
                              title="Lihat surat"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ));
                    }

                    return (
                      <tr>
                        <td colSpan={7} className="px-6 py-8 text-center text-slate-500 text-sm">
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

      {view === 'approval' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="flex items-center gap-3">
            <History className="w-6 h-6 text-amber-500" />
            <div>
              <h2 className="text-xl font-bold text-slate-900">Persetujuan Surat</h2>
              <p className="text-sm text-slate-500">{pendingLetters.length} permohonan menunggu persetujuan Anda.</p>
            </div>
          </div>

          {pendingLetters.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-12 text-center text-sm text-slate-500">
              Tidak ada permohonan yang menunggu persetujuan saat ini.
            </div>
          ) : (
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
                      <th className="px-6 py-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pendingLetters.map((letter) => (
                      <tr key={letter.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 text-xs font-mono text-slate-500">{letter.referenceNumber}</td>
                        <td className="px-6 py-4 text-sm text-slate-900">{letter.date}</td>
                        <td className="px-6 py-4 text-sm font-medium text-slate-900">{letter.residentName}</td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                            {letter.type}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-500 italic max-w-xs truncate">{letter.notes || '-'}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => setViewingLetter(letter)}
                              title="Lihat surat"
                              className="p-1.5 text-slate-400 hover:text-slate-700 transition-colors"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleApprove(letter)}
                              className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition-all"
                            >
                              Setujui
                            </button>
                            <button
                              onClick={() => { setRejectingLetter(letter); setRejectReason(''); }}
                              className="px-3 py-1.5 bg-white border border-rose-200 text-rose-600 rounded-lg text-xs font-bold hover:bg-rose-50 transition-all"
                            >
                              Tolak
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {rejectingLetter && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setRejectingLetter(null)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-slate-900 mb-1">Tolak Permohonan</h3>
            <p className="text-xs text-slate-400 mb-4">{rejectingLetter.type} · {rejectingLetter.residentName}</p>
            <label className="text-xs font-bold text-slate-500 uppercase block mb-1">Alasan Penolakan</label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              placeholder="Contoh: Data KTP belum sesuai, mohon lengkapi kembali."
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all resize-none"
              autoFocus
            />
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => setRejectingLetter(null)}
                className="flex-1 py-2.5 bg-slate-100 text-slate-600 rounded-xl font-bold text-sm hover:bg-slate-200 transition-all"
              >
                Batal
              </button>
              <button
                onClick={confirmReject}
                className="flex-1 py-2.5 bg-rose-600 text-white rounded-xl font-bold text-sm hover:bg-rose-700 transition-all"
              >
                Tolak Permohonan
              </button>
            </div>
          </div>
        </div>
      )}

      {viewingLetter && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setViewingLetter(null)}>
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="font-bold text-slate-900">{viewingLetter.type}</h3>
                <p className="text-xs text-slate-400 font-mono">{viewingLetter.referenceNumber} · {viewingLetter.residentName}</p>
              </div>
              <button onClick={() => setViewingLetter(null)} className="p-1.5 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-center gap-2 mb-4">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                viewingLetter.status === 'Disetujui' ? 'bg-emerald-50 text-emerald-700' :
                viewingLetter.status === 'Pending' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'
              }`}>
                {viewingLetter.status}
              </span>
              {viewingLetter.reviewedBy && (
                <span className="text-[11px] text-slate-400">
                  oleh {viewingLetter.reviewedBy}{viewingLetter.reviewedAt ? ` · ${viewingLetter.reviewedAt}` : ''}
                </span>
              )}
            </div>
            {viewingLetter.status === 'Ditolak' && viewingLetter.reviewNote && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-700">
                <span className="font-bold">Alasan penolakan: </span>{viewingLetter.reviewNote}
              </div>
            )}
            {viewingLetter.renderedBody ? (
              <div
                className="text-sm leading-relaxed border-t border-slate-100 pt-4"
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(viewingLetter.renderedBody) }}
              />
            ) : (
              <p className="text-sm text-slate-500 italic border-t border-slate-100 pt-4">
                Surat ini dibuat sebelum fitur template dinamis aktif, sehingga tidak ada salinan isi surat yang tersimpan.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default LetterManagementPage;
