import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { sheetService } from '../services/sheetService';
import { useProfile } from '../context/ProfileContext';
import { Resident, MudikRecord } from '../types';
import { Map as MapIcon, Search, Home, Grid, RefreshCw, X, MapPin, Save, ChevronDown, ChevronUp, MousePointerClick, Users, Plus, Minus, Maximize } from 'lucide-react';
import { Link } from 'react-router-dom';

interface HousePin {
  id: string;
  blok: string;
  no: string;
  lat: number;
  lng: number;
  isCustomCoord: boolean;
  status: 'terisi' | 'mudik' | 'kosong';
  resident?: Resident;
  mudikInfo?: MudikRecord;
}

// Default fallback center coordinates if tenant lat/lng not set
const DEFAULT_CENTER_LAT = -6.229722;
const DEFAULT_CENTER_LNG = 106.860556;

// Schematic canvas: a fixed abstract coordinate space (not a real map projection) that every
// house's lat/lng gets plotted into. Pure HTML/CSS + React state, zero external requests —
// nothing to block, time out, or leave blank, unlike a tile-based map.
const CANVAS_W = 1400;
const CANVAS_H = 1000;
const CANVAS_PADDING = 90;
const MARKER_SIZE = 32;
const MIN_SCALE = 0.35;
const MAX_SCALE = 4;

