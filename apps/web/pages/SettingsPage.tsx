import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useProfile } from '../context/ProfileContext';
import AdminPasswordModal from '../components/AdminPasswordModal';
import { useAdminConfirm } from '../hooks/useAdminConfirm';
import { sheetService } from '../services/sheetService';
import { AiConfig, AiModelOption } from '../types';
import { Sparkles, Key, Eye, EyeOff, CheckCircle2, AlertCircle, Loader2, Cpu, User, Database, Lock, Zap, Shield, Check, Package, Layers, MapPin, Building2, Compass, Globe } from 'lucide-react';
import { PERMISSION_REGISTRY, isMenuAllowedByPlan, PLAN_NAMES, PlanCode } from '../utils/rbacPermissions';
import { BackupSettingsSection } from '../components/BackupSettingsSection';
import { LocationPickerMap } from '../components/LocationPickerMap';

const SettingsPage: React.FC = () => {
  const { profile, updateProfile } = useProfile();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'profil';
  const tenantPlanCode = profile.tenantPlanCode || 'starter';
  const tenantPlanMenuKeys = profile.tenantPlanMenuKeys || [];

  const {
    isAdminPasswordModalOpen,
    confirmAdmin,
    onConfirm,
    onClose
  } = useAdminConfirm();
  const [formData, setFormData] = useState({
    name: profile.name,
    email: profile.email,
    phone: profile.phone,
    systemName: profile.systemName || 'Premium System',
    perumahan: profile.perumahan || 'Perum. Puri Nirwana Residence',
    rt: profile.rt || '011',
    rw: profile.rw || '008',
    kelurahan: profile.kelurahan || 'Sukatani',
    kecamatan: profile.kecamatan || 'Karang Bahagia',
    kota: profile.kota || 'Kabupaten Bekasi',
    provinsi: profile.provinsi || 'Jawa Barat',
    latitude: profile.latitude ?? -6.229722,
    longitude: profile.longitude ?? 106.860556,
    gangs: profile.gangs || [],
    sopLink: profile.sopLink || 'https://drive.google.com/file/d/1zlzSKfGmtsCdoTD2EdqJEsU_9x63p-yn/view?usp=drive_link'
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [passwords, setPasswords] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // AI Configuration State
  const [aiConfig, setAiConfig] = useState<AiConfig>({
    provider: 'Gemini',
    apiKey: '',
    model: 'gemini-2.5-flash',
    isEnabled: true,
  });
  const [aiModels, setAiModels] = useState<AiModelOption[]>([
    { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash (Rekomendasi - Cepat & Akurat)' },
    { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro (Kualitas Tinggi & Reasoning)' },
    { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash' },
    { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash' },
    { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro' },
    { id: 'gemini-3-flash-preview', name: 'Gemini 3 Flash (Preview)' },
  ]);
  const [loadingAi, setLoadingAi] = useState(false);
  const [savingAi, setSavingAi] = useState(false);
  const [testingAi, setTestingAi] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [aiMessage, setAiMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    const loadAiSettings = async () => {
      setLoadingAi(true);
      try {
        const [config, models] = await Promise.all([
          sheetService.getAiConfig(),
          sheetService.getAiModels().catch(() => [])
        ]);
        if (config) setAiConfig(config);
        if (models && models.length > 0) setAiModels(models);
      } catch (err) {
        console.error('Gagal mengambil pengaturan AI', err);
      } finally {
        setLoadingAi(false);
      }
    };
    loadAiSettings();
  }, []);

  useEffect(() => {
    const loadTenantProfile = async () => {
      try {
        const tenantData = await sheetService.getTenantProfile();
        if (tenantData) {
          setFormData((prev) => ({
            ...prev,
            name: tenantData.ownerName || prev.name,
            email: tenantData.ownerEmail || prev.email,
            phone: tenantData.ownerPhone || prev.phone,
            systemName: tenantData.name || prev.systemName,
            perumahan: tenantData.perumahan || prev.perumahan,
            rt: tenantData.rt || prev.rt,
            rw: tenantData.rw || prev.rw,
            kelurahan: tenantData.kelurahan || prev.kelurahan,
            kecamatan: tenantData.kecamatan || prev.kecamatan,
            kota: tenantData.kota || prev.kota,
            provinsi: tenantData.provinsi || prev.provinsi,
            latitude: tenantData.latitude !== null && tenantData.latitude !== undefined ? tenantData.latitude : prev.latitude,
            longitude: tenantData.longitude !== null && tenantData.longitude !== undefined ? tenantData.longitude : prev.longitude,
          }));
        }
      } catch (err) {
        // Fallback to local profile
      }
    };
    loadTenantProfile();
  }, []);

  const handleSaveAiConfig = async () => {
    setSavingAi(true);
    setAiMessage(null);
    try {
      const updated = await sheetService.saveAiConfig(aiConfig);
      setAiConfig(updated);
      setAiMessage({ type: 'success', text: 'Pengaturan Gemini AI berhasil disimpan!' });
      setTimeout(() => setAiMessage(null), 4000);
    } catch (err: any) {
      setAiMessage({ type: 'error', text: err.message || 'Gagal menyimpan pengaturan AI' });
    } finally {
      setSavingAi(false);
    }
  };

  const handleTestAiConfig = async () => {
    setTestingAi(true);
    setAiMessage(null);
    try {
      const res = await sheetService.testAiConfig({
        apiKey: aiConfig.apiKey,
        model: aiConfig.model,
      });
      if (res.success) {
        setAiMessage({ type: 'success', text: res.message || 'Koneksi API Key Gemini berhasil!' });
      } else {
        setAiMessage({ type: 'error', text: 'Tes API Key gagal.' });
      }
    } catch (err: any) {
      setAiMessage({ type: 'error', text: err.message || 'Tes koneksi API Key Gemini gagal.' });
    } finally {
      setTestingAi(false);
    }
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Simulation: Check if old password is correct (let's assume 'admin123' is the current one for demo)
    if (passwords.oldPassword !== 'admin123') {
      setMessage({ type: 'error', text: 'Kata sandi lama tidak sesuai.' });
      return;
    }

    if (passwords.newPassword !== passwords.confirmPassword) {
      setMessage({ type: 'error', text: 'Konfirmasi kata sandi baru tidak cocok.' });
      return;
    }

    if (passwords.newPassword.length < 6) {
      setMessage({ type: 'error', text: 'Kata sandi baru minimal 6 karakter.' });
      return;
    }

    // Success simulation
    setMessage({ type: 'success', text: 'Kata sandi berhasil diperbarui!' });
    setPasswords({ oldPassword: '', newPassword: '', confirmPassword: '' });
    
    setTimeout(() => setMessage(null), 3000);
  };

  const handleProfileSave = async () => {
    setSavingProfile(true);
    setMessage(null);
    try {
      await sheetService.saveTenantProfile({
        name: formData.systemName,
        perumahan: formData.perumahan,
        rt: formData.rt,
        rw: formData.rw,
        kelurahan: formData.kelurahan,
        kecamatan: formData.kecamatan,
        kota: formData.kota,
        provinsi: formData.provinsi,
        latitude: formData.latitude,
        longitude: formData.longitude,
        ownerName: formData.name,
        ownerEmail: formData.email,
        ownerPhone: formData.phone,
      });
      updateProfile(formData);
      sheetService.addActivityLog('UPDATE_PROFILE', 'Pengaturan', `Memperbarui profil & titik lokasi ${formData.perumahan}`, profile.name);
      setMessage({ type: 'success', text: 'Profil, alamat lengkap, dan titik koordinat peta berhasil disimpan!' });
    } catch (err: any) {
      updateProfile(formData);
      setMessage({ type: 'success', text: 'Profil & titik koordinat disimpan secara lokal!' });
    } finally {
      setSavingProfile(false);
      setTimeout(() => setMessage(null), 4000);
    }
  };

  const handleAddGang = () => {
    const newGang = prompt('Masukkan nama gang baru:');
    if (newGang && !formData.gangs.includes(newGang)) {
      const updatedGangs = [...formData.gangs, newGang];
      setFormData({ ...formData, gangs: updatedGangs });
      updateProfile({ gangs: updatedGangs });
    }
  };

  const handleRemoveGang = (gang: string) => {
    confirmAdmin(() => {
      const updatedGangs = formData.gangs.filter(g => g !== gang);
      setFormData({ ...formData, gangs: updatedGangs });
      updateProfile({ gangs: updatedGangs });
    });
  };

  // Group permissions for Paket tab view
  const categories = Array.from(new Set(Object.values(PERMISSION_REGISTRY).map(p => p.category)));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pengaturan</h1>
        <p className="text-slate-500 text-sm">Kelola preferensi aplikasi, paket langganan tenant, integrasi AI, ekspor/impor data, dan keamanan akun.</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex overflow-x-auto gap-2 border-b border-slate-200/80 pb-3">
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'profil' })}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'profil'
              ? 'bg-slate-900 text-white shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <User className="w-4 h-4" />
          Profil & Sistem
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'paket' })}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'paket'
              ? 'bg-slate-900 text-white shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <Zap className="w-4 h-4 text-amber-400" />
          Paket & Fitur Tenant
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'ai' })}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'ai'
              ? 'bg-slate-900 text-white shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-400" />
          Integrasi AI
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'backup' })}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'backup'
              ? 'bg-slate-900 text-white shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <Database className="w-4 h-4 text-blue-400" />
          Backup & Import/Export
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'keamanan' })}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'keamanan'
              ? 'bg-slate-900 text-white shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <Lock className="w-4 h-4" />
          Keamanan & Password
        </button>
      </div>

      {activeTab === 'profil' && (
        <div className="space-y-6">
          {/* 1. Profil Pengguna / Penanggung Jawab */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-slate-100 text-slate-700 rounded-xl">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Profil Penanggung Jawab / Admin</h3>
                  <p className="text-xs text-slate-500">Informasi akun pengelola dan kontak utama komunitas RT.</p>
                </div>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              {message && (
                <div className={`p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                  message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}>
                  {message.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                  {message.text}
                </div>
              )}

              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-slate-200 rounded-full overflow-hidden border-2 border-white shadow-md shrink-0">
                  <img src={profile.photo} alt="Admin" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-base">{profile.name}</h4>
                  <p className="text-xs text-slate-500">{profile.email}</p>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 uppercase tracking-wider">
                    {profile.role}
                  </span>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase">Nama Lengkap Admin</label>
                  <input 
                    type="text" 
                    value={formData.name} 
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-amber-500 bg-white text-slate-900 transition-colors" 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase">Email Kontak</label>
                  <input 
                    type="email" 
                    value={formData.email} 
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-amber-500 bg-white text-slate-900 transition-colors" 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase">No. WhatsApp / HP</label>
                  <input 
                    type="tel" 
                    value={formData.phone} 
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-amber-500 bg-white text-slate-900 transition-colors" 
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 2. Alamat Lengkap & Wilayah Administrasi RT/RW */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Alamat Lengkap & Wilayah Administrasi</h3>
                  <p className="text-xs text-slate-500">Kelola identitas perumahan, RT/RW, kelurahan, kecamatan, hingga provinsi.</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-bold text-slate-600 uppercase">Nama Sistem (Teks Sidebar)</label>
                  <input 
                    type="text" 
                    value={formData.systemName} 
                    onChange={(e) => setFormData({...formData, systemName: e.target.value})}
                    placeholder="Contoh: E-Warga RT 011"
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-amber-500 bg-white text-slate-900 transition-colors" 
                  />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-bold text-slate-600 uppercase">Nama Perumahan / Komplek</label>
                  <input 
                    type="text" 
                    value={formData.perumahan} 
                    onChange={(e) => setFormData({...formData, perumahan: e.target.value})}
                    placeholder="Contoh: Perum. Puri Nirwana Residence"
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-amber-500 bg-white text-slate-900 transition-colors" 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase">Nomor RT</label>
                  <input 
                    type="text" 
                    value={formData.rt} 
                    onChange={(e) => setFormData({...formData, rt: e.target.value})}
                    placeholder="011"
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-amber-500 bg-white text-slate-900 transition-colors" 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase">Nomor RW</label>
                  <input 
                    type="text" 
                    value={formData.rw} 
                    onChange={(e) => setFormData({...formData, rw: e.target.value})}
                    placeholder="008"
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-amber-500 bg-white text-slate-900 transition-colors" 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase">Kelurahan / Desa</label>
                  <input 
                    type="text" 
                    value={formData.kelurahan} 
                    onChange={(e) => setFormData({...formData, kelurahan: e.target.value})}
                    placeholder="Contoh: Sukatani"
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-amber-500 bg-white text-slate-900 transition-colors" 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase">Kecamatan</label>
                  <input 
                    type="text" 
                    value={formData.kecamatan} 
                    onChange={(e) => setFormData({...formData, kecamatan: e.target.value})}
                    placeholder="Contoh: Karang Bahagia"
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-amber-500 bg-white text-slate-900 transition-colors" 
                  />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-bold text-slate-600 uppercase">Kabupaten / Kota</label>
                  <input 
                    type="text" 
                    value={formData.kota} 
                    onChange={(e) => setFormData({...formData, kota: e.target.value})}
                    placeholder="Contoh: Kabupaten Bekasi"
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-amber-500 bg-white text-slate-900 transition-colors" 
                  />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-bold text-slate-600 uppercase">Provinsi</label>
                  <input 
                    type="text" 
                    value={formData.provinsi} 
                    onChange={(e) => setFormData({...formData, provinsi: e.target.value})}
                    placeholder="Contoh: Jawa Barat"
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-amber-500 bg-white text-slate-900 transition-colors" 
                  />
                </div>
                <div className="space-y-1.5 md:col-span-4">
                  <label className="text-xs font-bold text-slate-600 uppercase">Link Google Drive (Dokumen SOP & Peraturan RT)</label>
                  <input 
                    type="url" 
                    value={formData.sopLink} 
                    onChange={(e) => setFormData({...formData, sopLink: e.target.value})}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-amber-500 bg-white text-slate-900 transition-colors" 
                    placeholder="https://drive.google.com/..."
                  />
                </div>
              </div>

              {/* Daftar Gang / Lorong */}
              <div className="border-t border-slate-100 pt-5 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Daftar Blok / Gang / Lorong</label>
                  <button 
                    type="button"
                    onClick={handleAddGang}
                    className="text-xs font-bold text-amber-600 hover:text-amber-700 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 rounded-xl border border-amber-200 transition-all"
                  >
                    + Tambah Gang Baru
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {formData.gangs.map((gang) => (
                    <div key={gang} className="group flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 hover:border-amber-300 transition-all">
                      <span>{gang}</span>
                      <button 
                        type="button"
                        onClick={() => handleRemoveGang(gang)}
                        className="text-slate-300 hover:text-rose-500 transition-colors"
                        title="Hapus Gang"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 3. Peta Interaktif & Titik Koordinat Kantor / Wilayah RT */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Titik Koordinat & Peta Lokasi Kantor RT</h3>
                  <p className="text-xs text-slate-500">Tentukan titik pusat kantor sekretariat atau area RT untuk integrasi Denah Matriks & Panic Button.</p>
                </div>
              </div>
            </div>

            <div className="p-6">
              <LocationPickerMap
                latitude={formData.latitude}
                longitude={formData.longitude}
                onChange={(lat, lng) => setFormData((prev) => ({ ...prev, latitude: lat, longitude: lng }))}
                addressHint={`${formData.perumahan || 'Puri Nirwana'}, ${formData.kelurahan || 'Sukatani'}, ${formData.kota || 'Bekasi'}`}
                label="Peta Penanda Lokasi (Klik atau Geser Pin Marker)"
                radiusMeters={200}
              />
            </div>
          </div>

          {/* Tombol Simpan Perubahan */}
          <div className="flex justify-end pt-2">
            <button 
              type="button"
              onClick={handleProfileSave}
              disabled={savingProfile}
              className="px-8 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold text-xs transition-all shadow-lg hover:shadow-xl flex items-center gap-2 disabled:opacity-50"
            >
              {savingProfile ? <Loader2 className="w-4 h-4 animate-spin text-amber-400" /> : <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
              {savingProfile ? 'Menyimpan...' : 'Simpan Profil & Lokasi Peta'}
            </button>
          </div>
        </div>
      )}

      {/* Paket & Fitur Tenant Tab */}
      {activeTab === 'paket' && (
        <div className="space-y-6">
          {/* Active Plan Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-amber-950 rounded-3xl p-6 md:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase tracking-widest">
                <Zap className="w-3.5 h-3.5 fill-amber-300" /> Paket Langganan Aktif
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                {PLAN_NAMES[tenantPlanCode] || tenantPlanCode}
              </h2>
              <p className="text-xs text-slate-300 max-w-xl">
                Komunitas <span className="text-white font-bold">{profile.perumahan} (RT {profile.rt} / RW {profile.rw})</span> terdaftar pada paket ini. Seluruh fitur di bawah ini diaktifkan secara otomatis.
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 text-right shrink-0">
              <div className="text-[10px] text-slate-300 font-medium">Status Langganan</div>
              <div className="text-sm font-bold text-emerald-400 flex items-center gap-1.5 justify-end">
                <CheckCircle2 className="w-4 h-4" /> Aktif & Terverifikasi
              </div>
              <div className="text-[10px] text-slate-400 mt-1">Kode RT: <span className="font-mono text-white">{profile.tenantSlug || 'puri-nirwana'}</span></div>
            </div>
          </div>

          {/* Feature Matrix per Category */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-amber-500" />
                  Matriks Ketersediaan Fitur per Paket
                </h3>
                <p className="text-xs text-slate-500">Status aktif modul sistem berdasarkan paket tenant yang dipilih.</p>
              </div>
            </div>
            <div className="p-6 space-y-6">
              {categories.map(cat => {
                const items = Object.values(PERMISSION_REGISTRY).filter(p => p.category === cat);
                return (
                  <div key={cat} className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                      {cat}
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {items.map(item => {
                        const isUnlocked = isMenuAllowedByPlan(item.key, tenantPlanMenuKeys);
                        return (
                          <div
                            key={item.key}
                            className={`p-3.5 rounded-2xl border transition-all ${
                              isUnlocked
                                ? 'bg-emerald-50/40 border-emerald-200/60'
                                : 'bg-slate-50 border-slate-200/80 opacity-60'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <span className="text-xs font-bold text-slate-900">{item.name}</span>
                              {isUnlocked ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 flex items-center gap-1 shrink-0">
                                  <Check className="w-3 h-3" /> Aktif
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 flex items-center gap-1 shrink-0">
                                  <Lock className="w-3 h-3" /> {item.minPlan.toUpperCase()}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 leading-normal">{item.description}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tier Packages Comparison Cards */}
          <div className="space-y-4">
            <h3 className="font-bold text-slate-900 text-lg">Pilihan Paket E-Warga Premium</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Starter */}
              <div className={`bg-white rounded-3xl p-6 border-2 transition-all flex flex-col justify-between ${tenantPlanCode === 'starter' ? 'border-amber-500 shadow-xl' : 'border-slate-200'}`}>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">Starter</span>
                    {tenantPlanCode === 'starter' && <span className="text-xs font-bold text-amber-600">Paket Saat Ini</span>}
                  </div>
                  <div>
                    <div className="text-2xl font-black text-slate-900">Rp 150.000 <span className="text-xs font-normal text-slate-500">/ thn</span></div>
                    <p className="text-xs text-slate-500 mt-1">Untuk komunitas RT kecil yang baru mulai digitalisasi.</p>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-600 border-t border-slate-100 pt-4">
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> Data Warga & Kartu Keluarga</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> Denah Matriks & Leaflet</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> Pembayaran & Tagihan Iuran</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> Kas RT & Pengumuman</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> Satpam Jaga & Buku Tamu</li>
                  </ul>
                </div>
              </div>

              {/* Premium */}
              <div className={`bg-white rounded-3xl p-6 border-2 transition-all flex flex-col justify-between relative ${tenantPlanCode === 'premium' ? 'border-amber-500 shadow-xl ring-2 ring-amber-500/20' : 'border-slate-200'}`}>
                <div className="absolute -top-3 right-6 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-900 text-[10px] font-black uppercase px-3 py-0.5 rounded-full tracking-wider shadow">
                  Paling Populer
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">Premium</span>
                    {tenantPlanCode === 'premium' && <span className="text-xs font-bold text-amber-600">Paket Saat Ini</span>}
                  </div>
                  <div>
                    <div className="text-2xl font-black text-slate-900">Rp 350.000 <span className="text-xs font-normal text-slate-500">/ thn</span></div>
                    <p className="text-xs text-slate-500 mt-1">Paket lengkap mencakup WhatsApp & Persuratan Digital.</p>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-600 border-t border-slate-100 pt-4">
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> Semua fitur Starter</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> <strong>WhatsApp Broadcast & Gateway</strong></li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> <strong>Pengajuan & Template Surat Digital</strong></li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> <strong>Bank Sampah & Aset RT</strong></li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> <strong>Panic Alert / Tombol Darurat</strong></li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> Kas Gang & Dana Sosial</li>
                  </ul>
                </div>
              </div>

              {/* Bisnis */}
              <div className={`bg-white rounded-3xl p-6 border-2 transition-all flex flex-col justify-between ${tenantPlanCode === 'bisnis' ? 'border-amber-500 shadow-xl' : 'border-slate-200'}`}>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800">Bisnis</span>
                    {tenantPlanCode === 'bisnis' && <span className="text-xs font-bold text-amber-600">Paket Saat Ini</span>}
                  </div>
                  <div>
                    <div className="text-2xl font-black text-slate-900">Rp 750.000 <span className="text-xs font-normal text-slate-500">/ thn</span></div>
                    <p className="text-xs text-slate-500 mt-1">Untuk komplek besar, multi-cluster, atau pengelola profesional.</p>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-600 border-t border-slate-100 pt-4">
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> Semua fitur Premium</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> <strong>Cetak Laporan Resmi (PDF/Excel)</strong></li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> <strong>Audit Log & System Activity</strong></li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> Kapasitas KK tanpa batas</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> SLA & Prioritas Support 99.9%</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Integrasi Gemini AI Tab */}
      {activeTab === 'ai' && (
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Integrasi Artificial Intelligence (Gemini AI)</h3>
              <p className="text-xs text-slate-500">Kelola API Key & pilihan model AI per tenant untuk fitur OCR KTP/KK dan generator pengumuman.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {aiConfig.apiKey ? (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                API Key Tenant Terpasang
              </span>
            ) : aiConfig.isGlobalFallback ? (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                <AlertCircle className="w-3.5 h-3.5 mr-1" />
                Fallback System Global
              </span>
            ) : (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                Belum Dikonfigurasi
              </span>
            )}
          </div>
        </div>

        <div className="p-6 space-y-6">
          {aiMessage && (
            <div className={`p-4 rounded-xl text-sm font-medium flex items-center justify-between ${aiMessage.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' : 'bg-rose-50 border border-rose-200 text-rose-800'}`}>
              <div className="flex items-center gap-2">
                {aiMessage.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" /> : <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />}
                <span>{aiMessage.text}</span>
              </div>
            </div>
          )}

          {/* Toggle Aktifkan AI */}
          <div className="flex items-center justify-between p-4 bg-slate-50 border border-slate-100 rounded-xl">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Aktifkan Layanan AI (OCR & Auto Text)</h4>
              <p className="text-xs text-slate-500">Nonaktifkan jika tidak ingin warga/petugas menggunakan fitur AI di tenant ini.</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                checked={aiConfig.isEnabled} 
                onChange={(e) => setAiConfig({ ...aiConfig, isEnabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Pilihan Model AI */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-slate-400" />
                Pilih Model Gemini AI
              </label>
              <select
                value={aiConfig.model}
                onChange={(e) => setAiConfig({ ...aiConfig, model: e.target.value })}
                className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 bg-white text-slate-900 font-medium"
              >
                {aiModels.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400">
                Dipakai untuk pemrosesan OCR KTP/KK serta pembuatan pengumuman otomatis.
              </p>
            </div>

            {/* Input API Key Gemini */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                <Key className="w-4 h-4 text-slate-400" />
                Gemini API Key (Khusus Tenant)
              </label>
              <div className="relative">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={aiConfig.apiKey}
                  onChange={(e) => setAiConfig({ ...aiConfig, apiKey: e.target.value })}
                  placeholder={aiConfig.isGlobalFallback ? 'Menggunakan Key Server Global (Isi untuk override)' : 'AIzaSy...'}
                  className="w-full pl-4 pr-11 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 bg-white text-slate-900 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[11px] text-slate-400 flex items-center justify-between">
                <span>Dapatkan API Key gratis di <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-amber-600 font-medium hover:underline">Google AI Studio</a></span>
              </p>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={handleTestAiConfig}
              disabled={testingAi || loadingAi}
              className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl font-semibold text-sm hover:bg-slate-50 transition-all disabled:opacity-50 inline-flex items-center gap-2"
            >
              {testingAi ? <Loader2 className="w-4 h-4 animate-spin text-amber-500" /> : <Sparkles className="w-4 h-4 text-amber-500" />}
              Uji Koneksi API Key
            </button>
            <button
              type="button"
              onClick={handleSaveAiConfig}
              disabled={savingAi || loadingAi}
              className="px-6 py-2 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all disabled:opacity-50 inline-flex items-center gap-2"
            >
              {savingAi && <Loader2 className="w-4 h-4 animate-spin" />}
              Simpan Pengaturan AI
            </button>
          </div>
        </div>
      </div>
      )}

      {/* Backup & Import/Export Tab */}
      {activeTab === 'backup' && (
        <BackupSettingsSection />
      )}

      {/* Keamanan & Password Tab */}
      {activeTab === 'keamanan' && (
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h3 className="font-bold text-slate-900">Keamanan & Kata Sandi</h3>
        </div>
        <div className="p-6">
          <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
            {message && (
              <div className={`p-3 rounded-xl text-xs font-medium ${message.type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                {message.text}
              </div>
            )}
            
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase">Kata Sandi Lama</label>
              <input 
                type="password" 
                required
                value={passwords.oldPassword}
                onChange={(e) => setPasswords({...passwords, oldPassword: e.target.value})}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500" 
                placeholder="Masukkan kata sandi saat ini"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase">Kata Sandi Baru</label>
              <input 
                type="password" 
                required
                value={passwords.newPassword}
                onChange={(e) => setPasswords({...passwords, newPassword: e.target.value})}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500" 
                placeholder="Minimal 6 karakter"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase">Konfirmasi Kata Sandi Baru</label>
              <input 
                type="password" 
                required
                value={passwords.confirmPassword}
                onChange={(e) => setPasswords({...passwords, confirmPassword: e.target.value})}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500" 
                placeholder="Ulangi kata sandi baru"
              />
            </div>
            
            <div className="pt-2">
              <button type="submit" className="px-6 py-2 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-colors">
                Perbarui Kata Sandi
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

export default SettingsPage;
