import React, { useState } from 'react';
import { useProfile } from '../context/ProfileContext';
import AdminPasswordModal from '../components/AdminPasswordModal';
import { useAdminConfirm } from '../hooks/useAdminConfirm';

const SettingsPage: React.FC = () => {
  const { profile, updateProfile } = useProfile();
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
    gangs: profile.gangs || [],
    sopLink: profile.sopLink || 'https://drive.google.com/file/d/1zlzSKfGmtsCdoTD2EdqJEsU_9x63p-yn/view?usp=drive_link'
  });
  const [passwords, setPasswords] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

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

  const handleProfileSave = () => {
    updateProfile(formData);
    setMessage({ type: 'success', text: 'Profil berhasil diperbarui!' });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleAddGang = () => {
    const newGang = prompt('Masukkan nama gang baru:');
    if (newGang && !formData.gangs.includes(newGang)) {
      setFormData({ ...formData, gangs: [...formData.gangs, newGang] });
    }
  };

  const handleRemoveGang = (gang: string) => {
    confirmAdmin(() => {
      setFormData({ ...formData, gangs: formData.gangs.filter(g => g !== gang) });
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pengaturan</h1>
        <p className="text-slate-500 text-sm">Kelola preferensi aplikasi dan akun pengguna.</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h3 className="font-bold text-slate-900">Profil Pengguna</h3>
        </div>
        <div className="p-6 space-y-4">
          {message && message.text.includes('Profil') && (
            <div className={`p-3 rounded-xl text-xs font-medium ${message.type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
              {message.text}
            </div>
          )}
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-slate-200 rounded-full overflow-hidden">
              <img src={profile.photo} alt="Admin" className="w-full h-full object-cover" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900">{profile.name}</h4>
              <p className="text-sm text-slate-500">{profile.email}</p>
              <button className="text-sm text-amber-600 font-medium hover:underline mt-1">Ubah Foto</button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase">Nama Lengkap</label>
              <input 
                type="text" 
                value={formData.name} 
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 bg-white text-slate-900" 
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase">Email</label>
              <input 
                type="email" 
                value={formData.email} 
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 bg-white text-slate-900" 
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase">No. Telepon</label>
              <input 
                type="tel" 
                value={formData.phone} 
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 bg-white text-slate-900" 
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase">Peran</label>
              <input type="text" value={profile.role} disabled className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm bg-slate-50 text-slate-500" />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-6">
            <h4 className="font-bold text-slate-900 mb-4">Pengaturan Sistem</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Nama Sistem (Sidebar)</label>
                <input 
                  type="text" 
                  value={formData.systemName} 
                  onChange={(e) => setFormData({...formData, systemName: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 bg-white text-slate-900" 
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Nama Perumahan</label>
                <input 
                  type="text" 
                  value={formData.perumahan} 
                  onChange={(e) => setFormData({...formData, perumahan: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 bg-white text-slate-900" 
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">RT</label>
                <input 
                  type="text" 
                  value={formData.rt} 
                  onChange={(e) => setFormData({...formData, rt: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 bg-white text-slate-900" 
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">RW</label>
                <input 
                  type="text" 
                  value={formData.rw} 
                  onChange={(e) => setFormData({...formData, rw: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 bg-white text-slate-900" 
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Link Google Drive (Document SOP)</label>
                <input 
                  type="url" 
                  value={formData.sopLink} 
                  onChange={(e) => setFormData({...formData, sopLink: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 bg-white text-slate-900" 
                  placeholder="https://drive.google.com/..."
                />
              </div>
            </div>

            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Daftar Gang / Lorong</label>
                <button 
                  onClick={handleAddGang}
                  className="text-[10px] font-bold text-amber-600 hover:text-amber-700 uppercase tracking-widest"
                >
                  + Tambah Gang
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.gangs.map((gang) => (
                  <div key={gang} className="group flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-lg text-xs font-medium text-slate-700 hover:border-amber-200 transition-all">
                    {gang}
                    <button 
                      onClick={() => handleRemoveGang(gang)}
                      className="text-slate-300 hover:text-rose-500 transition-colors"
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
          
          <div className="pt-4 flex justify-end">
            <button 
              onClick={handleProfileSave}
              className="px-6 py-2 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-colors"
            >
              Simpan Perubahan
            </button>
          </div>
        </div>
      </div>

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
      <AdminPasswordModal 
        isOpen={isAdminPasswordModalOpen}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    </div>
  );
};

export default SettingsPage;
