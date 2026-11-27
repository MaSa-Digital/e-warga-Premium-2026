import React, { useEffect, useRef, useState } from 'react';
import { PanicAlert } from '../types';

const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
const DEFAULT_CENTER: [number, number] = [-6.229722, 106.860556];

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
      reject(new Error('Gagal memuat peta'));
    };
    document.body.appendChild(script);
  });
  return leafletPromise;
}

function markerColor(status: string) {
  if (status === 'active') return '#e11d48';
  if (status === 'acknowledged') return '#d97706';
  return '#059669';
}

interface PanicMapProps {
  alerts: PanicAlert[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  centerLat?: number;
  centerLng?: number;
}

const PanicMap: React.FC<PanicMapProps> = ({
  alerts,
  selectedId,
  onSelect,
  centerLat,
  centerLng,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any>(null);
  const [mapReady, setMapReady] = useState(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      const L = await loadLeaflet();
      if (cancelled || !containerRef.current || mapRef.current) return;

      const map = L.map(containerRef.current, {
        zoomControl: true,
        attributionControl: true,
      }).setView(
        [centerLat || DEFAULT_CENTER[0], centerLng || DEFAULT_CENTER[1]],
        16
      );

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap',
      }).addTo(map);

      markersRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      setMapReady(true);
      setTimeout(() => map.invalidateSize(), 200);
    };

    init().catch((error) => console.error(error));

    return () => {
      cancelled = true;
      setMapReady(false);
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markersRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = markersRef.current;
    const L = (window as any).L;
    if (!map || !group || !L) return;

    group.clearLayers();
    const withCoords = alerts.filter(
      (alert) => alert.latitude != null && alert.longitude != null
    );

    withCoords.forEach((alert) => {
      const color = markerColor(alert.status);
      const isSelected = alert.id === selectedId;
      const icon = L.divIcon({
        className: '',
        html: `<div style="
          width:${isSelected ? 28 : 20}px;
          height:${isSelected ? 28 : 20}px;
          border-radius:9999px;
          background:${color};
          border:3px solid white;
          box-shadow:0 0 0 ${alert.status === 'active' ? '8px' : '0'} ${color}55, 0 2px 8px rgba(0,0,0,.35);
          ${alert.status === 'active' ? 'animation: panic-pulse 1.4s ease-out infinite;' : ''}
        "></div>`,
        iconSize: [isSelected ? 28 : 20, isSelected ? 28 : 20],
        iconAnchor: [isSelected ? 14 : 10, isSelected ? 14 : 10],
      });

      const marker = L.marker([alert.latitude, alert.longitude], { icon });
      marker.bindPopup(
        `<strong>${alert.userName}</strong><br/>${alert.address || 'Lokasi GPS'}<br/><span style="color:${color}">${alert.status.toUpperCase()}</span>`
      );
      marker.on('click', () => onSelectRef.current?.(alert.id));
      group.addLayer(marker);
    });

    const selected = withCoords.find((alert) => alert.id === selectedId);
    if (selected) {
      map.setView([selected.latitude, selected.longitude], Math.max(map.getZoom(), 17), { animate: true });
    } else if (withCoords.length > 1) {
      const bounds = L.latLngBounds(withCoords.map((alert) => [alert.latitude, alert.longitude]));
      map.fitBounds(bounds.pad(0.25));
    } else if (withCoords.length === 1) {
      map.setView([withCoords[0].latitude, withCoords[0].longitude], 17);
    } else if (centerLat && centerLng) {
      map.setView([centerLat, centerLng], 16);
    }

    setTimeout(() => map.invalidateSize(), 80);
  }, [alerts, selectedId, centerLat, centerLng, mapReady]);

  return (
    <div className="relative w-full h-full min-h-[420px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
      <div ref={containerRef} className="absolute inset-0 z-0" />
      <style>{`
        @keyframes panic-pulse {
          0% { box-shadow: 0 0 0 0 #e11d4888; }
          70% { box-shadow: 0 0 0 14px #e11d4800; }
          100% { box-shadow: 0 0 0 0 #e11d4800; }
        }
        .leaflet-container { height: 100%; width: 100%; background: #e2e8f0; font-family: inherit; }
      `}</style>
    </div>
  );
};

export default PanicMap;
