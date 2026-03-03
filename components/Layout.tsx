
import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ICONS, COLORS } from '../constants';
import { useProfile } from '../context/ProfileContext';
import { Heart } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState(false);
  const [expandedMenu, setExpandedMenu] = useState<string | null>(null);
  const location = useLocation();
  const { profile, loginAsAdmin, logout } = useProfile();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: ICONS.Dashboard, roles: ['admin', 'warga'] },
    { 
      name: 'Data Warga', 
      path: '/warga', 
      icon: ICONS.Users, 
      roles: ['admin', 'warga'],
      subItems: [
        { name: 'Semua Warga', path: '/warga' },
        { name: 'Pindah', path: '/warga?filter=pindah' },
        { name: 'Meninggal', path: '/warga?filter=meninggal' },
        { name: 'Janda & Duda', path: '/warga?filter=janda-duda' }
      ]
    },
    { name: 'Iuran Warga', path: '/iuran', icon: ICONS.Wallet, roles: ['admin', 'warga'] },
    { name: 'Kas RT', path: '/kas-rt', icon: ICONS.ChartBar, roles: ['admin', 'warga'] },
    { name: 'Kas Gang', path: '/kas-gang', icon: ICONS.Bank, roles: ['admin', 'warga'] },
    { name: 'Bank Sampah', path: '/bank-sampah', icon: ICONS.Recycle, roles: ['admin', 'warga'] },
    { name: 'Jadwal Sampah', path: '/sampah', icon: ICONS.Trash, roles: ['admin'] },
    { name: 'Grafik Laporan', path: '/grafik-laporan', icon: ICONS.ChartBar, roles: ['admin', 'warga'] },
    { name: 'Pengumuman', path: '/pengumuman', icon: ICONS.Bell, roles: ['admin'] },
    { name: 'Kegiatan', path: '/kegiatan', icon: ICONS.Calendar, roles: ['admin'] },
    { name: 'Kelola Surat', path: '/surat', icon: ICONS.DocumentText, roles: ['admin', 'warga'] },
    { name: 'Kotak Saran', path: '/saran', icon: ICONS.Mail, roles: ['admin', 'warga'] },
    { name: 'Struktur Organisasi', path: '/organisasi', icon: ICONS.Hierarchy, roles: ['admin', 'warga'] },
    { name: 'Cetak Laporan', path: '/laporan', icon: ICONS.Printer, roles: ['admin'] },
    { name: 'Pengaturan', path: '/pengaturan', icon: ICONS.Cog, roles: ['admin'] },
  ];

  const filteredNavItems = navItems.filter(item => item.roles.includes(profile.role));

  const toggleSubMenu = (name: string) => {
    if (expandedMenu === name) {
      setExpandedMenu(null);
    } else {
      setExpandedMenu(name);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginAsAdmin(password)) {
      setIsLoginModalOpen(false);
      setPassword('');
      setLoginError(false);
    } else {
      setLoginError(true);
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden" 
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex flex-col h-full">
          <div className="p-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center font-bold text-slate-900">EW</div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">E-Warga</h1>
                <p className="text-xs text-slate-400 font-medium uppercase tracking-widest">{profile.systemName}</p>
              </div>
            </div>
            <button 
              onClick={() => setIsSidebarOpen(false)}
              className="lg:hidden p-1 text-slate-400 hover:text-white transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <nav className="flex-1 px-4 space-y-1 mt-4 overflow-y-auto custom-scrollbar">
            {filteredNavItems.map((item) => {
              // Check if any subItem is active
              const isSubActive = item.subItems?.some(sub => 
                location.pathname + location.search === sub.path || 
                (sub.path === '/warga' && location.pathname === '/warga' && !location.search)
              );
              const isActive = location.pathname === item.path && !item.subItems;
              const isExpanded = expandedMenu === item.name || (expandedMenu === null && isSubActive);

              if (item.subItems) {
                return (
                  <div key={item.name}>
                    <button
                      onClick={() => toggleSubMenu(item.name)}
                      className={`
                        w-full flex items-center justify-between px-4 py-2.5 rounded-xl transition-all duration-200
                        ${isSubActive || isExpanded
                          ? 'bg-slate-800 text-white' 
                          : 'text-slate-400 hover:bg-slate-800 hover:text-white'}
                      `}
                    >
                      <div className="flex items-center gap-3">
                        <item.icon />
                        <span className="text-sm">{item.name}</span>
                      </div>
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} 
                        fill="none" 
                        viewBox="0 0 24 24" 
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    
                    {isExpanded && (
                      <div className="mt-1 ml-4 pl-4 border-l border-slate-700 space-y-1">
                        {item.subItems.map((sub) => {
                          const isSubItemActive = location.pathname + location.search === sub.path || 
                            (sub.path === '/warga' && location.pathname === '/warga' && !location.search);
                          
                          return (
                            <Link
                              key={sub.path}
                              to={sub.path}
                              onClick={() => setIsSidebarOpen(false)}
                              className={`
                                block px-4 py-2 rounded-lg text-sm transition-all duration-200
                                ${isSubItemActive 
                                  ? 'text-amber-500 font-semibold bg-slate-800' 
                                  : 'text-slate-400 hover:text-white hover:bg-slate-800'}
                              `}
                            >
                              {sub.name}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsSidebarOpen(false)}
                  className={`
                    flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200
                    ${isActive 
                      ? 'bg-amber-500 text-slate-900 font-semibold shadow-lg shadow-amber-500/20' 
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'}
                  `}
                >
                  <item.icon />
                  <span className="text-sm">{item.name}</span>
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-800">
            <div className="bg-slate-800/50 rounded-xl p-4">
              <p className="text-xs text-slate-400 font-medium mb-1">Status Sistem</p>
              <div className="flex items-center gap-2 text-xs text-emerald-400">
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                Terhubung ke Cloud
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-6 sticky top-0 z-30">
          <button 
            className="lg:hidden p-2 hover:bg-slate-100 rounded-lg text-slate-600"
            onClick={() => setIsSidebarOpen(true)}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
            </svg>
          </button>

          <div className="flex items-center gap-2 sm:gap-4">
            {profile.role === 'warga' ? (
              <button 
                onClick={() => setIsLoginModalOpen(true)}
                className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-amber-500 text-slate-900 rounded-xl text-[10px] sm:text-xs font-bold hover:bg-amber-400 transition-all shadow-sm"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 sm:w-4 sm:h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                </svg>
                <span className="hidden xs:inline">Login Admin</span>
                <span className="xs:hidden">Admin</span>
              </button>
            ) : (
              <button 
                onClick={logout}
                className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-rose-500 text-white rounded-xl text-[10px] sm:text-xs font-bold hover:bg-rose-600 transition-all shadow-sm"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 sm:w-4 sm:h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span className="hidden xs:inline">Logout</span>
                <span className="xs:hidden">Keluar</span>
              </button>
            )}
            <div className="text-right">
              <h2 className="text-[10px] sm:text-sm font-semibold text-slate-900 truncate max-w-[80px] sm:max-w-none">{profile.perumahan}</h2>
              <p className="text-[8px] sm:text-xs text-slate-500">RT {profile.rt} / RW {profile.rw}</p>
            </div>
            <div className="h-8 w-px bg-slate-200 mx-1 sm:mx-2"></div>
            <div className="hidden xs:block text-right">
              <h2 className="text-[10px] sm:text-sm font-semibold text-slate-900">{profile.name}</h2>
              <p className="text-[8px] sm:text-xs text-slate-500">{profile.role}</p>
            </div>
            <img src={profile.photo} className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 border-slate-100 shadow-sm object-cover" alt="Profile" />
          </div>
        </header>

        {/* Scrollable Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          {children}
        </div>

        {/* Login Modal */}
        {isLoginModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-300">
              <div className="p-8">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">Login Admin</h3>
                    <p className="text-sm text-slate-500">Masukkan kata sandi untuk akses penuh.</p>
                  </div>
                  <button 
                    onClick={() => setIsLoginModalOpen(false)}
                    className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 transition-colors"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Kata Sandi</label>
                    <input 
                      type="password" 
                      required
                      autoFocus
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`w-full px-4 py-3 border rounded-2xl text-sm outline-none transition-all ${loginError ? 'border-rose-500 bg-rose-50' : 'border-slate-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10'}`}
                      placeholder="••••••••"
                    />
                    {loginError && <p className="text-xs text-rose-500 font-medium">Kata sandi salah. Silakan coba lagi.</p>}
                  </div>
                  <button 
                    type="submit"
                    className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold text-sm hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20 active:scale-[0.98]"
                  >
                    Masuk Sekarang
                  </button>
                  <p className="text-center text-xs text-slate-400">
                    Lupa kata sandi? Hubungi pengembang sistem.
                  </p>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #334155;
          border-radius: 10px;
        }
      `}</style>
    </div>
  );
};

export default Layout;
