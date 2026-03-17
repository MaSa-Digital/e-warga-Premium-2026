import React, { useState, useEffect, useMemo } from 'react';
import { sheetService } from '../services/sheetService';
import { Resident, MudikRecord } from '../types';
import { Map as MapIcon, Plane, Home, Info } from 'lucide-react';

interface HouseBoxProps {
  blok: string;
  no: string;
  status: 'mudik' | 'tidak-mudik' | 'kosong';
  residentName: string | null;
  mudikInfo?: MudikRecord;
}

const HouseBox: React.FC<HouseBoxProps> = ({ blok, no, status, residentName, mudikInfo }) => {
  const getStatusColor = () => {
    switch (status) {
      case 'mudik':
        return 'bg-rose-100 text-rose-800 border-rose-300 hover:bg-rose-200';
      case 'tidak-mudik':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200';
      default:
        return 'bg-white text-slate-400 border-slate-200 hover:bg-slate-50';
    }
  };

  const getStatusLabel = () => {
    switch (status) {
      case 'mudik': return 'Mudik';
      case 'tidak-mudik': return 'Tidak Mudik';
      default: return 'Kosong';
    }
  };

  return (
    <div 
      className={`border w-12 h-8 flex items-center justify-center text-[10px] font-bold cursor-pointer transition-colors relative group
        ${getStatusColor()}
      `}
    >
      {blok} {no}
      
      {/* Tooltip */}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-50 w-max max-w-xs bg-slate-900 text-white text-xs rounded py-2 px-3 shadow-xl">
        <div className="font-bold text-sm mb-1">{blok} {no}</div>
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <div className={`w-2 h-2 rounded-full ${status === 'mudik' ? 'bg-rose-400' : status === 'tidak-mudik' ? 'bg-emerald-400' : 'bg-slate-400'}`}></div>
            <span className="font-medium">{residentName || 'Kosong'}</span>
          </div>
          <div className="text-[10px] text-slate-400 border-t border-slate-700 pt-1 mt-1">
            Status: <span className={status === 'mudik' ? 'text-rose-300' : status === 'tidak-mudik' ? 'text-emerald-300' : 'text-slate-400'}>{getStatusLabel()}</span>
          </div>
          {mudikInfo && (
            <div className="text-[10px] text-slate-400">
              Periode: {mudikInfo.startDate} s/d {mudikInfo.endDate || '?'}
            </div>
          )}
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

const MudikMapPage: React.FC = () => {
  const [residents, setResidents] = useState<Resident[]>([]);
  const [mudikRecords, setMudikRecords] = useState<MudikRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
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
    }
  };

  const getHouseStatus = (blok: string, no: string) => {
    const resident = residents.find(r => 
      r.blok.toLowerCase() === blok.toLowerCase() && 
      r.noRumah.toLowerCase() === no.toLowerCase() &&
      r.status === 'Aktif'
    );
    
    if (!resident) {
      return { status: 'kosong' as const, residentName: null };
    }

    // Check if resident is mudik
    const mudikRecord = mudikRecords.find(m => m.residentId === resident.id);
    if (mudikRecord && (mudikRecord.status === 'Mudik' || mudikRecord.status === 'Berangkat')) {
      return { status: 'mudik' as const, residentName: resident.kepalaKeluarga, mudikInfo: mudikRecord };
    }

    return { status: 'tidak-mudik' as const, residentName: resident.kepalaKeluarga };
  };

  const stats = useMemo(() => {
    let mudik = 0;
    let tidakMudik = 0;
    let kosong = 0;

    const checkHouse = (blok: string, no: string) => {
      const res = getHouseStatus(blok, no);
      if (res.status === 'mudik') mudik++;
      else if (res.status === 'tidak-mudik') tidakMudik++;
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

    return { mudik, tidakMudik, kosong, total: mudik + tidakMudik + kosong };
  }, [residents, mudikRecords]);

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
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <MapIcon className="w-6 h-6 text-slate-700" />
            Denah Mudik Warga
          </h1>
          <p className="text-slate-500 text-sm mt-1">Status mudik warga RT 011 / RW 008 secara real-time</p>
        </div>
        
        <div className="flex flex-wrap gap-3 bg-white p-3 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center gap-2 px-3 border-r border-slate-100">
            <div className="w-4 h-4 rounded bg-rose-100 border border-rose-300"></div>
            <span className="text-sm font-medium text-slate-700">Mudik ({stats.mudik})</span>
          </div>
          <div className="flex items-center gap-2 px-3 border-r border-slate-100">
            <div className="w-4 h-4 rounded bg-emerald-100 border border-emerald-300"></div>
            <span className="text-sm font-medium text-slate-700">Tidak Mudik ({stats.tidakMudik})</span>
          </div>
          <div className="flex items-center gap-2 px-3">
            <div className="w-4 h-4 rounded bg-white border border-slate-200"></div>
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
                    return <HouseBox key={`Li-${no}`} blok="Li" no={no} status={status.status} residentName={status.residentName} mudikInfo={status.mudikInfo} />;
                  })}
                </div>
                <div className="flex">
                  <div className="w-12 h-8 bg-transparent border-t border-slate-300"></div>
                  {Array.from({ length: 15 }, (_, i) => {
                    const no = (31 - i).toString().padStart(2, '0');
                    const status = getHouseStatus('Li', no);
                    return <HouseBox key={`Li-${no}`} blok="Li" no={no} status={status.status} residentName={status.residentName} mudikInfo={status.mudikInfo} />;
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
                      <HouseBox blok="LJ" no={leftNo} status={leftStatus.status} residentName={leftStatus.residentName} mudikInfo={leftStatus.mudikInfo} />
                      <HouseBox blok="LJ" no={rightNo} status={rightStatus.status} residentName={rightStatus.residentName} mudikInfo={rightStatus.mudikInfo} />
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
                      <HouseBox blok="LK" no={leftNo} status={leftStatus.status} residentName={leftStatus.residentName} mudikInfo={leftStatus.mudikInfo} />
                      <HouseBox blok="LK" no={rightNo} status={rightStatus.status} residentName={rightStatus.residentName} mudikInfo={rightStatus.mudikInfo} />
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
                      <HouseBox blok="LL" no={leftNo} status={leftStatus.status} residentName={leftStatus.residentName} mudikInfo={leftStatus.mudikInfo} />
                      <HouseBox blok="LL" no={rightNo} status={rightStatus.status} residentName={rightStatus.residentName} mudikInfo={rightStatus.mudikInfo} />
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
                      <HouseBox blok="LM" no={no} status={status.status} residentName={status.residentName} mudikInfo={status.mudikInfo} />
                    </div>
                  );
                })}
              </div>

            </div>
          </div>
        </div>
      </div>

      {/* Info Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex items-start gap-4">
          <div className="p-3 bg-rose-50 rounded-2xl">
            <Plane className="w-6 h-6 text-rose-600" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900">Warga Mudik</h3>
            <p className="text-slate-500 text-sm mt-1">Rumah dalam pengawasan khusus satpam dan linmas.</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex items-start gap-4">
          <div className="p-3 bg-emerald-50 rounded-2xl">
            <Home className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900">Warga Standby</h3>
            <p className="text-slate-500 text-sm mt-1">Warga yang tetap berada di rumah selama periode mudik.</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex items-start gap-4">
          <div className="p-3 bg-blue-50 rounded-2xl">
            <Info className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900">Info Keamanan</h3>
            <p className="text-slate-500 text-sm mt-1">Gunakan fitur ini untuk memantau keamanan lingkungan secara kolektif.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MudikMapPage;
