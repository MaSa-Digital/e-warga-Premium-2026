
import React, { useState } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ICONS, COLORS, NAV_ITEMS } from '../constants';
import { useProfile } from '../context/ProfileContext';
import { sheetService } from '../services/sheetService';
import ChangePasswordModal from './ChangePasswordModal';
import PanicButton from './PanicButton';

import { canAccessMenu, PLAN_NAMES } from '../utils/rbacPermissions';
import { useMenuCatalog } from '../context/MenuCatalogContext';

const PANIC_MONITOR_ROLES = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'satpam'];

interface LayoutProps {
  children?: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [loginMethod, setLoginMethod] = useState<'password' | 'otp'>('password');
  const [otpStep, setOtpStep] = useState<1 | 2>(1);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [loginError, setLoginError] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState<string[]>(() => {
    const activeItem = NAV_ITEMS.find(item => 
      item.subItems?.some(sub => 
        window.location.pathname + window.location.search === sub.path || 
        (sub.path === '/app/warga' && window.location.pathname === '/app/warga' && !window.location.search)
      )
    );
    return activeItem ? [activeItem.name] : [];
  });
  const location = useLocation();
  const { profile, login, sendOTP, verifyOTP, register, logout } = useProfile();
  const { getName, getOrder, getCategory } = useMenuCatalog();
  const [activePanicCount, setActivePanicCount] = useState(0);

  const userRole = profile.role;
  const allowedMenus = profile.appUser?.allowedMenus || [];
  const tenantPlanCode = profile.tenantPlanCode || 'starter';
  const tenantPlanMenuKeys = profile.tenantPlanMenuKeys || [];

