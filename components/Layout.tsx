
import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ICONS, COLORS } from '../constants';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: ICONS.Dashboard },
    { name: 'Data Warga', path: '/warga', icon: ICONS.Users },
    { name: 'Iuran Warga', path: '/iuran', icon: ICONS.Wallet },
    { name: 'Kas RT', path: '/kas-rt', icon: ICONS.ChartBar },
    { name: 'Kas Gang', path: '/kas-gang', icon: ICONS.Bank },
    { name: 'Bank Sampah', path: '/bank-sampah', icon: ICONS.Recycle },
    { name: 'Jadwal Sampah', path: '/sampah', icon: ICONS.Trash },
    { name: 'Pengumuman', path: '/pengumuman', icon: ICONS.Bell },
    { name: 'Kegiatan', path: '/kegiatan', icon: ICONS.Calendar },
    { name: 'Kelola Surat', path: '/surat', icon: ICONS.DocumentText },
    { name: 'Cetak Laporan', path: '/laporan', icon: ICONS.Printer },
    { name: 'Pengaturan', path: '/pengaturan', icon: ICONS.Cog },
  ];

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
                <p className="text-xs text-slate-400 font-medium uppercase tracking-widest">Premium System</p>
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
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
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

          <div className="flex items-center gap-4">
            <div className="hidden sm:block">
              <h2 className="text-sm font-semibold text-slate-900">Admin RW 04</h2>
              <p className="text-xs text-slate-500">Kelurahan Sukatani</p>
            </div>
            <img src="https://picsum.photos/seed/admin/100/100" className="w-10 h-10 rounded-full border-2 border-slate-100 shadow-sm" alt="Admin" />
          </div>
        </header>

        {/* Scrollable Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          {children}
        </div>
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