// Function to generate relative coordinates for gangs & house numbers around tenant center
const generateHouseCoordinates = (baseLat: number, baseLng: number, blok: string, noStr: string): { lat: number; lng: number } => {
  const no = parseInt(noStr, 10) || 1;
  let latOffset = 0;
  let lngOffset = 0;

  switch (blok.toUpperCase()) {
    case 'LI':
      // Gang Li: Horizontal strip on the top
      latOffset = 0.0015;
      lngOffset = -0.0018 + no * 0.00022;
      break;
    case 'LJ':
      // Gang 1 (LJ): Vertical strip left-center
      latOffset = 0.0010 - (no % 18) * 0.00015;
      lngOffset = -0.0012 + (no > 18 ? 0.0003 : 0);
      break;
    case 'LK':
      // Gang 2 (LK): Vertical strip center
      latOffset = 0.0010 - (no % 16) * 0.00015;
      lngOffset = -0.0004 + (no > 16 ? 0.0003 : 0);
      break;
    case 'LL':
      // Gang 3 (LL): Vertical strip right-center
      latOffset = 0.0010 - (no % 18) * 0.00015;
      lngOffset = 0.0004 + (no > 18 ? 0.0003 : 0);
      break;
    case 'LM':
      // Gang 4 (LM): Vertical strip far right
      latOffset = 0.0012 - no * 0.00012;
      lngOffset = 0.0014;
      break;
    default:
      latOffset = ((no * 7) % 20) * 0.0001 - 0.001;
      lngOffset = ((no * 11) % 20) * 0.0001 - 0.001;
      break;
  }

  return {
    lat: Number((baseLat + latOffset).toFixed(6)),
    lng: Number((baseLng + lngOffset).toFixed(6))
  };
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const MapPage: React.FC = () => {
  const { profile } = useProfile();
  const [residents, setResidents] = useState<Resident[]>([]);
  const [mudikRecords, setMudikRecords] = useState<MudikRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGangFilter, setSelectedGangFilter] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedHouse, setSelectedHouse] = useState<HousePin | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(true);

  // Accordion open/close state per Gang
  const [openGangs, setOpenGangs] = useState<Record<string, boolean>>({
    'Li': true,
    'LJ': true,
    'LK': false,
    'LL': false,
    'LM': false
  });

  // Position edit mode (click or drag the selected house directly on the canvas)
  const [isEditPosMode, setIsEditPosMode] = useState(false);
  const [tempLat, setTempLat] = useState<number | null>(null);
  const [tempLng, setTempLng] = useState<number | null>(null);
  const [isSavingCoord, setIsSavingCoord] = useState(false);
  const [coordMessage, setCoordMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Pan/zoom view state for the schematic canvas
  const [view, setView] = useState({ scale: 1, tx: 0, ty: 0 });
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const userInteractedRef = useRef(false);

  // Tenant Center Coordinates (primitive values for stability)
  const tenantLat = profile?.latitude || DEFAULT_CENTER_LAT;
  const tenantLng = profile?.longitude || DEFAULT_CENTER_LNG;

  useEffect(() => {
    fetchData(true);
  }, []);

  const fetchData = async (showFullLoading = false) => {
    if (showFullLoading) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }

    try {
      const [residentsData, mudikData] = await Promise.all([
        sheetService.getResidents(),
        sheetService.getMudikRecords()
      ]);
      setResidents(residentsData);
      setMudikRecords(mudikData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  // Build house pins data based on tenant center & resident custom coords
  const housePins: HousePin[] = useMemo(() => {
    const pins: HousePin[] = [];
    const gangs = [
      { name: 'Li', count: 31 },
      { name: 'LJ', count: 36 },
      { name: 'LK', count: 32 },
      { name: 'LL', count: 36 },
      { name: 'LM', count: 24 }
    ];

    gangs.forEach((g) => {
      for (let i = 1; i <= g.count; i++) {
        const no = i.toString().padStart(2, '0');
        const resident = residents.find(
          (r) => r.blok.toLowerCase() === g.name.toLowerCase() && r.noRumah.toLowerCase() === no.toLowerCase() && r.status === 'Aktif'
        );
        const mudik = mudikRecords.find(
          (m) => m.blok.toLowerCase() === g.name.toLowerCase() && m.noRumah.toLowerCase() === no.toLowerCase() && m.status === 'Mudik'
        );

        let status: 'terisi' | 'mudik' | 'kosong' = 'kosong';
        if (mudik) status = 'mudik';
        else if (resident) status = 'terisi';

        const hasCustom = resident && resident.latitude != null && resident.longitude != null;
        let lat = tenantLat;
        let lng = tenantLng;

        if (hasCustom && resident.latitude && resident.longitude) {
          lat = resident.latitude;
          lng = resident.longitude;
        } else {
          const autoCoords = generateHouseCoordinates(tenantLat, tenantLng, g.name, no);
          lat = autoCoords.lat;
          lng = autoCoords.lng;
        }

        pins.push({
          id: `${g.name}-${no}`,
          blok: g.name,
          no,
          lat,
          lng,
          isCustomCoord: Boolean(hasCustom),
          status,
          resident,
          mudikInfo: mudik
        });
      }
    });

    return pins;
  }, [residents, mudikRecords, tenantLat, tenantLng]);

  // Group house pins by Gang for Accordion View
  const groupedGangs = useMemo(() => {
    const map: Record<string, { label: string; pins: HousePin[] }> = {
      'Li': { label: 'Gang Li', pins: [] },
      'LJ': { label: 'Gang 1 (LJ)', pins: [] },
      'LK': { label: 'Gang 2 (LK)', pins: [] },
      'LL': { label: 'Gang 3 (LL)', pins: [] },
      'LM': { label: 'Gang 4 (LM)', pins: [] }
    };

    housePins.forEach((pin) => {
      const matchGang = selectedGangFilter === 'all' || pin.blok.toLowerCase() === selectedGangFilter.toLowerCase();
      const matchStatus = selectedStatus === 'all' || pin.status === selectedStatus;

      const q = searchQuery.toLowerCase().trim();
      const matchQuery =
        !q ||
        pin.blok.toLowerCase().includes(q) ||
        pin.no.toLowerCase().includes(q) ||
        `${pin.blok} ${pin.no}`.toLowerCase().includes(q) ||
        (pin.resident?.kepalaKeluarga && pin.resident.kepalaKeluarga.toLowerCase().includes(q));

      if (matchGang && matchStatus && matchQuery) {
        if (map[pin.blok]) {
          map[pin.blok].pins.push(pin);
        }
      }
    });

    return map;
  }, [housePins, selectedGangFilter, selectedStatus, searchQuery]);

  // Flattened filtered pins for canvas rendering
  const filteredPins = useMemo(() => {
    return Object.values(groupedGangs).flatMap((g) => g.pins);
  }, [groupedGangs]);

  // Statistics
  const stats = useMemo(() => {
    const total = housePins.length;
    const terisi = housePins.filter((p) => p.status === 'terisi').length;
    const mudik = housePins.filter((p) => p.status === 'mudik').length;
    const kosong = housePins.filter((p) => p.status === 'kosong').length;

    return { total, terisi, mudik, kosong };
  }, [housePins]);

  // Bounding box over ALL houses (not just filtered) so the layout never jumps around when
  // filters/search change — only the set of visible markers changes, not the coordinate space.
  const bounds = useMemo(() => {
    if (housePins.length === 0) {
      return { minLat: tenantLat - 0.002, maxLat: tenantLat + 0.002, minLng: tenantLng - 0.002, maxLng: tenantLng + 0.002 };
    }
    const lats = housePins.map((p) => p.lat);
    const lngs = housePins.map((p) => p.lng);
    return {
      minLat: Math.min(...lats),
      maxLat: Math.max(...lats),
      minLng: Math.min(...lngs),
      maxLng: Math.max(...lngs)
    };
  }, [housePins, tenantLat, tenantLng]);

  // Project a lat/lng pair onto fixed canvas pixel coordinates, and the inverse — used both to
  // draw markers and to translate a click/drag on the canvas back into a lat/lng to save.
  const project = useCallback(
    (lat: number, lng: number) => {
      const rangeLat = bounds.maxLat - bounds.minLat || 0.001;
      const rangeLng = bounds.maxLng - bounds.minLng || 0.001;
      const x = CANVAS_PADDING + ((lng - bounds.minLng) / rangeLng) * (CANVAS_W - CANVAS_PADDING * 2);
      const y = CANVAS_PADDING + (1 - (lat - bounds.minLat) / rangeLat) * (CANVAS_H - CANVAS_PADDING * 2);
      return { x, y };
    },
    [bounds]
  );

  const unproject = useCallback(
    (x: number, y: number) => {
      const rangeLat = bounds.maxLat - bounds.minLat || 0.001;
      const rangeLng = bounds.maxLng - bounds.minLng || 0.001;
      const lng = bounds.minLng + ((x - CANVAS_PADDING) / (CANVAS_W - CANVAS_PADDING * 2)) * rangeLng;
      const lat = bounds.minLat + (1 - (y - CANVAS_PADDING) / (CANVAS_H - CANVAS_PADDING * 2)) * rangeLat;
      return { lat, lng };
    },
    [bounds]
  );

  // Soft colored lanes behind each gang's houses, purely for visual grouping/orientation.
  const gangBands = useMemo(() => {
    const byGang: Record<string, HousePin[]> = {};
    housePins.forEach((p) => {
      (byGang[p.blok] ||= []).push(p);
    });
    const pad = 34;
    return Object.entries(byGang).map(([blok, pins]) => {
      const pts = pins.map((p) => project(p.lat, p.lng));
      const xs = pts.map((p) => p.x);
      const ys = pts.map((p) => p.y);
      return {
        blok,
        x: Math.min(...xs) - pad,
        y: Math.min(...ys) - pad,
        w: Math.max(...xs) - Math.min(...xs) + pad * 2,
        h: Math.max(...ys) - Math.min(...ys) + pad * 2
      };
    });
  }, [housePins, project]);

  // Fit the whole layout inside the visible canvas area — called on mount/resize until the
  // user manually pans or zooms, after which we stop overriding their view.
  const fitToView = useCallback(() => {
    const el = canvasWrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const scale = clamp(Math.min(rect.width / CANVAS_W, rect.height / CANVAS_H) * 0.94, MIN_SCALE, MAX_SCALE);
    const tx = (rect.width - CANVAS_W * scale) / 2;
    const ty = (rect.height - CANVAS_H * scale) / 2;
    setView({ scale, tx, ty });
  }, []);

  useEffect(() => {
    fitToView();
    const el = canvasWrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      if (!userInteractedRef.current) fitToView();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fitToView]);

  // Wheel-to-zoom, centered on the cursor. Bound as a native (non-passive) listener so
  // preventDefault actually stops page scroll — React's onWheel prop is passive by default.
  useEffect(() => {
    const el = canvasWrapRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      e.preventDefault();
      userInteractedRef.current = true;
      const rect = el.getBoundingClientRect();
      const cursorX = e.clientX - rect.left;
      const cursorY = e.clientY - rect.top;
      const prev = viewRef.current;
      const factor = e.deltaY > 0 ? 0.88 : 1 / 0.88;
      const newScale = clamp(prev.scale * factor, MIN_SCALE, MAX_SCALE);
      const canvasX = (cursorX - prev.tx) / prev.scale;
      const canvasY = (cursorY - prev.ty) / prev.scale;
      setView({ scale: newScale, tx: cursorX - canvasX * newScale, ty: cursorY - canvasY * newScale });
    };
    el.addEventListener('wheel', handler, { passive: false });
    return () => el.removeEventListener('wheel', handler);
  }, []);

  const zoomBy = (factor: number) => {
    const el = canvasWrapRef.current;
    if (!el) return;
    userInteractedRef.current = true;
    const rect = el.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    setView((prev) => {
      const newScale = clamp(prev.scale * factor, MIN_SCALE, MAX_SCALE);
      const canvasX = (cx - prev.tx) / prev.scale;
      const canvasY = (cy - prev.ty) / prev.scale;
      return { scale: newScale, tx: cx - canvasX * newScale, ty: cy - canvasY * newScale };
    });
  };

  const resetView = () => {
    userInteractedRef.current = false;
    fitToView();
  };

  // Smoothly tween the view so a given canvas point ends up centered at a target scale.
  const animateViewTo = (targetScale: number, focusX: number, focusY: number, duration = 550) => {
    const el = canvasWrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const start = viewRef.current;
    const targetTx = rect.width / 2 - focusX * targetScale;
    const targetTy = rect.height / 2 - focusY * targetScale;
    const startTime = performance.now();

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setView({
        scale: start.scale + (targetScale - start.scale) * eased,
        tx: start.tx + (targetTx - start.tx) * eased,
        ty: start.ty + (targetTy - start.ty) * eased
      });
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // Canvas panning (drag on empty space) + click-to-place while editing a house's position
  const panState = useRef({ active: false, startClientX: 0, startClientY: 0, startTx: 0, startTy: 0, moved: false });

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    (e.target as Element).setPointerCapture(e.pointerId);
    panState.current = { active: true, startClientX: e.clientX, startClientY: e.clientY, startTx: view.tx, startTy: view.ty, moved: false };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = panState.current;
    if (!st.active) return;
    const dx = e.clientX - st.startClientX;
    const dy = e.clientY - st.startClientY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) st.moved = true;
    if (st.moved) {
      userInteractedRef.current = true;
      setView((v) => ({ ...v, tx: st.startTx + dx, ty: st.startTy + dy }));
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = panState.current;
    const wasPan = st.moved;
    panState.current.active = false;
    if (!wasPan && isEditPosMode && selectedHouse) {
      const rect = canvasWrapRef.current!.getBoundingClientRect();
      const localX = e.clientX - rect.left;
      const localY = e.clientY - rect.top;
      const canvasX = (localX - view.tx) / view.scale;
      const canvasY = (localY - view.ty) / view.scale;
      const { lat, lng } = unproject(canvasX, canvasY);
      moveSelectedHouseTo(lat, lng);
    }
  };

  const moveSelectedHouseTo = (lat: number, lng: number) => {
    const newLat = Number(lat.toFixed(6));
    const newLng = Number(lng.toFixed(6));
    setTempLat(newLat);
    setTempLng(newLng);
    setCoordMessage({
      type: 'success',
      text: `📍 Posisi baru dipindahkan ke (${newLat.toFixed(4)}, ${newLng.toFixed(4)})! Klik "Simpan" untuk menyimpan.`
    });
  };

  // Select house & smoothly pan/zoom the canvas to it
  const selectHouse = (pin: HousePin) => {
    setSelectedHouse(pin);
    setIsEditPosMode(false);
    setTempLat(pin.lat);
    setTempLng(pin.lng);
    setCoordMessage(null);
    setOpenGangs((prev) => ({ ...prev, [pin.blok]: true }));

    const { x, y } = project(pin.lat, pin.lng);
    userInteractedRef.current = true;
    animateViewTo(Math.max(viewRef.current.scale, 1.6), x, y);
  };

  // Dragging a house marker directly (only draggable while it's the one being edited)
  const houseDragState = useRef<{ active: boolean; canDrag: boolean; pin: HousePin | null; startClientX: number; startClientY: number; moved: boolean }>({
    active: false,
    canDrag: false,
    pin: null,
    startClientX: 0,
    startClientY: 0,
    moved: false
  });

  const handleHousePointerDown = (e: React.PointerEvent<HTMLDivElement>, pin: HousePin) => {
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    houseDragState.current = {
      active: true,
      canDrag: isEditPosMode && selectedHouse?.id === pin.id,
      pin,
      startClientX: e.clientX,
      startClientY: e.clientY,
      moved: false
    };
  };

  const handleHousePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = houseDragState.current;
    if (!st.active) return;
    const dx = e.clientX - st.startClientX;
    const dy = e.clientY - st.startClientY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) st.moved = true;
    if (st.moved && st.canDrag) {
      const rect = canvasWrapRef.current!.getBoundingClientRect();
      const localX = e.clientX - rect.left;
      const localY = e.clientY - rect.top;
      const canvasX = (localX - view.tx) / view.scale;
      const canvasY = (localY - view.ty) / view.scale;
      const { lat, lng } = unproject(canvasX, canvasY);
      setTempLat(Number(lat.toFixed(6)));
      setTempLng(Number(lng.toFixed(6)));
    }
  };

  const handleHousePointerUp = () => {
    const st = houseDragState.current;
    st.active = false;
    if (!st.pin) return;
    if (!st.moved) {
      selectHouse(st.pin);
    } else if (st.canDrag) {
      setCoordMessage({ type: 'success', text: '📍 Posisi baru dipindahkan! Klik "Simpan" untuk menyimpan.' });
    }
  };

  // Toggle Accordion Group
  const toggleGangAccordion = (gangKey: string) => {
    setOpenGangs((prev) => ({ ...prev, [gangKey]: !prev[gangKey] }));
  };

  // Toggle Edit Position Mode
  const handleToggleEditPosMode = (enable: boolean) => {
    setIsEditPosMode(enable);
    setCoordMessage(
      enable
        ? { type: 'success', text: '📍 Mode edit aktif — klik di mana saja pada denah, atau geser langsung icon rumah, untuk memindahkan posisinya.' }
        : null
    );
  };

  // Handle saving lat & lng for resident to system/database
  const handleSaveCoordinates = async () => {
    if (!selectedHouse) return;

    if (tempLat === null || tempLng === null || isNaN(tempLat) || isNaN(tempLng)) {
      setCoordMessage({ type: 'error', text: 'Format Latitude & Longitude tidak valid.' });
      return;
    }

    setIsSavingCoord(true);
    setCoordMessage(null);

    try {
      if (selectedHouse.resident) {
        const updatedResident: Resident = {
          ...selectedHouse.resident,
          latitude: tempLat,
          longitude: tempLng
        };
        await sheetService.updateResident(updatedResident);
      } else {
        const newResident: Resident = {
          id: `RES-${Date.now()}`,
          noKK: '',
          statusKK: 'Lainnya',
          statusRumah: 'Kosong',
          alamat: `${profile?.perumahan || 'Perumahan'}, Blok ${selectedHouse.blok} No. ${selectedHouse.no}`,
          blok: selectedHouse.blok,
          noRumah: selectedHouse.no,
          rt: profile?.rt || '011',
          rw: profile?.rw || '008',
          kelurahan: '',
          kecamatan: '',
          kota: '',
          provinsi: '',
          kepalaKeluarga: `Rumah Kosong (${selectedHouse.blok} ${selectedHouse.no})`,
          members: [],
          noWhatsapp: '',
          status: 'Aktif',
          latitude: tempLat,
          longitude: tempLng
        };
        await sheetService.addResident(newResident);
      }

      setCoordMessage({ type: 'success', text: '✓ Posisi marking rumah berhasil disimpan ke sistem!' });
      setIsEditPosMode(false);

      await fetchData(false);
    } catch (error) {
      console.error('Error saving coordinates:', error);
      setCoordMessage({ type: 'error', text: 'Gagal menyimpan koordinat rumah ke database.' });
    } finally {
      setIsSavingCoord(false);
    }
  };

  const renderHouseMarker = (pin: HousePin) => {
    const isSelected = selectedHouse?.id === pin.id;
    const displayLat = isSelected && tempLat !== null ? tempLat : pin.lat;
    const displayLng = isSelected && tempLng !== null ? tempLng : pin.lng;
    const { x, y } = project(displayLat, displayLng);

    let circleColor = 'bg-slate-600 border-slate-400';
    let badgeColor = 'bg-slate-800';
    if (pin.status === 'terisi') {
      circleColor = pin.isCustomCoord ? 'bg-emerald-600 border-emerald-300' : 'bg-emerald-500 border-emerald-300';
      badgeColor = 'bg-emerald-800';
    } else if (pin.status === 'mudik') {
      circleColor = 'bg-rose-600 border-rose-300';
      badgeColor = 'bg-rose-800';
    }

    const canDragThis = isEditPosMode && isSelected;

    return (
      <div
        key={pin.id}
        onPointerDown={(e) => handleHousePointerDown(e, pin)}
        onPointerMove={handleHousePointerMove}
        onPointerUp={handleHousePointerUp}
        className="absolute select-none"
        style={{
          left: x,
          top: y,
          transform: 'translate(-50%, -50%)',
          zIndex: isSelected ? 30 : 10,
          cursor: canDragThis ? 'grab' : 'pointer',
          touchAction: 'none'
        }}
      >
        <div className={`relative transition-transform ${isSelected ? 'scale-125' : 'hover:scale-110'}`} style={{ width: MARKER_SIZE, height: MARKER_SIZE }}>
          <div
            className={`w-full h-full rounded-full border-2 ${circleColor} shadow-lg flex items-center justify-center text-white ${
              isSelected ? 'ring-4 ring-amber-400 animate-pulse' : ''
            }`}
          >
            <Home className="w-4 h-4" />
          </div>
          <div
            className={`absolute top-full left-1/2 -translate-x-1/2 mt-0.5 ${badgeColor} text-white font-extrabold text-[9px] px-1.5 py-0.5 rounded-md shadow-md border border-white/50 whitespace-nowrap`}
          >
            {pin.blok} {pin.no}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[10px] font-extrabold uppercase tracking-wide shadow-sm shadow-emerald-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
              Denah Schematic
            </span>
            {isRefreshing && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold">
                <RefreshCw className="w-3 h-3 animate-spin" /> Sinkronisasi...
              </span>
            )}
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-md shadow-slate-900/20">
              <MapIcon className="w-4.5 h-4.5" />
            </span>
            Denah Perumahan
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {profile?.perumahan || 'Area Tenant'} · <span className="font-semibold text-slate-700">{stats.total}</span> rumah terpetakan
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/app/denah-old"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 rounded-xl text-xs font-bold shadow-sm transition-all"
          >
            <Grid className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden sm:inline">Matriks Lama</span>
          </Link>
          <button
            onClick={() => fetchData(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Immersive Schematic Denah Card */}
      <div className="relative rounded-3xl border border-slate-200/70 shadow-xl shadow-slate-300/30 overflow-hidden h-[78vh] min-h-[560px]">
        {/* Loading Overlay */}
        {isLoading && (
          <div className="absolute inset-0 bg-white/85 backdrop-blur-sm z-[600] flex flex-col items-center justify-center gap-3">
            <div className="relative w-11 h-11">
              <div className="absolute inset-0 rounded-full border-4 border-slate-200"></div>
              <div className="absolute inset-0 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin"></div>
            </div>
            <p className="text-sm font-bold text-slate-700">Memuat data warga...</p>
          </div>
        )}

        {/* Schematic Canvas (pure HTML/CSS, no external tiles — pan with drag, zoom with wheel) */}
        <div
          ref={canvasWrapRef}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          className={`absolute inset-0 z-0 overflow-hidden batik-dots bg-slate-50 ${
            isEditPosMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
          }`}
          style={{ touchAction: 'none' }}
        >
          <div
            className="absolute top-0 left-0"
            style={{
              width: CANVAS_W,
              height: CANVAS_H,
              transform: `translate(${view.tx}px, ${view.ty}px) scale(${view.scale})`,
              transformOrigin: '0 0'
            }}
          >
            {gangBands.map((band) => (
              <div
                key={band.blok}
                className="absolute rounded-2xl border border-slate-200/70 bg-white/50"
                style={{ left: band.x, top: band.y, width: band.w, height: band.h }}
              >
                <span className="absolute -top-6 left-2 text-[11px] font-extrabold text-slate-400 uppercase tracking-wide whitespace-nowrap">
                  Gang {band.blok}
                </span>
              </div>
            ))}

            {filteredPins.map((pin) => renderHouseMarker(pin))}
          </div>
        </div>

        {/* Zoom Controls (bottom-right) */}
        <div className="absolute bottom-4 right-4 z-[390] flex flex-col gap-1.5">
          <button
            onClick={() => zoomBy(1.25)}
            className="w-9 h-9 rounded-xl bg-white/90 backdrop-blur-xl border border-white/60 shadow-lg flex items-center justify-center text-slate-700 hover:bg-white transition-all"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            onClick={() => zoomBy(0.8)}
            className="w-9 h-9 rounded-xl bg-white/90 backdrop-blur-xl border border-white/60 shadow-lg flex items-center justify-center text-slate-700 hover:bg-white transition-all"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            onClick={resetView}
            title="Reset tampilan"
            className="w-9 h-9 rounded-xl bg-white/90 backdrop-blur-xl border border-white/60 shadow-lg flex items-center justify-center text-slate-500 hover:bg-white transition-all"
          >
            <Maximize className="w-4 h-4" />
          </button>
        </div>

        {/* Top Overlay Bar: floating search + filters + drawer toggle */}
        <div className="absolute top-4 left-4 right-4 z-[400] flex flex-wrap items-start gap-2">
          <div className="flex-1 min-w-[220px] max-w-md flex items-center gap-2 bg-white/90 backdrop-blur-xl border border-white/60 rounded-2xl shadow-lg shadow-slate-900/5 px-3.5 py-2.5">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari warga, blok, no rumah..."
              className="w-full bg-transparent text-xs font-medium outline-none placeholder:text-slate-400 text-slate-800"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-600 shrink-0">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 bg-white/90 backdrop-blur-xl border border-white/60 rounded-2xl shadow-lg shadow-slate-900/5 px-2 py-1">
            <select
              value={selectedGangFilter}
              onChange={(e) => setSelectedGangFilter(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-700 outline-none px-1.5 py-2 cursor-pointer"
            >
              <option value="all">Semua Gang</option>
              <option value="Li">Gang Li</option>
              <option value="LJ">Gang 1</option>
              <option value="LK">Gang 2</option>
              <option value="LL">Gang 3</option>
              <option value="LM">Gang 4</option>
            </select>
            <div className="w-px h-4 bg-slate-200"></div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-700 outline-none px-1.5 py-2 cursor-pointer"
            >
              <option value="all">Semua Status</option>
              <option value="terisi">Terisi</option>
              <option value="mudik">Mudik</option>
              <option value="kosong">Kosong</option>
            </select>
          </div>

          <button
            onClick={() => setIsDrawerOpen((v) => !v)}
            className={`ml-auto inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold shadow-lg transition-all ${
              isDrawerOpen
                ? 'bg-slate-900 text-white shadow-slate-900/20'
                : 'bg-white/90 backdrop-blur-xl border border-white/60 text-slate-700 hover:bg-white shadow-slate-900/5'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{filteredPins.length} Rumah</span>
          </button>
        </div>

        {/* Selected House Floating Pill (top-center) */}
        {selectedHouse && (
          <div className="absolute top-[68px] left-1/2 -translate-x-1/2 z-[390] max-w-[92%]">
            <div className="flex items-center gap-2 bg-slate-900/95 backdrop-blur-xl text-white pl-3 pr-2 py-1.5 rounded-full shadow-xl">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping shrink-0"></span>
              <span className="text-xs font-bold whitespace-nowrap">
                Blok {selectedHouse.blok} No. {selectedHouse.no}
              </span>
              {isEditPosMode ? (
                <span className="ml-1 px-2.5 py-1 bg-amber-500 text-slate-900 rounded-full text-[10px] font-extrabold uppercase flex items-center gap-1 whitespace-nowrap">
                  <MousePointerClick className="w-3 h-3" /> Klik / Geser Denah
                </span>
              ) : (
                <button
                  onClick={() => handleToggleEditPosMode(true)}
                  className="ml-1 px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-900 rounded-full text-[10px] font-extrabold flex items-center gap-1 transition-all whitespace-nowrap"
                >
                  <MousePointerClick className="w-3 h-3" /> Ubah Posisi
                </button>
              )}
            </div>
          </div>
        )}

        {/* Legend / Stats Pill (bottom-left) */}
        <div className="absolute bottom-4 left-4 z-[390] flex items-center gap-3 bg-white/90 backdrop-blur-xl border border-white/60 rounded-2xl shadow-lg shadow-slate-900/5 px-3.5 py-2 text-[11px] font-bold text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            {stats.terisi} Terisi
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
            {stats.mudik} Mudik
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400"></span>
            {stats.kosong} Kosong
          </span>
        </div>

        {/* Drawer: House List (slides in/out from the right, overlays the canvas) */}
        <div
          className={`absolute inset-y-0 right-0 z-[500] w-full sm:w-[380px] bg-white/95 backdrop-blur-2xl border-l border-slate-200 shadow-2xl transition-transform duration-300 ease-out flex flex-col ${
            isDrawerOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {/* Drawer Header */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 shrink-0">
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm">Daftar Rumah</h3>
              <p className="text-[11px] text-slate-400">{filteredPins.length} dari {stats.total} rumah</p>
            </div>
            <button
              onClick={() => setIsDrawerOpen(false)}
              className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Drawer Body: Selected House Detail + Accordion List */}
          <div className="flex-1 overflow-y-auto">
            {selectedHouse && (
              <div className="m-3 p-4 rounded-2xl bg-gradient-to-br from-amber-50 via-white to-white border border-amber-200/70 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                      <Home className="w-4.5 h-4.5" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block">Rumah Terpilih</span>
                      <h3 className="font-extrabold text-slate-900 text-sm leading-tight truncate">
                        Blok {selectedHouse.blok} No. {selectedHouse.no}
                      </h3>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-1 rounded-full text-[10px] font-extrabold shrink-0 ${
                      selectedHouse.status === 'terisi'
                        ? 'bg-emerald-100 text-emerald-700'
                        : selectedHouse.status === 'mudik'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {selectedHouse.status === 'terisi' ? 'Terisi' : selectedHouse.status === 'mudik' ? 'Mudik' : 'Kosong'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-white/80 p-2 rounded-lg border border-slate-200/70">
                    <span className="text-slate-400 block text-[8px] font-bold uppercase">Latitude</span>
                    <span className="font-bold text-slate-700 font-mono text-[11px]">
                      {tempLat !== null ? tempLat.toFixed(6) : selectedHouse.lat.toFixed(6)}
                    </span>
                  </div>
                  <div className="bg-white/80 p-2 rounded-lg border border-slate-200/70">
                    <span className="text-slate-400 block text-[8px] font-bold uppercase">Longitude</span>
                    <span className="font-bold text-slate-700 font-mono text-[11px]">
                      {tempLng !== null ? tempLng.toFixed(6) : selectedHouse.lng.toFixed(6)}
                    </span>
                  </div>
                </div>

                {coordMessage && (
                  <div
                    className={`p-2 rounded-lg text-[11px] font-semibold ${
                      coordMessage.type === 'success'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {coordMessage.text}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {!isEditPosMode ? (
                    <button
                      onClick={() => handleToggleEditPosMode(true)}
                      className="flex-1 justify-center px-3 py-2 bg-amber-500 hover:bg-amber-400 text-slate-900 font-extrabold rounded-xl text-[11px] flex items-center gap-1.5 transition-all shadow-sm"
                    >
                      <MousePointerClick className="w-3.5 h-3.5" />
                      Ubah Posisi
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={handleSaveCoordinates}
                        disabled={isSavingCoord}
                        className="flex-1 justify-center px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white font-extrabold rounded-xl text-[11px] flex items-center gap-1.5 transition-all shadow-sm disabled:opacity-50"
                      >
                        {isSavingCoord ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5 text-emerald-400" />}
                        Simpan
                      </button>
                      <button
                        onClick={() => {
                          handleToggleEditPosMode(false);
                          setTempLat(selectedHouse.lat);
                          setTempLng(selectedHouse.lng);
                          setCoordMessage(null);
                        }}
                        className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold rounded-xl text-[11px]"
                      >
                        Batal
                      </button>
                    </>
                  )}
                </div>

                {selectedHouse.resident && (
                  <div className="pt-2 border-t border-amber-100 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-600 font-semibold truncate">{selectedHouse.resident.kepalaKeluarga}</span>
                    {selectedHouse.resident.noWhatsapp && (
                      <a
                        href={`https://wa.me/${selectedHouse.resident.noWhatsapp.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-emerald-600 font-bold hover:underline shrink-0"
                      >
                        WhatsApp →
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Accordion Groups */}
            <div className="px-3 pb-4 space-y-1">
              {Object.entries(groupedGangs).map(([gangKey, group]) => {
                const isOpen = openGangs[gangKey];
                const terisiCount = group.pins.filter((p) => p.status === 'terisi').length;
                const mudikCount = group.pins.filter((p) => p.status === 'mudik').length;

                return (
                  <div key={gangKey}>
                    {/* Accordion Header */}
                    <button
                      onClick={() => toggleGangAccordion(gangKey)}
                      className="w-full flex items-center justify-between px-2.5 py-2.5 hover:bg-slate-50 rounded-xl transition-colors text-left"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-slate-800 text-xs">{group.label}</span>
                        <span className="text-[10px] text-slate-400 font-semibold">{group.pins.length} rumah</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 text-[9px] font-bold">
                          {terisiCount > 0 && <span className="text-emerald-600">{terisiCount} terisi</span>}
                          {mudikCount > 0 && <span className="text-rose-600">{mudikCount} mudik</span>}
                        </div>
                        {isOpen ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
                      </div>
                    </button>

                    {/* Accordion Content */}
                    {isOpen && (
                      <div className="pb-2 space-y-0.5">
                        {group.pins.length > 0 ? (
                          group.pins.map((pin) => {
                            const isSelected = selectedHouse?.id === pin.id;
                            const dotColor =
                              pin.status === 'terisi' ? 'bg-emerald-500' : pin.status === 'mudik' ? 'bg-rose-500' : 'bg-slate-300';

                            return (
                              <div
                                key={pin.id}
                                onClick={() => selectHouse(pin)}
                                className={`flex items-center gap-2.5 px-3 py-2 mx-1 rounded-xl cursor-pointer transition-all border-l-[3px] ${
                                  isSelected ? 'bg-amber-50 border-amber-400' : 'border-transparent hover:bg-slate-50'
                                }`}
                              >
                                <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`}></span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold text-slate-800 text-xs truncate">
                                      Blok {pin.blok} No. {pin.no}
                                    </span>
                                    {pin.isCustomCoord && <span className="text-[9px] shrink-0">📍</span>}
                                  </div>
                                  <p className="text-[11px] text-slate-500 truncate">
                                    {pin.resident ? pin.resident.kepalaKeluarga : '— Kosong —'}
                                  </p>
                                </div>
                                {isSelected && <span className="text-amber-500 text-sm font-extrabold shrink-0">●</span>}
                              </div>
                            );
                          })
                        ) : (
                          <div className="text-center text-[11px] text-slate-400 py-3">Tidak ada rumah yang cocok dengan filter.</div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MapPage;
