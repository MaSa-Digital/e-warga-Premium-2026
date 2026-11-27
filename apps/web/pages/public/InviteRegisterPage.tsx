import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PublicNav } from '../../components/PublicNav';
import IdentityOcrPanel from '../../components/IdentityOcrPanel';
import { platformService } from '../../services/platformService';
import { OcrDocType, OcrResult } from '../../services/ocrService';
import { FamilyMember } from '../../types';

const InviteRegisterPage: React.FC = () => {
  const { token = '' } = useParams();
  const [tenant, setTenant] = useState<any>(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'manual' | 'scan'>('manual');
  const [form, setForm] = useState({
    nama: '',
    nik: '',
    noKK: '',
    email: '',
    noWhatsapp: '',
    alamat: '',
    blok: '',
    noRumah: '',
    gang: '',
    rt: '',
    rw: '',
    kelurahan: '',
    kecamatan: '',
    kota: '',
    provinsi: '',
    jenisKelamin: 'Laki-Laki',
    agama: 'Islam',
    tempatLahir: '',
    tanggalLahir: '',
    pendidikan: 'SLTA',
    pekerjaan: 'Karyawan Swasta',
    statusPerkawinan: 'Kawin',
    username: '',
    password: '',
  });
  const [members, setMembers] = useState<FamilyMember[]>([]);

  useEffect(() => {
    if (!token) return;
    platformService
      .getInvite(token)
      .then((data) => {
        setTenant(data.tenant);
        setForm((prev) => ({
          ...prev,
          rt: data.tenant?.rt || '',
          rw: data.tenant?.rw || '',
          kelurahan: data.tenant?.kelurahan || '',
          kecamatan: data.tenant?.kecamatan || '',
          kota: data.tenant?.kota || '',
          provinsi: data.tenant?.provinsi || '',
          alamat: data.tenant?.perumahan || '',
        }));
      })
      .catch((err) => setError(err.message || 'Link undangan tidak valid'));
  }, [token]);

  const set = (key: string, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const applyOcr = (result: OcrResult, type: OcrDocType) => {
    setForm((prev) => ({
      ...prev,
      noKK: result.noKK || prev.noKK,
      nama: result.nama || result.kepalaKeluarga || prev.nama,
      nik: result.nik || result.members[0]?.nik || prev.nik,
      alamat: result.alamat || prev.alamat,
      blok: result.blok || prev.blok,
      noRumah: result.noRumah || prev.noRumah,
      rt: result.rt || prev.rt,
      rw: result.rw || prev.rw,
      kelurahan: result.kelurahan || prev.kelurahan,
      kecamatan: result.kecamatan || prev.kecamatan,
      kota: result.kota || prev.kota,
      provinsi: result.provinsi || prev.provinsi,
      jenisKelamin: result.jenisKelamin || prev.jenisKelamin,
      agama: result.agama || prev.agama,
      tempatLahir: result.tempatLahir || prev.tempatLahir,
      tanggalLahir: result.tanggalLahir || prev.tanggalLahir,
      pendidikan: result.pendidikan || prev.pendidikan,
      pekerjaan: result.pekerjaan || prev.pekerjaan,
      statusPerkawinan: result.statusPerkawinan || prev.statusPerkawinan,
      username: prev.username || result.nik || result.members[0]?.nik || '',
    }));
    if (type === 'kk' && result.members.length) {
      const head = result.members.find((m) => m.peran === 'Kepala Keluarga') || result.members[0];
      setForm((prev) => ({
        ...prev,
        nama: head.nama || prev.nama,
        nik: head.nik || prev.nik,
      }));
      setMembers(
        result.members
          .filter((m) => m.nik !== head.nik)
          .map((m) => ({
            nik: m.nik,
            nama: m.nama,
            peran: m.peran === 'Kepala Keluarga' ? 'Anggota' : m.peran,
            jenisKelamin: m.jenisKelamin,
            agama: m.agama,
            tempatLahir: m.tempatLahir,
            tanggalLahir: m.tanggalLahir,
            pendidikan: m.pendidikan,
            pekerjaan: m.pekerjaan,
            statusPerkawinan: m.statusPerkawinan,
            noWhatsapp: '',
            status: 'Aktif',
          }))
      );
    }
    setMode('manual');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await platformService.registerInvite(token, {
        ...form,
        kepalaKeluarga: form.nama,
        username: form.username || form.nik,
        members: [
          {
            nik: form.nik,
            nama: form.nama,
            peran: 'Kepala Keluarga',
            jenisKelamin: form.jenisKelamin,
            agama: form.agama,
            tempatLahir: form.tempatLahir,
            tanggalLahir: form.tanggalLahir,
            pendidikan: form.pendidikan,
            pekerjaan: form.pekerjaan,
            statusPerkawinan: form.statusPerkawinan,
            noWhatsapp: form.noWhatsapp,
            status: 'Aktif',
          },
          ...members,
        ],
      });
      setDone('Pendaftaran terkirim. Status: requested. Menunggu persetujuan pengurus.');
    } catch (err: any) {
      setError(err.message || 'Pendaftaran gagal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <PublicNav />
      <div className="max-w-3xl mx-auto px-4 py-10">
        <p className="text-amber-400 text-xs font-black uppercase tracking-widest">Undangan warga</p>
        <h1 className="text-3xl font-black mt-2">{tenant?.name || tenant?.perumahan || 'Daftar sebagai warga'}</h1>
        <p className="text-slate-400 text-sm mt-2">Isi data secara manual atau scan KK / KTP. Status pendaftaran: requested, menunggu persetujuan admin.</p>

        {error && <div className="mt-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-sm">{error}</div>}
        {done && (
          <div className="mt-6 p-6 rounded-2xl bg-emerald-500/10 border border-emerald-400/30">
            <p className="font-bold text-emerald-300">{done}</p>
            <Link to="/login" className="inline-block mt-4 text-amber-400 font-bold">Kembali ke login</Link>
          </div>
        )}

        {!done && tenant && (
          <div className="mt-8 space-y-6">
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setMode('manual')} className={`py-3 rounded-2xl font-bold ${mode === 'manual' ? 'bg-amber-400 text-slate-950' : 'bg-white/5 border border-white/10'}`}>Isi manual</button>
              <button type="button" onClick={() => setMode('scan')} className={`py-3 rounded-2xl font-bold ${mode === 'scan' ? 'bg-amber-400 text-slate-950' : 'bg-white/5 border border-white/10'}`}>Scan KK / KTP</button>
            </div>

            {mode === 'scan' && (
              <div className="rounded-[28px] overflow-hidden">
                <IdentityOcrPanel inviteToken={token} onResult={applyOcr} />
              </div>
            )}

            <form onSubmit={handleSubmit} className="rounded-[28px] border border-white/10 bg-white/5 p-6 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Nama lengkap" value={form.nama} onChange={(v) => set('nama', v)} required />
                <Field label="NIK" value={form.nik} onChange={(v) => set('nik', v)} required />
                <Field label="No KK" value={form.noKK} onChange={(v) => set('noKK', v)} />
                <Field label="Email" type="email" value={form.email} onChange={(v) => set('email', v)} />
                <Field label="WhatsApp" value={form.noWhatsapp} onChange={(v) => set('noWhatsapp', v)} />
                <Field label="Jenis kelamin" value={form.jenisKelamin} onChange={(v) => set('jenisKelamin', v)} />
                <Field label="Blok" value={form.blok} onChange={(v) => set('blok', v)} />
                <Field label="No rumah" value={form.noRumah} onChange={(v) => set('noRumah', v)} />
                <Field label="Alamat" value={form.alamat} onChange={(v) => set('alamat', v)} />
                <Field label="Username" value={form.username} onChange={(v) => set('username', v)} placeholder="default: NIK" />
                <Field label="Password" type="password" value={form.password} onChange={(v) => set('password', v)} placeholder="default: 6 digit akhir NIK" />
              </div>
              {members.length > 0 && (
                <p className="text-sm text-slate-400">{members.length} anggota keluarga lain terdeteksi dari KK.</p>
              )}
              <button disabled={loading} className="w-full py-4 rounded-2xl bg-amber-400 text-slate-950 font-black disabled:opacity-60">
                {loading ? 'Mengirim...' : 'Kirim pendaftaran'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

const Field: React.FC<{ label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean; placeholder?: string }> = ({
  label, value, onChange, type = 'text', required, placeholder,
}) => (
  <label className="block">
    <span className="text-xs font-bold uppercase tracking-widest text-slate-400">{label}</span>
    <input
      type={type}
      required={required}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className="mt-2 w-full px-4 py-3 rounded-2xl bg-slate-900 border border-white/10 outline-none focus:border-amber-400"
    />
  </label>
);

export default InviteRegisterPage;
