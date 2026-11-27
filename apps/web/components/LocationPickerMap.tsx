import React, { useEffect, useRef, useState, useCallback } from 'react';
import { MapPin, Navigation, Search, Loader2, Copy, Check, Info, ZoomIn, ZoomOut, Compass } from 'lucide-react';

const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
const DEFAULT_CENTER: [number, number] = [-6.229722, 106.860556]; // Bekasi default

let leafletPromise: Promise<any> | null = null;

function loadLeaflet(): Promise<any> {
  if ((window as any).L) return Promise.resolve((window as any).L);
  if (leafletPromise) return leafletPromise;

  leafletPromise = new Promise((resolve, reject) => {
    if (!document.querySelector(`link[href="${LEAFLET_CSS}"]`)) {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = LEAFLET_CSS;
      document.head.appendChild(css);
    }
    const script = document.createElement('script');
    script.src = LEAFLET_JS;
    script.async = true;
    script.onload = () => resolve((window as any).L);
    script.onerror = () => {
      leafletPromise = null;
      reject(new Error('Gagal memuat peta Leaflet'));
    };
    document.body.appendChild(script);
  });
  return leafletPromise;
}

interface LocationPickerMapProps {
  latitude?: number | null;
  longitude?: number | null;
  onChange: (lat: number, lng: number) => void;
  addressHint?: string;
  label?: string;
  radiusMeters?: number;
}

