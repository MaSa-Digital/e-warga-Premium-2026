
import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ICONS, COLORS, NAV_ITEMS } from '../constants';
import { useProfile } from '../context/ProfileContext';
import ChangePasswordModal from './ChangePasswordModal';

interface LayoutProps {
  children: React.ReactNode;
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
        (sub.path === '/warga' && window.location.pathname === '/warga' && !window.location.search)
      )
    );
    return activeItem ? [activeItem.name] : [];
  });
  const location = useLocation();

  // Effect to expand active menu on navigation
  React.useEffect(() => {
    const activeItem = NAV_ITEMS.find(item => 
      item.subItems?.some(sub => 
        location.pathname + location.search === sub.path || 
        (sub.path === '/warga' && location.pathname === '/warga' && !location.search)
      )
    );
    if (activeItem) {
      setExpandedMenus(prev => prev.includes(activeItem.name) ? prev : [...prev, activeItem.name]);
    }
  }, [location.pathname, location.search]);
  const [regData, setRegData] = useState({
    username: '',
    password: '',
    name: '',
    nik: '',
    noKK: '',
    noWhatsapp: '',
    alamat: '',
    gang: ''
  });
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const { profile, login, sendOTP, verifyOTP, register, logout } = useProfile();

  const filteredNavItems = NAV_ITEMS.filter(item => 
    item.roles.includes(profile.role)
  );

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
    
    const result = await sendOTP(phone);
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
    
    const result = await verifyOTP(phone, otpCode);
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
    
    const result = await login(username, password);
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
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-[1000px] grid lg:grid-cols-2 bg-white rounded-[40px] overflow-hidden shadow-2xl shadow-black/50">
          {/* Left Side - Branding */}
          <div className="hidden lg:flex flex-col justify-between p-12 bg-slate-900 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/20 rounded-full blur-3xl -mr-32 -mt-32" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-500/20 rounded-full blur-3xl -ml-32 -mb-32" />
            
            <div className="relative z-10">
              <div className="w-16 h-16 bg-amber-500 rounded-2xl flex items-center justify-center font-black text-2xl text-slate-900 mb-8 shadow-xl shadow-amber-500/20">EW</div>
              <h1 className="text-5xl font-black tracking-tight leading-none mb-4">E-Warga<br/><span className="text-amber-500">Premium</span></h1>
              <p className="text-slate-400 text-lg max-w-sm">Sistem manajemen warga modern untuk lingkungan yang lebih teratur dan transparan.</p>
            </div>

            <div className="relative z-10 space-y-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-amber-500">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-bold">Aman & Terverifikasi</h4>
                  <p className="text-xs text-slate-500">Data warga terlindungi dengan enkripsi cloud.</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-emerald-500">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-bold">Real-time Update</h4>
                  <p className="text-xs text-slate-500">Informasi iuran dan pengumuman instan.</p>
                </div>
              </div>
            </div>

            <div className="relative z-10 pt-8 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-500 uppercase tracking-widest font-bold">
              <span>RT {profile.rt} / RW {profile.rw}</span>
              <span>v2.5.0 Stable</span>
            </div>
          </div>

          {/* Right Side - Form */}
          <div className="p-8 sm:p-12 lg:p-16 flex flex-col justify-center">
            <div className="mb-10">
              <h2 className="text-3xl font-black text-slate-900 mb-2">
                {isRegisterMode ? 'Daftar Warga' : 'Selamat Datang'}
              </h2>
              <p className="text-slate-500">
                {isRegisterMode 
                  ? 'Lengkapi data diri Anda untuk bergabung ke sistem.' 
                  : 'Silakan masuk untuk mengakses layanan warga.'}
              </p>
            </div>

            {statusMessage && (
              <div className={`mb-6 p-4 rounded-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2 duration-300 ${
                statusMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'
              }`}>
                {statusMessage.type === 'success' ? (
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                )}
                <p className="text-sm font-medium">{statusMessage.text}</p>
              </div>
            )}

            {!isRegisterMode ? (
              <div className="space-y-6">
                {/* Login Method Toggle */}
                <div className="flex p-1 bg-slate-100 rounded-2xl">
                  <button 
                    onClick={() => { setLoginMethod('password'); setStatusMessage(null); }}
                    className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${loginMethod === 'password' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    Username
                  </button>
                  <button 
                    onClick={() => { setLoginMethod('otp'); setStatusMessage(null); }}
                    className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${loginMethod === 'otp' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    WhatsApp OTP
                  </button>
                </div>

                {loginMethod === 'password' ? (
                  <form onSubmit={handleLogin} className="space-y-5">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Username</label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-amber-500 transition-colors">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                        </div>
                        <input 
                          type="text" 
                          required
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm outline-none focus:bg-white focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 transition-all"
                          placeholder="Masukkan username atau NIK"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Kata Sandi</label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-amber-500 transition-colors">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                          </svg>
                        </div>
                        <input 
                          type="password" 
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm outline-none focus:bg-white focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 transition-all"
                          placeholder="•••••••• (6 digit terakhir NIK)"
                        />
                      </div>
                    </div>
                    <button 
                      type="submit"
                      className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-sm hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/20 active:scale-[0.98] mt-4"
                    >
                      Masuk Sekarang
                    </button>
                  </form>
                ) : (
                  <div className="space-y-5">
                    {otpStep === 1 ? (
                      <form onSubmit={handleSendOTP} className="space-y-5">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Nomor WhatsApp</label>
                          <div className="relative group">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-emerald-500 transition-colors">
                              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                              </svg>
                            </div>
                            <input 
                              type="tel" 
                              required
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all"
                              placeholder="Contoh: 08123456789"
                            />
                          </div>
                          <p className="text-[10px] text-slate-400 ml-1 italic">* Gunakan nomor yang terdaftar di data warga.</p>
                        </div>
                        <button 
                          type="submit"
                          disabled={isSendingOtp}
                          className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black text-sm hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-600/20 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                          {isSendingOtp ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                              Mengirim...
                            </>
                          ) : 'Kirim Kode OTP'}
                        </button>
                      </form>
                    ) : (
                      <form onSubmit={handleVerifyOTP} className="space-y-5">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Kode OTP</label>
                          <div className="relative group">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-amber-500 transition-colors">
                              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                              </svg>
                            </div>
                            <input 
                              type="text" 
                              required
                              maxLength={6}
                              value={otpCode}
                              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                              className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-center text-xl font-black tracking-[0.5em] outline-none focus:bg-white focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 transition-all"
                              placeholder="000000"
                            />
                          </div>
                          <div className="flex justify-between items-center px-1">
                            <p className="text-[10px] text-slate-400 italic">Dikirim ke: {phone}</p>
                            <button 
                              type="button"
                              onClick={() => setOtpStep(1)}
                              className="text-[10px] font-bold text-amber-600 hover:underline"
                            >
                              Ganti Nomor
                            </button>
                          </div>
                        </div>
                        <button 
                          type="submit"
                          className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-sm hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/20 active:scale-[0.98]"
                        >
                          Verifikasi & Masuk
                        </button>
                      </form>
                    )}
                  </div>
                )}

                <div className="pt-6 text-center">
                  <p className="text-sm text-slate-500">
                    Belum terdaftar?{' '}
                    <button 
                      type="button"
                      onClick={() => { setIsRegisterMode(true); setStatusMessage(null); }}
                      className="text-amber-600 font-bold hover:underline"
                    >
                      Daftar Warga Baru
                    </button>
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Nama Lengkap</label>
                    <input 
                      type="text" required
                      value={regData.name}
                      onChange={(e) => setRegData({...regData, name: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-amber-500 transition-all"
                      placeholder="Nama Sesuai KTP"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">NIK</label>
                    <input 
                      type="text" required
                      value={regData.nik}
                      onChange={(e) => setRegData({...regData, nik: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-amber-500 transition-all"
                      placeholder="16 Digit NIK"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">No. KK</label>
                    <input 
                      type="text" required
                      value={regData.noKK}
                      onChange={(e) => setRegData({...regData, noKK: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-amber-500 transition-all"
                      placeholder="16 Digit No. KK"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">No. WhatsApp</label>
                    <input 
                      type="text" required
                      value={regData.noWhatsapp}
                      onChange={(e) => setRegData({...regData, noWhatsapp: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-amber-500 transition-all"
                      placeholder="0812..."
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Alamat/Blok</label>
                    <input 
                      type="text" required
                      value={regData.alamat}
                      onChange={(e) => setRegData({...regData, alamat: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-amber-500 transition-all"
                      placeholder="Contoh: Blok B1 No. 01"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Gang</label>
                    <select 
                      required
                      value={regData.gang}
                      onChange={(e) => setRegData({...regData, gang: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-amber-500 transition-all"
                    >
                      <option value="">Pilih Gang</option>
                      {profile.gangs.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                </div>

                <div className="h-px bg-slate-100 my-2" />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Username Baru</label>
                    <input 
                      type="text" required
                      value={regData.username}
                      onChange={(e) => setRegData({...regData, username: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-amber-500 transition-all"
                      placeholder="Untuk login"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Password Baru</label>
                    <input 
                      type="password" required
                      value={regData.password}
                      onChange={(e) => setRegData({...regData, password: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-amber-500 transition-all"
                      placeholder="Min. 6 Karakter"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-3 pt-4">
                  <button 
                    type="submit"
                    className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black text-sm hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-500/20 active:scale-[0.98]"
                  >
                    Daftar Sekarang
                  </button>
                  <button 
                    type="button"
                    onClick={() => { setIsRegisterMode(false); setStatusMessage(null); }}
                    className="w-full py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold text-sm hover:bg-slate-200 transition-all"
                  >
                    Kembali ke Login
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    );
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
                (sub.path === '/warga' && location.pathname === '/warga' && !location.search)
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
                        {item.subItems.filter(sub => !sub.roles || sub.roles.includes(profile.role)).map((sub) => {
                          const isExternalSOP = sub.path === 'EXTERNAL_SOP';
                          const subPath = isExternalSOP ? profile.sopLink : sub.path;
                          const isSubItemActive = !isExternalSOP && (location.pathname + location.search === sub.path || 
                            (sub.path === '/warga' && location.pathname === '/warga' && !location.search));
                          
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
      
      <ChangePasswordModal 
        isOpen={isChangePasswordModalOpen} 
        onClose={() => setIsChangePasswordModalOpen(false)} 
      />
    </div>
  );
};

export default Layout;
