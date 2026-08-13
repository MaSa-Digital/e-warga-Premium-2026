
import React, { useState, useEffect } from 'react';
import { sheetService } from '../services/sheetService';
import { TrashSchedule } from '../types';

const TrashSchedulePage: React.FC = () => {
  const [schedule, setSchedule] = useState<TrashSchedule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSchedule = async () => {
      try {
        // Note: getTrashSchedule is currently synchronous in sheetService
        // I'll make it async-friendly just in case it changes later
        const data = await sheetService.getTrashSchedule();
        setSchedule(data);
      } catch (error) {
        console.error('Error fetching trash schedule:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchSchedule();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Jadwal Pengambilan Sampah</h1>
        <p className="text-slate-500 text-sm">Monitoring rutin kebersihan lingkungan warga.</p>
      </div>

      <div className="bg-amber-50 border-l-4 border-amber-500 p-6 rounded-r-2xl">
         <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-amber-500 rounded-full flex items-center justify-center text-white flex-shrink-0">
               <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
               </svg>
            </div>
            <div>
               <h4 className="font-bold text-amber-900">Info Penting: Pemilahan Sampah</h4>
               <p className="text-amber-800 text-sm mt-1">Sesuai aturan terbaru, petugas hanya akan mengambil sampah yang sudah dipilah antara Organik, Anorganik, dan Residu.</p>
            </div>
         </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {schedule.map((item, idx) => (
          <div key={idx} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 text-center relative overflow-hidden">
             <div className="absolute top-0 right-0 w-16 h-16 bg-slate-50 rounded-bl-full flex items-start justify-end p-2">
                <span className="text-[10px] font-bold text-slate-300">#{idx + 1}</span>
             </div>
             <div className="text-slate-400 font-bold text-xs uppercase tracking-widest mb-2">{item.day}</div>
             <div className="w-16 h-16 mx-auto bg-slate-100 rounded-2xl flex items-center justify-center mb-4">
                {item.type === 'Organik' ? (
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-7.714 2.143L11 21l-2.286-6.857L1 12l7.714-2.143L11 3z" />
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                )}
             </div>
             <h3 className="font-bold text-slate-900 text-lg">{item.type}</h3>
             <p className="text-slate-500 text-sm mt-1">Estimasi jam: <span className="font-semibold text-slate-900">{item.time} WIB</span></p>
             <div className="mt-6 pt-6 border-t border-slate-50">
                <button className="text-xs font-bold text-slate-400 hover:text-slate-900">Hubungi Petugas</button>
             </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TrashSchedulePage;
