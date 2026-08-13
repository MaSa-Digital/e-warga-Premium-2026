import React from 'react';
import { Link, useLocation } from 'react-router-dom';

export const PublicNav: React.FC<{ dark?: boolean }> = ({ dark = true }) => {
  const location = useLocation();
  const linkCls = dark
    ? 'text-slate-300 hover:text-white'
    : 'text-slate-600 hover:text-slate-900';

  return (
    <header className={`sticky top-0 z-50 backdrop-blur-xl border-b ${dark ? 'bg-slate-950/70 border-white/5' : 'bg-white/80 border-slate-100'}`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center font-black text-slate-900 shadow-lg shadow-amber-500/30">EW</div>
          <div>
            <p className={`font-black tracking-tight ${dark ? 'text-white' : 'text-slate-900'}`}>E-Warga</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-amber-500 font-bold">Premium</p>
          </div>
        </Link>
        <nav className="hidden md:flex items-center gap-8 text-sm font-semibold">
          <a href="/#cara-kerja" className={linkCls}>Cara kerja</a>
          <a href="/#fitur" className={linkCls}>Fitur</a>
          <a href="/#harga" className={linkCls}>Harga</a>
          <Link to="/login" className={linkCls}>Masuk</Link>
        </nav>
        <div className="flex items-center gap-3">
          {location.pathname !== '/login' && (
            <Link to="/login" className={`hidden sm:inline text-sm font-bold ${linkCls}`}>Masuk</Link>
          )}
          <Link to="/daftar" className="px-4 py-2 rounded-xl bg-amber-400 text-slate-900 text-sm font-black hover:bg-amber-300 transition-colors shadow-lg shadow-amber-500/20">
            Daftarkan komunitas
          </Link>
        </div>
      </div>
    </header>
  );
};
