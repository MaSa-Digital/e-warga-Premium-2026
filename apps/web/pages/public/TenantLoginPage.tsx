import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useProfile } from '../../context/ProfileContext';
import { platformService } from '../../services/platformService';
import { Crown, Sparkles, ArrowRight, Zap, CheckCircle2 } from 'lucide-react';

interface DemoAccount {
  roleKey: string;
  label: string;
  badge: string;
  username: string;
  password: string;
  description: string;
  isSuper?: boolean;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    roleKey: 'admin',
    label: 'Admin (Ketua RT)',
    badge: 'Semua Fitur Terbuka',
    username: 'osadarmawan',
    password: 'logik@123',
    description: 'Akses penuh ke seluruh 40 modul & manajemen sistem (Paket Bisnis)',
    isSuper: true,
  },
  {
    roleKey: 'sekertaris',
    label: 'Sekretaris',
    badge: 'Surat & Warga',
    username: 'sekretaris_rt',
    password: 'sekretaris123',
    description: 'Permohonan & persetujuan surat digital, data warga & buku tamu',
  },
  {
    roleKey: 'bendahara',
    label: 'Bendahara',
    badge: 'Keuangan & Kas',
    username: 'subandriyo',
    password: 'bendahara123',
    description: 'Iuran warga bulanan/rumah, kas RT, kas gang, dana sosial',
  },
  {
    roleKey: 'satpam',
    label: 'Satpam / Pos',
    badge: 'Keamanan',
    username: 'mulyono',
    password: 'satpam123',
    description: 'Buku tamu, serah terima paket kurir, jadwal jaga, panic alert',
  },
  {
    roleKey: 'warga',
    label: 'Warga',
    badge: 'Warga Biasa',
    username: 'warga',
    password: 'warga123',
    description: 'Pengajuan surat mandiri, pantau tagihan iuran, kotak saran warga',
  },
];

