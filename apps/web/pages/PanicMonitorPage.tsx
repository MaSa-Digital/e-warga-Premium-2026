import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, MapPin, Navigation, Phone, RefreshCw, ShieldAlert } from 'lucide-react';
import { sheetService } from '../services/sheetService';
import { PanicAlert, PanicAlertStatus } from '../types';
import { useProfile } from '../context/ProfileContext';
import PanicMap from '../components/PanicMap';

const MONITOR_ROLES = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'satpam'];
const POLL_MS = 5000;

const STATUS_LABEL: Record<PanicAlertStatus, string> = {
  active: 'Darurat',
  acknowledged: 'Ditangani',
  resolved: 'Selesai',
};

function formatTime(value?: string | null) {
  if (!value) return '-';
  return new Date(value).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function mapsUrl(lat?: number | null, lng?: number | null) {
  if (lat == null || lng == null) return null;
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

function playAlertBeep() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 880;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // ignore audio errors
  }
}

const PanicMonitorPage: React.FC = () => {
  const { profile } = useProfile();
  const canMonitor = MONITOR_ROLES.includes(profile.role);
  const [alerts, setAlerts] = useState<PanicAlert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | PanicAlertStatus>('active');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const knownActiveIds = useRef<Set<string>>(new Set());
  const hasLoaded = useRef(false);

  const fetchAlerts = useCallback(async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const data = await sheetService.getPanicAlerts();
      const nextActive = new Set(data.filter((item) => item.status === 'active').map((item) => item.id));
      if (hasLoaded.current) {
        for (const id of nextActive) {
          if (!knownActiveIds.current.has(id)) {
            playAlertBeep();
            break;
          }
        }
      }
      knownActiveIds.current = nextActive;
      hasLoaded.current = true;
      setAlerts(data);
      setActionError('');
    } catch (error: any) {
      setActionError(error?.message || 'Gagal memuat sinyal darurat.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!canMonitor) return;
    fetchAlerts();
    const timer = window.setInterval(() => fetchAlerts(true), POLL_MS);
    return () => window.clearInterval(timer);
  }, [canMonitor, fetchAlerts]);

  const stats = useMemo(() => ({
    active: alerts.filter((item) => item.status === 'active').length,
    acknowledged: alerts.filter((item) => item.status === 'acknowledged').length,
    resolved: alerts.filter((item) => item.status === 'resolved').length,
    total: alerts.length,
  }), [alerts]);

  const visibleAlerts = useMemo(() => {
    if (filter === 'all') return alerts;
    return alerts.filter((item) => item.status === filter);
  }, [alerts, filter]);

  const selected = alerts.find((item) => item.id === selectedId) || visibleAlerts[0] || null;

  useEffect(() => {
    if (selected && selected.id !== selectedId) {
      setSelectedId(selected.id);
    }
  }, [selected, selectedId]);

  const handleAcknowledge = async (id: string) => {
    try {
      const updated = await sheetService.acknowledgePanic(id);
      setAlerts((prev) => prev.map((item) => (item.id === id ? updated : item)));
    } catch (error: any) {
      setActionError(error?.message || 'Gagal menandai ditangani.');
    }
  };

  const handleResolve = async (id: string) => {
    try {
      const updated = await sheetService.resolvePanic(id);
      setAlerts((prev) => prev.map((item) => (item.id === id ? updated : item)));
    } catch (error: any) {
      setActionError(error?.message || 'Gagal menyelesaikan sinyal.');
    }
  };

  if (!canMonitor) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
        <ShieldAlert className="w-10 h-10 text-slate-400 mx-auto mb-3" />
        <h1 className="text-xl font-bold text-slate-900">Akses ditolak</h1>
        <p className="text-slate-500 mt-1">Hanya petugas keamanan yang dapat memantau sinyal darurat.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-rose-200 border-t-rose-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Monitoring Darurat</h1>
          <p className="text-slate-500">Pantau sinyal darurat warga secara langsung beserta posisi GPS.</p>
        </div>
        <button
          type="button"
          onClick={() => fetchAlerts()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          Segarkan
        </button>
      </div>

      {actionError && (
        <div className="bg-rose-50 text-rose-700 text-sm rounded-xl px-4 py-3 border border-rose-100">{actionError}</div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Aktif</p>
          <p className={`text-2xl font-black ${stats.active > 0 ? 'text-rose-600' : 'text-slate-900'}`}>{stats.active}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Ditangani</p>
          <p className="text-2xl font-black text-amber-600">{stats.acknowledged}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Selesai</p>
          <p className="text-2xl font-black text-emerald-600">{stats.resolved}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Total</p>
          <p className="text-2xl font-black text-slate-900">{stats.total}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <div className="xl:col-span-3 space-y-3">
          <PanicMap
            alerts={visibleAlerts}
            selectedId={selected?.id}
            onSelect={setSelectedId}
            centerLat={profile.latitude}
            centerLng={profile.longitude}
          />
          {visibleAlerts.filter((item) => item.latitude == null || item.longitude == null).length > 0 && (
            <p className="text-xs text-slate-500">
              Beberapa sinyal tidak punya koordinat GPS (izin lokasi ditolak). Data tetap tampil di daftar.
            </p>
          )}
        </div>

        <div className="xl:col-span-2 space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['active', 'acknowledged', 'resolved', 'all'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  filter === key ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                {key === 'all' ? 'Semua' : STATUS_LABEL[key]}
              </button>
            ))}
          </div>

          <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
            {visibleAlerts.length === 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
                <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                Tidak ada sinyal pada filter ini.
              </div>
            )}

            {visibleAlerts.map((alert) => {
              const isSelected = selected?.id === alert.id;
              const nav = mapsUrl(alert.latitude, alert.longitude);
              return (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => setSelectedId(alert.id)}
                  className={`w-full text-left bg-white rounded-2xl border p-4 shadow-sm transition-all ${
                    isSelected ? 'border-rose-400 ring-2 ring-rose-100' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900">{alert.userName}</p>
                      <p className="text-xs text-slate-500 capitalize">{alert.userRole}</p>
                    </div>
                    <span
                      className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg ${
                        alert.status === 'active'
                          ? 'bg-rose-100 text-rose-700'
                          : alert.status === 'acknowledged'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {STATUS_LABEL[alert.status]}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 text-sm text-slate-600">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>{alert.address || 'Alamat tidak tercatat'}</span>
                    </div>
                    {alert.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>{alert.phone}</span>
                      </div>
                    )}
                    <p className="text-xs text-slate-400">{formatTime(alert.createdAt)}</p>
                    {alert.latitude != null && alert.longitude != null ? (
                      <p className="text-xs font-mono text-slate-500">
                        {alert.latitude.toFixed(6)}, {alert.longitude.toFixed(6)}
                        {alert.accuracy ? ` ±${Math.round(alert.accuracy)}m` : ''}
                      </p>
                    ) : (
                      <p className="text-xs text-amber-600">GPS tidak tersedia</p>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2" onClick={(event) => event.stopPropagation()}>
                    {nav && (
                      <a
                        href={nav}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 text-xs font-bold hover:bg-sky-100"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        Navigasi
                      </a>
                    )}
                    {alert.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => handleAcknowledge(alert.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-bold hover:bg-amber-100"
                      >
                        Terima
                      </button>
                    )}
                    {alert.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => handleResolve(alert.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Selesai
                      </button>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PanicMonitorPage;
