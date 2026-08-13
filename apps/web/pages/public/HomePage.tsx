import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Check,
  FileText,
  Landmark,
  MapPin,
  MessageCircle,
  Shield,
  Sparkles,
  Trees,
  Users,
  Wallet,
} from 'lucide-react';
import { PublicNav } from '../../components/PublicNav';
import { platformService } from '../../services/platformService';

const AUDIENCE = ['RT', 'RW', 'cluster', 'kampung', 'kos', 'desa', 'komplek'];

const COMMUNITIES = [
  'Perumahan',
  'Cluster',
  'Kampung',
  'Kos-kosan',
  'Desa',
  'RW',
  'Komplek',
  'Rusun',
  'Pondok',
];

const BENTO = [
  {
    title: 'Warga 360°',
    desc: 'Kartu keluarga, NIK, denah rumah, pindah, dan verifikasi dalam satu peta komunitas.',
    icon: Users,
    className: 'md:col-span-2',
  },
  {
    title: 'Kas bersama',
    desc: 'Iuran, kas, dana sosial, dan laporan yang bisa dicek warga kapan saja.',
    icon: Wallet,
    className: '',
  },
  {
    title: 'Keamanan',
    desc: 'Tamu, paket, jadwal ronda, dan pantauan mudik.',
    icon: Shield,
    className: '',
  },
  {
    title: 'WhatsApp',
    desc: 'Tagihan, pengumuman, dan OTP langsung ke HP warga.',
    icon: MessageCircle,
    className: '',
  },
  {
    title: 'Surat digital',
    desc: 'Pengantar, domisili, dan arsip A4 tanpa ngantri di rumah pengurus.',
    icon: FileText,
    className: 'md:col-span-2',
  },
];

const STEPS = [
  { n: '01', title: 'Daftarkan komunitas', desc: 'Isi nama komunitas, pilih paket dari database, buat akun pengurus.' },
  { n: '02', title: 'Aktifkan langganan', desc: 'Bayar lewat gateway yang dikonfigurasi platform, atau simulasi di sandbox.' },
  { n: '03', title: 'Hidupkan warga', desc: 'Import data, undang pengurus, mulai iuran dan pengumuman hari itu juga.' },
];

const STORIES = [
  { quote: 'Iuran yang dulu di buku tulis, sekarang transparan. Warga cluster kami cek sendiri dari HP.', name: 'Pak Osa', role: 'Pengurus Puri Nirwana' },
  { quote: 'Kos 40 kamar jadi rapi: tamu, paket, dan kas bersama tidak lagi lewat chat acak.', name: 'Bu Rina', role: 'Pengelola Kos Melati' },
  { quote: 'Kampung kami pakai broadcast pengumuman. Ronda dan kas ronda tercatat rapi.', name: 'Pak Andi', role: 'Ketua komunitas Kampung Hijau' },
];

function packageFeatures(pkg: any): string[] {
  const raw = pkg?.features;
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function periodLabel(period?: string) {
  if (period === 'monthly') return 'bulan';
  if (period === 'lifetime') return 'seumur hidup';
  return 'tahun';
}

function formatPrice(n: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);
}