const TenantLoginPage: React.FC = () => {
  const { login, sendOTP, verifyOTP, register, profile } = useProfile();
  const navigate = useNavigate();
  const [slug, setSlug] = useState(localStorage.getItem('ewarga_tenant_slug') || 'puri-nirwana');
  const [tenantName, setTenantName] = useState('');
  const [username, setUsername] = useState('osadarmawan');
  const [password, setPassword] = useState('logik@123');
  const [selectedRoleKey, setSelectedRoleKey] = useState<string>('admin');
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [loginMethod, setLoginMethod] = useState<'password' | 'otp'>('password');
  const [otpStep, setOtpStep] = useState<1 | 2>(1);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [regData, setRegData] = useState({ username: '', password: '', name: '', nik: '', noKK: '', noWhatsapp: '', alamat: '', gang: '' });

  useEffect(() => {
    if (profile.isLoggedIn) navigate('/app', { replace: true });
  }, [profile.isLoggedIn, navigate]);

  useEffect(() => {
    if (!slug) return;
    platformService.lookupTenant(slug).then((t) => setTenantName(t.name)).catch(() => setTenantName(''));
  }, [slug]);

  const selectDemoAccount = (acc: DemoAccount, autoLogin = false) => {
    setSlug('puri-nirwana');
    setUsername(acc.username);
    setPassword(acc.password);
    setSelectedRoleKey(acc.roleKey);
    setLoginMethod('password');
    setStatus(null);

    if (autoLogin) {
      setLoading(true);
      login('puri-nirwana', acc.username, acc.password).then((result) => {
        setLoading(false);
        if (result.success) {
          navigate('/app');
        } else {
          setStatus({ type: 'error', text: result.message || 'Login gagal' });
        }
      });
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    setLoading(true);
    const result = await login(slug, username, password);
    setLoading(false);
    if (result.success) navigate('/app');
    else setStatus({ type: 'error', text: result.message || 'Login gagal' });
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    setLoading(true);
    const result = await sendOTP(slug, phone);
    setLoading(false);
    if (result.success) {
      setOtpStep(2);
      setStatus({ type: 'success', text: result.message || 'OTP terkirim' });
    } else setStatus({ type: 'error', text: result.message || 'Gagal kirim OTP' });
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const result = await verifyOTP(slug, phone, otpCode);
    setLoading(false);
    if (result.success) navigate('/app');
    else setStatus({ type: 'error', text: result.message || 'OTP salah' });
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const result = await register(slug, { username: regData.username, password: regData.password }, { ...regData, kepalaKeluarga: regData.name });
    setLoading(false);
    if (result.success) {
      setIsRegisterMode(false);
      setStatus({ type: 'success', text: 'Pendaftaran berhasil. Menunggu verifikasi admin.' });
    } else setStatus({ type: 'error', text: result.message || 'Pendaftaran gagal' });
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-[1150px] grid lg:grid-cols-12 bg-white rounded-[36px] overflow-hidden shadow-2xl border border-slate-800/40">
        
        {/* Kolom Kiri: Info Komunitas & Kredensial Demo */}
        <div className="lg:col-span-5 flex flex-col justify-between p-8 sm:p-10 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white relative overflow-hidden border-b lg:border-b-0 lg:border-r border-slate-800/50">
          <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl -ml-32 -mb-32 pointer-events-none" />

          <div className="relative z-10 space-y-6">
            <div className="flex items-center justify-between">
              <Link to="/" className="w-14 h-14 bg-gradient-to-br from-amber-400 to-amber-500 rounded-2xl flex items-center justify-center font-black text-2xl text-slate-950 shadow-lg shadow-amber-500/20 hover:scale-105 transition-transform">
                EW
              </Link>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                <Sparkles className="w-3 h-3 text-amber-400" /> Demo Ready
              </span>
            </div>

            <div>
              <h1 className="text-3xl sm:text-4xl font-black leading-tight">
                Masuk<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-amber-200">
                  Komunitas Warga
                </span>
              </h1>
              <p className="mt-2 text-slate-400 text-sm leading-relaxed">
                Kelola warga, kas, surat, dan keamanan RT dalam satu aplikasi terintegrasi.
              </p>
            </div>

            {/* Banner Tenant Demo */}
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Tenant Demo Siap Pakai</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Paket Bisnis
                </span>
              </div>
              <div className="text-base font-bold text-white flex items-center gap-2">
                <span>Puri Nirwana Residence</span>
              </div>
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <span>Kode:</span>
                <code className="px-2 py-0.5 rounded bg-slate-800 font-mono text-amber-400 font-bold">
                  puri-nirwana
                </code>
                <span className="text-slate-500">•</span>
                <span className="text-emerald-400 font-medium">40 Fitur Terbuka</span>
              </div>
            </div>

            {/* List Akun Demo untuk Referensi */}
            <div className="space-y-2 pt-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Daftar Akun Demo (Klik untuk pakai):
              </span>
              <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1 text-xs">
                {DEMO_ACCOUNTS.map((acc) => {
                  const isSelected = selectedRoleKey === acc.roleKey;
                  return (
                    <button
                      key={acc.roleKey}
                      type="button"
                      onClick={() => selectDemoAccount(acc)}
                      className={`w-full text-left p-2.5 rounded-xl border transition-all flex items-center justify-between ${
                        isSelected
                          ? 'bg-amber-500/20 border-amber-500/50 text-white shadow-sm'
                          : 'bg-slate-900/50 border-slate-800/80 text-slate-300 hover:bg-slate-800/80'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="font-bold flex items-center gap-1.5">
                          {acc.isSuper && <Crown className="w-3.5 h-3.5 text-amber-400" />}
                          <span>{acc.label}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          user: <span className="text-amber-300 font-semibold">{acc.username}</span> • pass: <span className="text-slate-300">{acc.password}</span>
                        </div>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded font-semibold bg-slate-800 border border-slate-700 text-slate-300">
                        {acc.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="relative z-10 pt-6 mt-4 border-t border-slate-800/80 text-xs text-slate-400 flex items-center justify-between">
            <span>E-Warga Premium v1.0</span>
            <Link to="/superadmin/login" className="text-slate-400 hover:text-amber-400 transition-colors">
              Platform Admin →
            </Link>
          </div>
        </div>

        {/* Kolom Kanan: Form Login & Quick Access */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 text-slate-900 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto space-y-6">
            
            {/* Header Form */}
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
                {isRegisterMode ? 'Pendaftaran Warga' : 'Selamat Datang'}
              </h2>
              <p className="text-slate-500 text-sm mt-1">
                {tenantName ? (
                  <span className="font-semibold text-slate-700">{tenantName}</span>
                ) : (
                  'Masuk ke portal komunitas digital Anda'
                )}
              </p>
            </div>

            {/* Alert Status */}
            {status && (
              <div
                className={`p-4 rounded-2xl text-sm font-medium flex items-center gap-3 ${
                  status.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                <div className={`w-2 h-2 rounded-full ${status.type === 'success' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                <span>{status.text}</span>
              </div>
            )}

            {/* Quick Demo Login Bar (1-Click Instant Login) */}
            {!isRegisterMode && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="font-black text-amber-900 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
                    <span>Quick Access Demo:</span>
                  </div>
                  <span className="text-[11px] font-bold text-amber-700">Pilih role untuk autofill</span>
                </div>

                {/* Pills untuk memilih role */}
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                  {DEMO_ACCOUNTS.map((acc) => {
                    const isSelected = selectedRoleKey === acc.roleKey;
                    return (
                      <button
                        key={acc.roleKey}
                        type="button"
                        onClick={() => selectDemoAccount(acc)}
                        className={`py-1.5 px-2 text-center rounded-xl text-xs font-bold transition-all border ${
                          isSelected
                            ? 'bg-amber-500 text-white border-amber-500 shadow-sm shadow-amber-500/30 scale-102'
                            : 'bg-white text-slate-700 border-amber-200/80 hover:bg-amber-100/50'
                        }`}
                        title={acc.description}
                      >
                        {acc.label.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>

                {/* Tombol 1-Click Langsung Masuk sebagai Admin */}
                <button
                  type="button"
                  onClick={() => selectDemoAccount(DEMO_ACCOUNTS[0], true)}
                  disabled={loading}
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.99] disabled:opacity-50"
                >
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                  <span>⚡ 1-Click Masuk sebagai Admin (Full Feature)</span>
                </button>
              </div>
            )}

            {/* Input Kode Komunitas */}
            <div>
              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Kode Komunitas / Slug RT
                </span>
                <input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase())}
                  className="mt-1.5 w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 outline-none focus:border-amber-500 focus:bg-white text-sm font-semibold transition-colors"
                  placeholder="puri-nirwana"
                />
              </label>
            </div>

            {!isRegisterMode ? (
              <>
                {/* Switch Metode Login: Password vs OTP */}
                <div className="flex p-1 bg-slate-100 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setLoginMethod('password')}
                    className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                      loginMethod === 'password'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Username & Password
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoginMethod('otp')}
                    className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                      loginMethod === 'otp'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    WhatsApp OTP
                  </button>
                </div>

                {/* Form Username & Password */}
                {loginMethod === 'password' ? (
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Username
                      </label>
                      <input
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Masukkan username"
                        className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 outline-none focus:border-amber-500 focus:bg-white text-sm font-medium transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Password
                      </label>
                      <input
                        required
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Masukkan password"
                        className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 outline-none focus:border-amber-500 focus:bg-white text-sm font-medium transition-colors"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-slate-900/20 active:scale-[0.99] transition-all disabled:opacity-50"
                    >
                      {loading ? (
                        <span>Memproses Masuk...</span>
                      ) : (
                        <>
                          <span>Masuk ke Sistem</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                ) : otpStep === 1 ? (
                  /* Form WhatsApp OTP Step 1 */
                  <form onSubmit={handleSendOtp} className="space-y-4">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Nomor WhatsApp
                      </label>
                      <input
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Contoh: 081234567890"
                        className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 outline-none focus:border-amber-500 focus:bg-white text-sm font-medium transition-colors"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black text-sm active:scale-[0.99] transition-all disabled:opacity-50"
                    >
                      {loading ? 'Mengirim...' : 'Kirim Kode OTP via WhatsApp'}
                    </button>
                  </form>
                ) : (
                  /* Form WhatsApp OTP Step 2 */
                  <form onSubmit={handleVerifyOtp} className="space-y-4">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Masukkan 6 Digit Kode OTP
                      </label>
                      <input
                        required
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="123456"
                        maxLength={6}
                        className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 outline-none focus:border-amber-500 focus:bg-white text-center text-lg font-mono font-bold tracking-widest transition-colors"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black text-sm active:scale-[0.99] transition-all disabled:opacity-50"
                    >
                      {loading ? 'Memverifikasi...' : 'Verifikasi & Masuk'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setOtpStep(1)}
                      className="w-full text-xs font-semibold text-slate-500 hover:text-slate-800 text-center"
                    >
                      Ganti nomor WhatsApp
                    </button>
                  </form>
                )}

                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => setIsRegisterMode(true)}
                    className="text-xs font-bold text-amber-600 hover:text-amber-700 transition-colors"
                  >
                    Warga baru? Daftar mandiri di sini →
                  </button>
                </div>
              </>
            ) : (
              /* Form Registrasi Warga Baru */
              <form onSubmit={handleRegister} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Nama Lengkap"
                    value={regData.name}
                    onChange={(e) => setRegData({ ...regData, name: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs outline-none focus:border-amber-500"
                  />
                  <input
                    required
                    placeholder="NIK (16 digit)"
                    value={regData.nik}
                    onChange={(e) => setRegData({ ...regData, nik: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs outline-none focus:border-amber-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="No. Kartu Keluarga"
                    value={regData.noKK}
                    onChange={(e) => setRegData({ ...regData, noKK: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs outline-none focus:border-amber-500"
                  />
                  <input
                    required
                    placeholder="Nomor WhatsApp"
                    value={regData.noWhatsapp}
                    onChange={(e) => setRegData({ ...regData, noWhatsapp: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs outline-none focus:border-amber-500"
                  />
                </div>
                <input
                  required
                  placeholder="Alamat Lengkap (Blok & No Rumah)"
                  value={regData.alamat}
                  onChange={(e) => setRegData({ ...regData, alamat: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs outline-none focus:border-amber-500"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Username Baru"
                    value={regData.username}
                    onChange={(e) => setRegData({ ...regData, username: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs outline-none focus:border-amber-500"
                  />
                  <input
                    required
                    type="password"
                    placeholder="Password Baru"
                    value={regData.password}
                    onChange={(e) => setRegData({ ...regData, password: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs outline-none focus:border-amber-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black text-sm transition-all disabled:opacity-50"
                >
                  {loading ? 'Mendaftarkan...' : 'Kirim Pendaftaran Warga'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsRegisterMode(false)}
                  className="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-800"
                >
                  ← Kembali ke Halaman Login
                </button>
              </form>
            )}

            {/* Footer Form */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Belum punya komunitas RT?</span>
              <Link to="/daftar" className="font-bold text-amber-600 hover:text-amber-700">
                Daftarkan Komunitas Baru →
              </Link>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default TenantLoginPage;
