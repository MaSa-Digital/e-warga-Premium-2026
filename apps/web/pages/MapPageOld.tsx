import React, { useState, useEffect, useMemo } from 'react';
import { sheetService } from '../services/sheetService';
import { Resident } from '../types';
import { Map as MapIcon, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

interface HouseBoxProps {
  blok: string;
  no: string;
  status: 'terisi' | 'kosong';
  residentName: string | null;
}

const HouseBox: React.FC<HouseBoxProps> = ({ blok, no, status, residentName }) => {
  const isTerisi = status === 'terisi';
  return (
    <div 
      className={`border border-slate-300 w-12 h-8 flex items-center justify-center text-[10px] font-bold cursor-pointer transition-colors relative group
        ${isTerisi ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' : 'bg-white text-slate-400 hover:bg-slate-50'}
      `}
    >
      {blok} {no}
      
      {/* Tooltip */}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-50 w-max max-w-xs bg-slate-900 text-white text-xs rounded py-1.5 px-3 shadow-xl">
        <div className="font-bold text-sm mb-0.5">{blok} {no}</div>
        <div className="flex items-center gap-1.5">
          <div className={`w-2 h-2 rounded-full ${isTerisi ? 'bg-emerald-400' : 'bg-slate-400'}`}></div>
          <span className={isTerisi ? 'text-emerald-50' : 'text-slate-300'}>
            {isTerisi ? residentName : 'Kosong'}
          </span>
        </div>
        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900"></div>
      </div>
    </div>
  );
};

const GangLabel = ({ text }: { text: string }) => (
  <div className="flex items-center h-[576px] px-4">
    <div className="border border-slate-800 px-2 py-6 font-bold text-lg bg-white rounded-xl flex items-center justify-center shadow-sm" style={{ writingMode: 'vertical-rl' }}>
      {text}
    </div>
  </div>
);

const MapPageOld: React.FC = () => {
  const [residents, setResidents] = useState<Resident[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const residentsData = await sheetService.getResidents();
      setResidents(residentsData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getHouseStatus = (blok: string, no: string) => {
    const resident = residents.find(r => 
      r.blok.toLowerCase() === blok.toLowerCase() && 
      r.noRumah.toLowerCase() === no.toLowerCase() &&
      r.status === 'Aktif'
    );
    
    if (resident) {
      return { status: 'terisi' as const, residentName: resident.kepalaKeluarga };
    }
    return { status: 'kosong' as const, residentName: null };
  };

  const stats = useMemo(() => {
    let terisi = 0;
    let kosong = 0;

    const checkHouse = (blok: string, no: string) => {
      if (getHouseStatus(blok, no).status === 'terisi') terisi++;
      else kosong++;
    };

    // Li
    for (let i = 1; i <= 16; i++) checkHouse('Li', i.toString().padStart(2, '0'));
    for (let i = 17; i <= 31; i++) checkHouse('Li', i.toString().padStart(2, '0'));
    
    // LJ
    for (let i = 1; i <= 36; i++) checkHouse('LJ', i.toString().padStart(2, '0'));
    
    // LK
    for (let i = 1; i <= 32; i++) checkHouse('LK', i.toString().padStart(2, '0'));
    
    // LL
    for (let i = 1; i <= 36; i++) checkHouse('LL', i.toString().padStart(2, '0'));
    
    // LM
    for (let i = 1; i <= 24; i++) checkHouse('LM', i.toString().padStart(2, '0'));

    return { terisi, kosong, total: terisi + kosong };
  }, [residents]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Link to="/app/denah" className="inline-flex items-center text-xs font-bold text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-colors">
              <ArrowLeft className="w-3.5 h-3.5 mr-1" />
              Kembali ke Leaflet Map
            </Link>
            <span className="px-2.5 py-0.5 bg-amber-100 text-amber-800 text-[11px] font-extrabold rounded-full uppercase">
              Tampilan Lama (Grid)
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <MapIcon className="w-6 h-6 text-slate-700" />
            Denah RT (Matriks Grid)
          </h1>
          <p className="text-slate-500 text-sm mt-1">Peta matriks blok perumahan RT 011 / RW 008</p>
        </div>
        
        <div className="flex gap-4 bg-white p-3 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center gap-2 px-3 border-r border-slate-100">
            <div className="w-4 h-4 rounded bg-emerald-100 border border-emerald-300"></div>
            <span className="text-sm font-medium text-slate-700">Terisi ({stats.terisi})</span>
          </div>
          <div className="flex items-center gap-2 px-3">
            <div className="w-4 h-4 rounded bg-white border border-slate-300"></div>
            <span className="text-sm font-medium text-slate-700">Kosong ({stats.kosong})</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto p-8 md:p-12" style={{ backgroundImage: 'linear-gradient(#f8fafc 1px, transparent 1px), linear-gradient(90deg, #f8fafc 1px, transparent 1px)', backgroundSize: '24px 24px' }}>
          <div className="min-w-[1000px] flex flex-col items-center">
            
            {/* Top Section - Gang Li */}
            <div className="flex flex-col items-center gap-4 mb-16">
              <div className="border border-slate-800 px-8 py-1.5 font-bold text-lg bg-white shadow-sm rounded">Gang Li</div>
              <div className="flex flex-col bg-white shadow-sm">
                <div className="flex">
                  {Array.from({ length: 16 }, (_, i) => {
                    const no = (i + 1).toString().padStart(2, '0');
                    const status = getHouseStatus('Li', no);
                    return <HouseBox key={`Li-${no}`} blok="Li" no={no} status={status.status} residentName={status.residentName} />;
                  })}
                </div>
                <div className="flex">
                  <div className="w-12 h-8 bg-transparent border-t border-slate-300"></div>
                  {Array.from({ length: 15 }, (_, i) => {
                    const no = (31 - i).toString().padStart(2, '0');
                    const status = getHouseStatus('Li', no);
                    return <HouseBox key={`Li-${no}`} blok="Li" no={no} status={status.status} residentName={status.residentName} />;
                  })}
                </div>
              </div>
              <div className="border border-slate-800 px-8 py-1.5 font-bold text-lg bg-white shadow-sm rounded">Gang Li Rusa</div>
            </div>

            {/* Bottom Section - Vertical Blocks */}
            <div className="flex items-start justify-center gap-2">
              
              <GangLabel text="Gang 1" />

              {/* Block LJ */}
              <div className="flex flex-col bg-white shadow-sm">
                {Array.from({ length: 18 }, (_, i) => {
                  const leftNo = (i + 1).toString().padStart(2, '0');
                  const rightNo = (36 - i).toString().padStart(2, '0');
                  const leftStatus = getHouseStatus('LJ', leftNo);
                  const rightStatus = getHouseStatus('LJ', rightNo);
                  return (
                    <div key={`LJ-row-${i}`} className="flex">
                      <HouseBox blok="LJ" no={leftNo} status={leftStatus.status} residentName={leftStatus.residentName} />
                      <HouseBox blok="LJ" no={rightNo} status={rightStatus.status} residentName={rightStatus.residentName} />
                    </div>
                  );
                })}
              </div>

              <GangLabel text="Gang 2" />

              {/* Block LK */}
              <div className="flex flex-col bg-white shadow-sm">
                <div className="flex border border-slate-300 bg-slate-50 items-center justify-center text-sm font-bold h-16 w-24 text-slate-500">
                  Fasos
                </div>
                {Array.from({ length: 16 }, (_, i) => {
                  const leftNo = (i + 1).toString().padStart(2, '0');
                  const rightNo = (32 - i).toString().padStart(2, '0');
                  const leftStatus = getHouseStatus('LK', leftNo);
                  const rightStatus = getHouseStatus('LK', rightNo);
                  return (
                    <div key={`LK-row-${i}`} className="flex">
                      <HouseBox blok="LK" no={leftStatus.status} status={leftStatus.status} residentName={leftStatus.residentName} />
                      <HouseBox blok="LK" no={rightStatus.status} status={rightStatus.status} residentName={rightStatus.residentName} />
                    </div>
                  );
                })}
              </div>

              <GangLabel text="Gang 3" />

              {/* Block LL */}
              <div className="flex flex-col bg-white shadow-sm">
                {Array.from({ length: 18 }, (_, i) => {
                  const leftNo = (i + 1).toString().padStart(2, '0');
                  const rightNo = (36 - i).toString().padStart(2, '0');
                  const leftStatus = getHouseStatus('LL', leftNo);
                  const rightStatus = getHouseStatus('LL', rightNo);
                  return (
                    <div key={`LL-row-${i}`} className="flex">
                      <HouseBox blok="LL" no={leftNo} status={leftStatus.status} residentName={leftStatus.residentName} />
                      <HouseBox blok="LL" no={rightNo} status={rightStatus.status} residentName={rightStatus.residentName} />
                    </div>
                  );
                })}
              </div>

              <GangLabel text="Gang 4" />

              {/* Block LM */}
              <div className="flex flex-col bg-white shadow-sm">
                {Array.from({ length: 24 }, (_, i) => {
                  const no = (i + 1).toString().padStart(2, '0');
                  const status = getHouseStatus('LM', no);
                  return (
                    <div key={`LM-row-${i}`} className="flex">
                      <HouseBox blok="LM" no={no} status={status.status} residentName={status.residentName} />
                    </div>
                  );
                })}
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MapPageOld;