  React.useEffect(() => {
    if (!PANIC_MONITOR_ROLES.includes(profile.role) || !profile.isLoggedIn) return;
    let cancelled = false;
    const load = async () => {
      try {
        const rows = await sheetService.getPanicAlerts('active');
        if (!cancelled) setActivePanicCount(rows.length);
      } catch {
        // ignore polling errors
      }
    };
    load();
    const timer = window.setInterval(load, 15000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [profile.role, profile.isLoggedIn]);

  React.useEffect(() => {
    const activeItem = NAV_ITEMS.find(item => 
      item.subItems?.some(sub => 
        location.pathname + location.search === sub.path || 
        (sub.path === '/app/warga' && location.pathname === '/app/warga' && !location.search)
      )
    );
    if (activeItem) {
      setExpandedMenus(prev => prev.includes(activeItem.name) ? prev : [...prev, activeItem.name]);
    }
  }, [location.pathname, location.search]);

  const filteredNavItems = NAV_ITEMS.filter(item => {
    if (item.subItems) {
      const validSubs = item.subItems.filter(sub =>
        canAccessMenu((sub as any).key || item.key, userRole, allowedMenus, tenantPlanMenuKeys).allowed
      );
      return validSubs.length > 0;
    }
    return canAccessMenu(item.key, userRole, allowedMenus, tenantPlanMenuKeys).allowed;
  }).slice().sort((a, b) => getOrder(a.key) - getOrder(b.key));

  const toggleSubMenu = (name: string) => {
    setExpandedMenus(prev => 
      prev.includes(name) 
        ? prev.filter(n => n !== name) 
        : [...prev, name]
    );
  };

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setIsSendingOtp(true);
    
    const result = await sendOTP(profile.tenantSlug || 'puri-nirwana', phone);
    setIsSendingOtp(false);
    
    if (result.success) {
      setOtpStep(2);
      setStatusMessage({ type: 'success', text: 'Kode OTP telah dikirim ke WhatsApp Anda.' });
    } else {
      setStatusMessage({ type: 'error', text: result.message || 'Gagal mengirim OTP.' });
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    
    const result = await verifyOTP(profile.tenantSlug || 'puri-nirwana', phone, otpCode);
    if (result.success) {
      setPhone('');
      setOtpCode('');
      setOtpStep(1);
    } else {
      setStatusMessage({ type: 'error', text: result.message || 'Kode OTP salah.' });
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(false);
    setStatusMessage(null);
    
    const result = await login(profile.tenantSlug || 'puri-nirwana', username, password);
    if (result.success) {
      setUsername('');
      setPassword('');
    } else {
      setLoginError(true);
      setStatusMessage({ type: 'error', text: result.message || 'Login gagal.' });
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    
    const result = await register(
      profile.tenantSlug || 'puri-nirwana',
      { username: regData.username, password: regData.password },
      { 
        name: regData.name, 
        nik: regData.nik, 
        noKK: regData.noKK, 
        noWhatsapp: regData.noWhatsapp,
        alamat: regData.alamat,
        gang: regData.gang,
        kepalaKeluarga: regData.name,
        status: 'Menunggu Verifikasi'
      }
    );

    if (result.success) {
      setStatusMessage({ type: 'success', text: 'Pendaftaran berhasil! Silakan tunggu verifikasi dari Admin.' });
      setIsRegisterMode(false);
      setRegData({
        username: '',
        password: '',
        name: '',
        nik: '',
        noKK: '',
        noWhatsapp: '',
        alamat: '',
        gang: ''
      });
    } else {
      setStatusMessage({ type: 'error', text: result.message || 'Pendaftaran gagal.' });
    }
  };

  if (!profile.isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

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
              const isSubActive = item.subItems?.some(sub => 
                location.pathname + location.search === sub.path || 
                (sub.path === '/app/warga' && location.pathname === '/app/warga' && !location.search)
              );
              const isActive = location.pathname === item.path && !item.subItems;
              const isExpanded = expandedMenus.includes(item.name);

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
                        <span className="text-sm">{getCategory(item.key)}</span>
                        {item.key === 'mudik' && activePanicCount > 0 && (
                          <span className="min-w-[1.25rem] h-5 px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center">
                            {activePanicCount}
                          </span>
                        )}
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
                        {item.subItems
                          .filter(sub => canAccessMenu((sub as any).key || item.key, userRole, allowedMenus, tenantPlanMenuKeys).allowed)
                          .slice()
                          .sort((a, b) => getOrder((a as any).key || item.key) - getOrder((b as any).key || item.key))
                          .map((sub) => {
                          const isExternalSOP = sub.path === 'EXTERNAL_SOP';
                          const subPath = isExternalSOP ? profile.sopLink : sub.path;
                          const isSubItemActive = !isExternalSOP && (location.pathname + location.search === sub.path || 
                            (sub.path === '/app/warga' && location.pathname === '/app/warga' && !location.search));
                          
                          if (isExternalSOP) {
                            return (
                              <a
                                key={sub.path}
                                href={subPath}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block px-4 py-2 rounded-lg text-sm transition-all duration-200 text-slate-400 hover:text-white hover:bg-slate-800"
                              >
                                {sub.name}
                              </a>
                            );
                          }

                          return (
                            <Link
                              key={sub.path}
                              to={subPath}
                              onClick={() => setIsSidebarOpen(false)}
                              className={`
                                flex items-center justify-between gap-2 px-4 py-2 rounded-lg text-sm transition-all duration-200
                                ${isSubItemActive 
                                  ? 'text-amber-500 font-semibold bg-slate-800' 
                                  : 'text-slate-400 hover:text-white hover:bg-slate-800'}
                              `}
                            >
                              <span>{getName((sub as any).key || item.key)}</span>
                              {sub.path === '/app/mudik/panic' && activePanicCount > 0 && (
                                <span className="min-w-[1.25rem] h-5 px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center">
                                  {activePanicCount}
                                </span>
                              )}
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
                  <span className="text-sm">{getName(item.key)}</span>
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-800 space-y-3">
            <PanicButton />
            <div className="bg-slate-800/50 rounded-xl p-4">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs text-slate-400 font-medium">Status Sistem</p>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-400 uppercase">
                  {PLAN_NAMES[tenantPlanCode] || tenantPlanCode}
                </span>
              </div>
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
            <div className="text-right">
              <h2 className="text-[10px] sm:text-sm font-semibold text-slate-900 truncate max-w-[80px] sm:max-w-none">{profile.perumahan}</h2>
              <p className="text-[8px] sm:text-xs text-slate-500">RT {profile.rt} / RW {profile.rw}</p>
            </div>
            <div className="h-8 w-px bg-slate-200 mx-1 sm:mx-2"></div>
            <div className="hidden xs:block text-right">
              <h2 className="text-[10px] sm:text-sm font-semibold text-slate-900">{profile.name}</h2>
              <p className="text-[8px] sm:text-xs text-slate-500 capitalize">{profile.role}</p>
            </div>
            <div className="relative group">
              <img src={profile.photo} className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 border-slate-100 shadow-sm object-cover cursor-pointer" alt="Profile" />
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                <button 
                  onClick={() => setIsChangePasswordModalOpen(true)}
                  className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Ganti Password
                </button>
                <div className="h-px bg-slate-100 my-1"></div>
                <button 
                  onClick={logout}
                  className="w-full flex items-center gap-3 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  Keluar Sistem
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          {children ?? <Outlet />}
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
      
      <ChangePasswordModal 
        isOpen={isChangePasswordModalOpen} 
        onClose={() => setIsChangePasswordModalOpen(false)} 
      />
    </div>
  );
};

export default Layout;
