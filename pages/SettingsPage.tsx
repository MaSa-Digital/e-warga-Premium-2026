import React, { useState, useEffect } from 'react';

const SettingsPage: React.FC = () => {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark' || 
           (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Pengaturan</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm">Kelola preferensi aplikasi dan akun pengguna.</p>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 dark:border-slate-700">
          <h3 className="font-bold text-slate-900 dark:text-white">Profil Pengguna</h3>
        </div>
        <div className="p-6 space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <img src="https://picsum.photos/seed/admin/200/200" alt="Admin" className="w-full h-full object-cover" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white">Admin RT011</h4>
              <p className="text-sm text-slate-500 dark:text-slate-400">rtsebelaspnr@gmail.com</p>
              <button className="text-sm text-amber-600 font-medium hover:underline mt-1">Ubah Foto</button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Nama Lengkap</label>
              <input type="text" defaultValue="Admin RT011" className="w-full px-4 py-2 border border-slate-200 dark:border-slate-600 rounded-xl text-sm outline-none focus:border-amber-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-white" />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Email</label>
              <input type="email" defaultValue="rtsebelaspnr@gmail.com" className="w-full px-4 py-2 border border-slate-200 dark:border-slate-600 rounded-xl text-sm outline-none focus:border-amber-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-white" />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">No. Telepon</label>
              <input type="tel" defaultValue="6287883707484" className="w-full px-4 py-2 border border-slate-200 dark:border-slate-600 rounded-xl text-sm outline-none focus:border-amber-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-white" />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Peran</label>
              <input type="text" defaultValue="Administrator" disabled className="w-full px-4 py-2 border border-slate-200 dark:border-slate-600 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400" />
            </div>
          </div>
          
          <div className="pt-4 flex justify-end">
            <button className="px-6 py-2 bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-900 rounded-xl font-bold text-sm hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors">
              Simpan Perubahan
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 dark:border-slate-700">
          <h3 className="font-bold text-slate-900 dark:text-white">Preferensi Aplikasi</h3>
        </div>
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between py-2">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">Mode Gelap</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">Aktifkan tampilan gelap untuk kenyamanan mata.</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                className="sr-only peer" 
                checked={isDarkMode}
                onChange={() => setIsDarkMode(!isDarkMode)}
              />
              <div className="w-11 h-6 bg-slate-200 dark:bg-slate-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-amber-300 dark:peer-focus:ring-amber-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