const HomePage: React.FC = () => {
  const [packages, setPackages] = useState<any[]>([]);
  const [site, setSite] = useState<any>(null);
  const [loadingPackages, setLoadingPackages] = useState(true);
  const [wordIndex, setWordIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setWordIndex((i) => (i + 1) % AUDIENCE.length), 1800);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    platformService
      .getPackages()
      .then(setPackages)
      .catch(() => setPackages([]))
      .finally(() => setLoadingPackages(false));
    platformService.getSite().then(setSite).catch(() => setSite(null));
  }, []);

  const startingPrice = useMemo(() => {
    const prices = packages.map((p) => Number(p.price)).filter((n) => Number.isFinite(n));
    return prices.length ? Math.min(...prices) : null;
  }, [packages]);

  const word = AUDIENCE[wordIndex];

  return (
    <div className="min-h-screen bg-[#07080d] text-white overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute inset-0 batik-dots opacity-40" />
        <div className="animate-drift absolute -top-40 -left-28 w-[520px] h-[520px] rounded-full bg-amber-500/20 blur-[90px]" />
        <div className="absolute top-[30%] -right-32 w-[560px] h-[560px] rounded-full bg-emerald-400/10 blur-[100px]" />
        <div className="absolute bottom-0 left-1/3 w-[420px] h-[420px] rounded-full bg-sky-500/10 blur-[90px]" />
      </div>

      <PublicNav />

      <section className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-12 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-[11px] font-bold tracking-widest uppercase text-amber-300 mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            OS komunitas warga Indonesia
          </div>
          <h1 className="font-display text-[3.4rem] sm:text-7xl leading-[0.92] tracking-tight">
            Rumah digital
            <br />
            untuk setiap{' '}
            <span className="italic text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-100 to-emerald-300">
              {word}
            </span>
            .
          </h1>
          <p className="mt-6 text-lg text-slate-400 max-w-xl leading-relaxed">
            Bukan cuma RT. E-Warga merawat data warga, kas bersama, keamanan, surat, dan WhatsApp untuk cluster, kampung, kos, desa, dan komplek — masing-masing terisolasi.
          </p>
          <div className="mt-9 flex flex-col sm:flex-row gap-3">
            <Link
              to="/daftar"
              className="group px-7 py-4 rounded-2xl bg-amber-400 text-slate-950 font-black text-lg hover:bg-amber-300 transition-all shadow-2xl shadow-amber-500/25 text-center inline-flex items-center justify-center gap-2"
            >
              Daftarkan komunitas
              <ArrowRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <a
              href="/#harga"
              className="px-7 py-4 rounded-2xl bg-white/5 border border-white/10 font-bold text-lg hover:bg-white/10 transition-all text-center"
            >
              {startingPrice != null ? `Mulai ${formatPrice(startingPrice)}` : 'Lihat paket'}
            </a>
          </div>
          <div className="mt-10 flex flex-wrap gap-6 text-sm text-slate-400">
            <span className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-amber-300" />
              {site?.stats?.tenants ?? 0} komunitas aktif
            </span>
            <span className="flex items-center gap-2">
              <Landmark className="w-4 h-4 text-emerald-300" />
              25+ modul operasional
            </span>
            <span className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-sky-300" />
              Multi-tenant siap pakai
            </span>
          </div>
        </div>

        <NeighborhoodScene />
      </section>

      <div className="relative border-y border-white/5 bg-white/[0.02] overflow-hidden py-4 mb-8">
        <div className="animate-marquee flex w-max gap-10 text-sm font-bold uppercase tracking-[0.25em] text-slate-500">
          {[...COMMUNITIES, ...COMMUNITIES].map((item, i) => (
            <span key={`${item}-${i}`} className="flex items-center gap-10">
              {item}
              <span className="text-amber-500">✦</span>
            </span>
          ))}
        </div>
      </div>

      <section id="fitur" className="relative max-w-6xl mx-auto px-4 sm:px-6 py-20">
        <p className="text-amber-400 font-bold uppercase tracking-widest text-xs mb-3">Kenapa E-Warga</p>
        <h2 className="font-display text-4xl sm:text-5xl max-w-2xl leading-tight mb-12">
          Semua urusan warga, satu atap yang terasa seperti kampung.
        </h2>
        <div className="grid md:grid-cols-3 gap-4">
          {BENTO.map((item) => (
            <div
              key={item.title}
              className={`group rounded-[28px] border border-white/10 bg-gradient-to-br from-white/10 to-transparent p-7 hover:border-amber-400/40 hover:-translate-y-1 transition-all ${item.className}`}
            >
              <item.icon className="w-8 h-8 text-amber-300 mb-5" />
              <h3 className="text-2xl font-black mb-2">{item.title}</h3>
              <p className="text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="cara-kerja" className="relative max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <p className="text-amber-400 font-bold uppercase tracking-widest text-xs mb-3">Cara kerja</p>
        <h2 className="font-display text-4xl sm:text-5xl mb-12">Tiga langkah, komunitas langsung hidup.</h2>
        <div className="grid md:grid-cols-3 gap-6 relative">
          <div className="hidden md:block absolute top-10 left-[16%] right-[16%] h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent" />
          {STEPS.map((s) => (
            <div key={s.n} className="relative rounded-[28px] border border-white/10 bg-white/5 p-7">
              <p className="font-display italic text-3xl text-amber-300">{s.n}</p>
              <h3 className="text-xl font-black mt-4">{s.title}</h3>
              <p className="text-slate-400 text-sm mt-2 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="relative max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid md:grid-cols-3 gap-5">
          {STORIES.map((s) => (
            <blockquote key={s.name} className="rounded-[28px] border border-white/10 bg-white/[0.04] p-7">
              <p className="font-display italic text-xl text-slate-100 leading-snug">“{s.quote}”</p>
              <footer className="mt-6">
                <p className="font-black">{s.name}</p>
                <p className="text-xs text-slate-500">{s.role}</p>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      <section id="harga" className="relative max-w-6xl mx-auto px-4 sm:px-6 py-20">
        <p className="text-amber-400 font-bold uppercase tracking-widest text-xs mb-3">Paket langganan</p>
        <h2 className="font-display text-4xl sm:text-5xl mb-3">Harga dari database, bukan tebakan.</h2>
        <p className="text-slate-400 mb-10 max-w-2xl">
          Paket dibaca langsung dari tabel langganan. Ubah harga di database, halaman ini ikut berubah.
          Gateway aktif: {site?.paymentProvider || 'midtrans'} {site?.isSandbox ? '(sandbox)' : ''}.
        </p>

        {loadingPackages ? (
          <div className="grid md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 rounded-[28px] border border-white/10 bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : packages.length === 0 ? (
          <div className="rounded-[28px] border border-dashed border-white/15 p-12 text-center text-slate-400">
            Paket belum tersedia di database. Jalankan seed atau isi tabel langganan.
          </div>
        ) : (
          <div className={`grid gap-6 ${packages.length === 1 ? 'md:grid-cols-1 max-w-md' : packages.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
            {packages.map((pkg) => {
              const features = packageFeatures(pkg);
              const highlighted = Boolean(pkg.highlight);
              return (
                <div
                  key={pkg.id}
                  className={`rounded-[32px] p-8 border flex flex-col ${
                    highlighted
                      ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-2xl shadow-amber-500/25 scale-[1.02]'
                      : 'bg-white/5 border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-black uppercase tracking-widest opacity-70">{pkg.name}</p>
                    {highlighted && (
                      <span className="text-[10px] font-black uppercase tracking-widest bg-slate-950 text-amber-300 px-2 py-1 rounded-full">
                        Terlaris
                      </span>
                    )}
                  </div>
                  <p className="font-display text-4xl font-semibold mt-4">{formatPrice(Number(pkg.price) || 0)}</p>
                  <p className={`text-sm mb-2 ${highlighted ? 'opacity-70' : 'text-slate-400'}`}>/ {periodLabel(pkg.period)}</p>
                  {pkg.description && (
                    <p className={`text-sm mb-5 ${highlighted ? 'opacity-80' : 'text-slate-400'}`}>{pkg.description}</p>
                  )}
                  {pkg.maxHouseholds ? (
                    <p className={`text-xs font-bold mb-5 ${highlighted ? 'opacity-70' : 'text-slate-500'}`}>
                      Hingga {Number(pkg.maxHouseholds).toLocaleString('id-ID')} KK
                    </p>
                  ) : null}
                  <ul className="space-y-2 text-sm mb-8 flex-1">
                    {features.map((feat) => (
                      <li key={feat} className="flex gap-2">
                        <Check className="w-4 h-4 shrink-0 mt-0.5" />
                        {feat}
                      </li>
                    ))}
                  </ul>
                  <Link
                    to={`/daftar?plan=${pkg.id}`}
                    className={`block text-center py-3 rounded-2xl font-black ${
                      highlighted ? 'bg-slate-950 text-white' : 'bg-amber-400 text-slate-950'
                    }`}
                  >
                    Pilih {pkg.name}
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="relative max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-[40px] bg-[linear-gradient(120deg,#fbbf24_0%,#34d399_55%,#38bdf8_100%)] p-10 sm:p-16 text-slate-950 overflow-hidden relative">
          <Trees className="absolute right-6 bottom-4 w-40 h-40 opacity-20" />
          <h2 className="font-display text-4xl sm:text-5xl max-w-xl leading-tight">Siap menghidupkan komunitas warga Anda?</h2>
          <p className="mt-4 max-w-xl font-medium opacity-80">
            Daftar lima menit. Bayar sesuai paket di database. Langsung punya rumah digital untuk warga.
          </p>
          <Link to="/daftar" className="inline-flex items-center gap-2 mt-8 px-8 py-4 rounded-2xl bg-slate-950 text-white font-black">
            Mulai sekarang <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/10 py-10 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} E-Warga Premium · OS komunitas warga
      </footer>
    </div>
  );
};

const NeighborhoodScene: React.FC = () => (
  <div className="relative h-[460px] sm:h-[520px]">
    <div className="absolute inset-8 rounded-full border border-amber-400/20" />
    <div className="absolute inset-16 rounded-full border border-white/10 animate-pulse-ring" />
    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full bg-amber-400 text-slate-950 grid place-items-center shadow-[0_0_80px_rgba(251,191,36,0.45)]">
      <div className="text-center">
        <p className="font-black text-lg leading-none">EW</p>
        <p className="text-[9px] uppercase tracking-widest mt-1">Komunitas</p>
      </div>
    </div>
    <HouseCard className="absolute top-6 left-8 animate-floaty" title="Cluster A" meta="92 KK" icon={Building2} />
    <HouseCard className="absolute top-16 right-4 animate-floaty-slow" title="Kampung" meta="Kas hidup" icon={Trees} />
    <HouseCard className="absolute bottom-24 left-2 animate-floaty-slow" title="Kos Melati" meta="40 kamar" icon={Users} />
    <HouseCard className="absolute bottom-8 right-10 animate-floaty" title="Desa Sari" meta="Ronda aktif" icon={Shield} />
    <div className="absolute left-[38%] top-[18%] w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_16px_#34d399]" />
    <div className="absolute right-[30%] bottom-[32%] w-2 h-2 rounded-full bg-sky-400 shadow-[0_0_16px_#38bdf8]" />
  </div>
);

const HouseCard: React.FC<{ className: string; title: string; meta: string; icon: typeof Building2 }> = ({
  className,
  title,
  meta,
  icon: Icon,
}) => (
  <div className={`${className} rounded-2xl border border-white/15 bg-slate-950/80 backdrop-blur-xl px-4 py-3 shadow-2xl min-w-[148px]`}>
    <div className="flex items-center gap-3">
      <div className="w-9 h-9 rounded-xl bg-amber-400/15 text-amber-300 grid place-items-center">
        <Icon className="w-4 h-4" />
      </div>
      <div>
        <p className="text-sm font-black leading-none">{title}</p>
        <p className="text-[11px] text-slate-400 mt-1">{meta}</p>
      </div>
    </div>
  </div>
);

export default HomePage;