export const LocationPickerMap: React.FC<LocationPickerMapProps> = ({
  latitude,
  longitude,
  onChange,
  addressHint = '',
  label = 'Titik Koordinat Kantor / Wilayah RT',
  radiusMeters = 200,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const circleRef = useRef<any>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const curLat = typeof latitude === 'number' && !isNaN(latitude) ? latitude : DEFAULT_CENTER[0];
  const curLng = typeof longitude === 'number' && !isNaN(longitude) ? longitude : DEFAULT_CENTER[1];

  const updateLocation = useCallback(
    (lat: number, lng: number, updateView = true) => {
      const roundedLat = parseFloat(lat.toFixed(6));
      const roundedLng = parseFloat(lng.toFixed(6));
      onChange(roundedLat, roundedLng);

      if (mapRef.current && (window as any).L) {
        const L = (window as any).L;
        const newPos = [roundedLat, roundedLng];

        if (markerRef.current) {
          markerRef.current.setLatLng(newPos);
        } else {
          markerRef.current = L.marker(newPos, {
            draggable: true,
            title: 'Geser pin untuk memindahkan lokasi',
          }).addTo(mapRef.current);

          markerRef.current.on('dragend', (e: any) => {
            const pos = e.target.getLatLng();
            updateLocation(pos.lat, pos.lng, false);
          });
        }

        if (circleRef.current) {
          circleRef.current.setLatLng(newPos);
          circleRef.current.setRadius(radiusMeters);
        } else {
          circleRef.current = L.circle(newPos, {
            radius: radiusMeters,
            color: '#f59e0b',
            fillColor: '#f59e0b',
            fillOpacity: 0.12,
            weight: 2,
            dashArray: '5, 5',
          }).addTo(mapRef.current);
        }

        if (updateView) {
          mapRef.current.setView(newPos, mapRef.current.getZoom() || 16);
        }
      }
    },
    [onChange, radiusMeters]
  );

  useEffect(() => {
    let isCancelled = false;

    const initMap = async () => {
      try {
        const L = await loadLeaflet();
        if (isCancelled || !containerRef.current || mapRef.current) return;

        // Custom icon styling for better visibility
        const customIcon = L.divIcon({
          className: 'custom-map-pin',
          html: `
            <div style="position: relative; display: flex; align-items: center; justify-content: center;">
              <div style="background-color: #0f172a; color: #f59e0b; width: 38px; height: 38px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 14px rgba(0,0,0,0.3); border: 3px solid #ffffff;">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
              </div>
            </div>
          `,
          iconSize: [38, 38],
          iconAnchor: [19, 38],
          popupAnchor: [0, -38],
        });

        const map = L.map(containerRef.current, {
          zoomControl: false,
          attributionControl: true,
        }).setView([curLat, curLng], 16);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap contributors',
        }).addTo(map);

        L.control.zoom({ position: 'topright' }).addTo(map);

        // Marker setup
        const marker = L.marker([curLat, curLng], {
          icon: customIcon,
          draggable: true,
          title: 'Geser marker untuk memindahkan posisi',
        }).addTo(map);

        marker.bindPopup(`
          <div style="font-family: inherit; font-size: 12px; font-weight: bold; color: #0f172a; padding: 2px 4px;">
            🏢 Lokasi Kantor / Sekretariat RT
            <div style="font-size: 10px; font-weight: normal; color: #64748b; margin-top: 2px;">
              Lat: ${curLat.toFixed(6)}, Lng: ${curLng.toFixed(6)}
            </div>
          </div>
        `);

        marker.on('dragend', (e: any) => {
          const pos = e.target.getLatLng();
          updateLocation(pos.lat, pos.lng, false);
        });

        // Circle radius setup
        const circle = L.circle([curLat, curLng], {
          radius: radiusMeters,
          color: '#f59e0b',
          fillColor: '#f59e0b',
          fillOpacity: 0.12,
          weight: 2,
          dashArray: '5, 5',
        }).addTo(map);

        // Click anywhere on map to reposition
        map.on('click', (e: any) => {
          updateLocation(e.latlng.lat, e.latlng.lng, false);
        });

        mapRef.current = map;
        markerRef.current = marker;
        circleRef.current = circle;
        setMapLoaded(true);

        setTimeout(() => {
          if (mapRef.current) mapRef.current.invalidateSize();
        }, 300);
      } catch (err) {
        console.error('Error initializing map:', err);
      }
    };

    initMap();

    return () => {
      isCancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
        circleRef.current = null;
      }
    };
  }, []);

  // Update marker position if external lat/lng change
  useEffect(() => {
    if (mapLoaded && mapRef.current && markerRef.current && circleRef.current) {
      if (typeof latitude === 'number' && typeof longitude === 'number') {
        const markerPos = markerRef.current.getLatLng();
        if (
          Math.abs(markerPos.lat - latitude) > 0.00001 ||
          Math.abs(markerPos.lng - longitude) > 0.00001
        ) {
          const newPos = [latitude, longitude];
          markerRef.current.setLatLng(newPos);
          circleRef.current.setLatLng(newPos);
          mapRef.current.panTo(newPos);
        }
      }
    }
  }, [latitude, longitude, mapLoaded]);

  // Geolocation Handler
  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Perangkat Anda tidak mendukung fitur Geolocation / GPS');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const { latitude: gpsLat, longitude: gpsLng } = pos.coords;
        updateLocation(gpsLat, gpsLng, true);
      },
      (err) => {
        setIsLocating(false);
        alert('Gagal mendeteksi lokasi GPS. Pastikan izin lokasi telah diaktifkan di browser.');
        console.warn('Geolocation error:', err);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Search Address lookup using Nominatim (OpenStreetMap)
  const handleSearchAddress = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = (searchQuery || addressHint || '').trim();
    if (!query) return;

    setIsSearching(true);
    setSearchError(null);
    try {
      const endpoint = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        query + ', Indonesia'
      )}&limit=1`;
      const res = await fetch(endpoint, {
        headers: { 'Accept-Language': 'id,en' },
      });
      const data = await res.json();

      if (data && data.length > 0) {
        const first = data[0];
        const newLat = parseFloat(first.lat);
        const newLng = parseFloat(first.lon);
        updateLocation(newLat, newLng, true);
        setSearchQuery(first.display_name.split(',')[0]);
      } else {
        setSearchError('Lokasi tidak ditemukan. Coba masukkan nama perumahan, kelurahan, atau kota.');
      }
    } catch (err) {
      setSearchError('Gagal mencari lokasi online. Silakan klik langsung pada peta.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleCopyCoords = () => {
    navigator.clipboard.writeText(`${curLat}, ${curLng}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-bold text-slate-700 uppercase flex items-center gap-1.5">
          <Compass className="w-4 h-4 text-amber-500" />
          {label}
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyCoords}
            className="text-[11px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1"
            title="Salin Koordinat"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            {copied ? 'Tersalin!' : `${curLat.toFixed(5)}, ${curLng.toFixed(5)}`}
          </button>
          <button
            type="button"
            onClick={handleGetCurrentLocation}
            disabled={isLocating}
            className="text-[11px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 disabled:opacity-50"
          >
            {isLocating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Navigation className="w-3 h-3 text-amber-600" />}
            GPS Saya
          </button>
        </div>
      </div>

      {/* Search Input Bar */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSearchAddress();
              }
            }}
            placeholder={addressHint ? `Cari alamat (contoh: ${addressHint})` : 'Ketik nama jalan, perumahan, kelurahan...'}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-amber-500 bg-white text-slate-800"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        </div>
        <button
          type="button"
          onClick={() => handleSearchAddress()}
          disabled={isSearching}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shrink-0 disabled:opacity-50"
        >
          {isSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Cari Peta'}
        </button>
      </div>

      {searchError && (
        <div className="p-2.5 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-700 font-medium">
          {searchError}
        </div>
      )}

      {/* Map Container */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-inner bg-slate-100">
        <div ref={containerRef} className="w-full h-72 md:h-80 z-0" />

        {/* Floating Instruction Overlay */}
        <div className="absolute bottom-2.5 left-2.5 z-[1000] bg-slate-900/80 backdrop-blur-md text-white px-3 py-1.5 rounded-xl text-[11px] flex items-center gap-2 pointer-events-none border border-white/10 shadow-lg">
          <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>Klik peta atau geser pin marker untuk mengubah posisi kantor RT.</span>
        </div>
      </div>

      {/* Lat & Lng Manual Inputs */}
      <div className="grid grid-cols-2 gap-3 pt-1">
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-slate-500 uppercase">Latitude (Lintang)</label>
          <input
            type="number"
            step="any"
            value={latitude !== null && latitude !== undefined ? latitude : ''}
            onChange={(e) => {
              const val = e.target.value === '' ? null : parseFloat(e.target.value);
              if (val !== null && !isNaN(val)) {
                updateLocation(val, curLng, true);
              }
            }}
            placeholder="-6.229722"
            className="w-full px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-mono outline-none focus:border-amber-500 bg-white text-slate-900"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-slate-500 uppercase">Longitude (Bujur)</label>
          <input
            type="number"
            step="any"
            value={longitude !== null && longitude !== undefined ? longitude : ''}
            onChange={(e) => {
              const val = e.target.value === '' ? null : parseFloat(e.target.value);
              if (val !== null && !isNaN(val)) {
                updateLocation(curLat, val, true);
              }
            }}
            placeholder="106.860556"
            className="w-full px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-mono outline-none focus:border-amber-500 bg-white text-slate-900"
          />
        </div>
      </div>
    </div>
  );
};

export default LocationPickerMap;
