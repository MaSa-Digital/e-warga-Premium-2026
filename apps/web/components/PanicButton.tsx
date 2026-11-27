import React, { useState } from 'react';
import { sheetService } from '../services/sheetService';
import { useProfile } from '../context/ProfileContext';

type SendState = 'idle' | 'locating' | 'sending' | 'success' | 'error';

function getCurrentPosition(): Promise<GeolocationPosition | null> {
  if (!navigator.geolocation) return Promise.resolve(null);
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(pos),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  });
}

const PanicButton: React.FC = () => {
  const { profile } = useProfile();
  const [isOpen, setIsOpen] = useState(false);
  const [state, setState] = useState<SendState>('idle');
  const [errorText, setErrorText] = useState('');
  const [hasLocation, setHasLocation] = useState(true);

  const reset = () => {
    setIsOpen(false);
    setState('idle');
    setErrorText('');
    setHasLocation(true);
  };

  const handleSend = async () => {
    setState('locating');
    setErrorText('');
    const position = await getCurrentPosition();
    setHasLocation(Boolean(position));
    setState('sending');

    try {
      await sheetService.triggerPanic({
        latitude: position?.coords.latitude ?? null,
        longitude: position?.coords.longitude ?? null,
        accuracy: position?.coords.accuracy ?? null,
        phone: profile.phone && profile.phone !== '-' ? profile.phone : undefined,
        message: 'DARURAT',
      });
      setState('success');
    } catch (error: any) {
      setState('error');
      setErrorText(error?.message || 'Gagal mengirim sinyal darurat.');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold shadow-lg shadow-rose-600/30 transition-all"
      >
        <span className="relative flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-white" />
        </span>
        <span className="text-sm tracking-wide">DARURAT</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={state === 'sending' || state === 'locating' ? undefined : reset} />
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden">
            <div className="bg-rose-600 px-6 py-5 text-white">
              <p className="text-xs font-bold uppercase tracking-widest opacity-80">Sinyal Darurat</p>
              <h3 className="text-2xl font-black mt-1">Darurat</h3>
            </div>

            <div className="p-6 space-y-4">
              {state === 'success' ? (
                <div className="space-y-3">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-2xl font-black mx-auto">✓</div>
                  <p className="text-center font-bold text-slate-900">Sinyal darurat terkirim</p>
                  <p className="text-center text-sm text-slate-500">
                    {hasLocation
                      ? 'Posisi GPS Anda sudah dikirim ke petugas keamanan.'
                      : 'Sinyal terkirim tanpa GPS (izin lokasi ditolak atau tidak tersedia). Petugas tetap menerima peringatan.'}
                  </p>
                  <button
                    type="button"
                    onClick={reset}
                    className="w-full py-3 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800"
                  >
                    Tutup
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Tombol ini akan mengirim <strong>sinyal darurat</strong> beserta <strong>posisi GPS</strong> Anda
                    ke petugas keamanan. Gunakan hanya jika benar-benar dalam keadaan darurat.
                  </p>
                  {state === 'error' && (
                    <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-3 py-2">{errorText}</p>
                  )}
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={reset}
                      disabled={state === 'locating' || state === 'sending'}
                      className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 disabled:opacity-50"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleSend}
                      disabled={state === 'locating' || state === 'sending'}
                      className="flex-1 py-3 rounded-xl bg-rose-600 text-white font-bold hover:bg-rose-500 disabled:opacity-70"
                    >
                      {state === 'locating' ? 'Mengambil GPS...' : state === 'sending' ? 'Mengirim...' : 'Kirim Darurat'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default PanicButton;
