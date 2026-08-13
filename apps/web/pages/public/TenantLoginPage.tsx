import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useProfile } from '../../context/ProfileContext';
import { platformService } from '../../services/platformService';

const TenantLoginPage: React.FC = () => {
  const { login, sendOTP, verifyOTP, register, profile } = useProfile();
  const navigate = useNavigate();
  const [slug, setSlug] = useState(localStorage.getItem('ewarga_tenant_slug') || 'puri-nirwana');
  const [tenantName, setTenantName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [loginMethod, setLoginMethod] = useState<'password' | 'otp'>('password');
  const [otpStep, setOtpStep] = useState<1 | 2>(1);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [regData, setRegData] = useState({ username: '', password: '', name: '', nik: '', noKK: '', noWhatsapp: '', alamat: '', gang: '' });

  useEffect(() => {
    if (profile.isLoggedIn) navigate('/app', { replace: true });
  }, [profile.isLoggedIn, navigate]);

  useEffect(() => {
    if (!slug) return;
    platformService.lookupTenant(slug).then((t) => setTenantName(t.name)).catch(() => setTenantName(''));
  }, [slug]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    const result = await login(slug, username, password);
    if (result.success) navigate('/app');
    else setStatus({ type: 'error', text: result.message || 'Login gagal' });
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    const result = await sendOTP(slug, phone);
    if (result.success) {
      setOtpStep(2);
      setStatus({ type: 'success', text: result.message || 'OTP terkirim' });
    } else setStatus({ type: 'error', text: result.message || 'Gagal kirim OTP' });
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await verifyOTP(slug, phone, otpCode);
    if (result.success) navigate('/app');
    else setStatus({ type: 'error', text: result.message || 'OTP salah' });
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await register(slug, { username: regData.username, password: regData.password }, { ...regData, kepalaKeluarga: regData.name });
    if (result.success) {
      setIsRegisterMode(false);
      setStatus({ type: 'success', text: 'Pendaftaran berhasil. Menunggu verifikasi admin.' });
    } else setStatus({ type: 'error', text: result.message || 'Pendaftaran gagal' });
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-[1000px] grid lg:grid-cols-2 bg-white rounded-[40px] overflow-hidden shadow-2xl">
        <div className="hidden lg:flex flex-col justify-between p-12 bg-slate-900 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/20 rounded-full blur-3xl -mr-32 -mt-32" />
          <div>
            <Link to="/" className="w-16 h-16 bg-amber-500 rounded-2xl flex items-center justify-center font-black text-2xl text-slate-900 mb-8">EW</Link>
            <h1 className="text-5xl font-black leading-none mb-4">Masuk<br /><span className="text-amber-500">Komunitas</span></h1>
            <p className="text-slate-400 text-lg">Gunakan kode komunitas + akun pengurus atau warga.</p>
          </div>
          <div className="text-sm text-slate-400">
            Demo: kode <span className="text-amber-400 font-bold">puri-nirwana</span> · user <span className="text-amber-400 font-bold">osadarmawan</span>
          </div>
        </div>

        <div className="p-8 sm:p-12 text-slate-900">
          <h2 className="text-3xl font-black mb-1">{isRegisterMode ? 'Daftar Warga' : 'Selamat datang'}</h2>
          <p className="text-slate-500 mb-8">{tenantName || 'Masukkan kode komunitas Anda'}</p>
          {status && (
            <div className={`mb-6 p-4 rounded-2xl text-sm font-medium ${status.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{status.text}</div>
          )}

          <label className="block mb-5">
            <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Kode komunitas</span>
            <input value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} className="mt-2 w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 outline-none focus:border-amber-500" placeholder="puri-nirwana" />
          </label>

          {!isRegisterMode ? (
            <>
              <div className="flex p-1 bg-slate-100 rounded-2xl mb-5">
                <button onClick={() => setLoginMethod('password')} className={`flex-1 py-2 text-xs font-bold rounded-xl ${loginMethod === 'password' ? 'bg-white shadow-sm' : 'text-slate-500'}`}>Username</button>
                <button onClick={() => setLoginMethod('otp')} className={`flex-1 py-2 text-xs font-bold rounded-xl ${loginMethod === 'otp' ? 'bg-white shadow-sm' : 'text-slate-500'}`}>WhatsApp OTP</button>
              </div>
              {loginMethod === 'password' ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <input required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username" className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 outline-none focus:border-amber-500" />
                  <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 outline-none focus:border-amber-500" />
                  <button className="w-full py-4 rounded-2xl bg-slate-900 text-white font-black">Masuk</button>
                </form>
              ) : otpStep === 1 ? (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Nomor WhatsApp" className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 outline-none focus:border-amber-500" />
                  <button className="w-full py-4 rounded-2xl bg-slate-900 text-white font-black">Kirim OTP</button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <input required value={otpCode} onChange={(e) => setOtpCode(e.target.value)} placeholder="Kode OTP" className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 outline-none focus:border-amber-500" />
                  <button className="w-full py-4 rounded-2xl bg-slate-900 text-white font-black">Verifikasi</button>
                </form>
              )}
              <button onClick={() => setIsRegisterMode(true)} className="mt-6 text-sm font-bold text-amber-600">Daftar sebagai warga</button>
            </>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3">
              {['name','nik','noKK','noWhatsapp','alamat','username','password'].map((key) => (
                <input key={key} required type={key === 'password' ? 'password' : 'text'} placeholder={key} value={(regData as any)[key]} onChange={(e) => setRegData({ ...regData, [key]: e.target.value })} className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 outline-none focus:border-amber-500" />
              ))}
              <button className="w-full py-4 rounded-2xl bg-slate-900 text-white font-black">Daftar</button>
              <button type="button" onClick={() => setIsRegisterMode(false)} className="w-full text-sm font-bold text-slate-500">Kembali ke login</button>
            </form>
          )}
          <p className="mt-8 text-sm text-slate-400">Belum punya komunitas? <Link to="/daftar" className="text-amber-600 font-bold">Daftarkan komunitas</Link></p>
        </div>
      </div>
    </div>
  );
};

export default TenantLoginPage;
