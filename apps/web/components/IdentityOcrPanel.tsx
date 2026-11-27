import React, { useRef, useState } from 'react';
import { Camera, IdCard, Loader2, ScanLine, Upload } from 'lucide-react';
import { scanIdentityDocument, type OcrDocType, type OcrResult } from '../services/ocrService';

interface IdentityOcrPanelProps {
  onResult: (result: OcrResult, type: OcrDocType) => void;
  inviteToken?: string;
}

const IdentityOcrPanel: React.FC<IdentityOcrPanelProps> = ({ onResult, inviteToken }) => {
  const [docType, setDocType] = useState<OcrDocType>('kk');
  const [preview, setPreview] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const pickFile = (next: File | null) => {
    if (!next) return;
    if (preview) URL.revokeObjectURL(preview);
    setFile(next);
    setPreview(URL.createObjectURL(next));
    setError('');
  };

  const handleScan = async () => {
    if (!file) {
      setError('Unggah foto KTP atau KK terlebih dahulu.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await scanIdentityDocument(docType, file, inviteToken);
      onResult(result, docType);
    } catch (err: any) {
      setError(err?.message || 'Gagal membaca dokumen.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5 space-y-4">
      <div>
        <p className="text-xs font-black uppercase tracking-widest text-amber-700">Scan dokumen</p>
        <h3 className="text-base font-bold text-slate-900 mt-1">Isi otomatis dari foto KTP atau KK</h3>
        <p className="text-xs text-slate-500 mt-1">Pilih jenis dokumen, unggah foto yang jelas, lalu baca. Cek hasilnya sebelum disimpan.</p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setDocType('kk')}
          className={`flex items-center justify-center gap-2 px-3 py-3 rounded-xl text-sm font-bold border ${docType === 'kk' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'}`}
        >
          <ScanLine className="w-4 h-4" /> Kartu Keluarga
        </button>
        <button
          type="button"
          onClick={() => setDocType('ktp')}
          className={`flex items-center justify-center gap-2 px-3 py-3 rounded-xl text-sm font-bold border ${docType === 'ktp' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'}`}
        >
          <IdCard className="w-4 h-4" /> KTP
        </button>
      </div>

      {preview ? (
        <img src={preview} alt="Pratinjau dokumen" className="w-full max-h-48 object-contain rounded-xl border border-white bg-white" />
      ) : (
        <div className="rounded-xl border border-dashed border-amber-300 bg-white/70 py-8 text-center text-sm text-slate-400">
          Belum ada foto {docType === 'kk' ? 'KK' : 'KTP'}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => galleryRef.current?.click()} className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-700">
          <Upload className="w-4 h-4" /> Galeri
        </button>
        <button type="button" onClick={() => cameraRef.current?.click()} className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-700">
          <Camera className="w-4 h-4" /> Kamera
        </button>
      </div>
      <input ref={galleryRef} type="file" accept="image/*" className="hidden" onChange={(e) => pickFile(e.target.files?.[0] || null)} />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => pickFile(e.target.files?.[0] || null)} />

      {error && <p className="text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2">{error}</p>}

      <button
        type="button"
        onClick={handleScan}
        disabled={busy}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-amber-500 text-slate-950 font-black disabled:opacity-60"
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanLine className="w-4 h-4" />}
        {busy ? 'Membaca dokumen...' : `Baca ${docType === 'kk' ? 'KK' : 'KTP'}`}
      </button>
    </section>
  );
};

export default IdentityOcrPanel;
