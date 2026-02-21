import React, { useState } from 'react';
import { sheetService } from '../services/sheetService';
import { Letter, Resident } from '../types';

const LetterManagementPage: React.FC = () => {
  const [letters, setLetters] = useState<Letter[]>(sheetService.getLetters());
  const [residents] = useState<Resident[]>(sheetService.getResidents());
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [newLetter, setNewLetter] = useState<Partial<Letter>>({
    residentId: '',
    type: 'Pengantar KTP',
    date: new Date().toISOString().split('T')[0],
    notes: '',
    status: 'Disetujui'
  });

  const letterTypes = [
    'Pengantar KTP',
    'Pengantar KK',
    'Keterangan Domisili',
    'Keterangan Tidak Mampu',
    'Lainnya'
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setNewLetter(prev => ({ ...prev, [name]: value }));
  };

  const generateReferenceNumber = (type: string, date: string) => {
    // Simple reference number generator: 470/XXX/RT.011/ROMAN_MONTH/YEAR
    const count = letters.length + 1;
    const countStr = count.toString().padStart(3, '0');
    const dateObj = new Date(date);
    const year = dateObj.getFullYear();
    const month = dateObj.getMonth() + 1;
    
    const romanMonths = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    const romanMonth = romanMonths[month - 1];

    return `470/${countStr}/RT.011/${romanMonth}/${year}`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newLetter.residentId || !newLetter.type || !newLetter.date) {
      alert('Mohon lengkapi data wajib!');
      return;
    }

    const selectedResident = residents.find(r => r.id === newLetter.residentId);
    if (!selectedResident) return;

    const letterData: Letter = {
      id: Date.now().toString(),
      residentId: newLetter.residentId,
      residentName: selectedResident.kepalaKeluarga, // Using KK name for simplicity, or could add member selection
      type: newLetter.type as any,
      date: newLetter.date,
      status: 'Disetujui',
      notes: newLetter.notes || '',
      referenceNumber: generateReferenceNumber(newLetter.type, newLetter.date)
    };

    sheetService.addLetter(letterData);
    setLetters(sheetService.getLetters());
    setIsModalOpen(false);
    setNewLetter({
      residentId: '',
      type: 'Pengantar KTP',
      date: new Date().toISOString().split('T')[0],
      notes: '',
      status: 'Disetujui'
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kelola Surat</h1>
          <p className="text-slate-500 text-sm">Buat dan kelola surat pengantar untuk warga.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center px-4 py-2.5 bg-amber-500 text-slate-900 rounded-xl text-sm font-bold hover:bg-amber-400 transition-all shadow-md"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          Buat Surat Baru
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h3 className="font-bold text-slate-900">Riwayat Surat Keluar</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                <th className="px-6 py-3">No. Surat</th>
                <th className="px-6 py-3">Tanggal</th>
                <th className="px-6 py-3">Warga</th>
                <th className="px-6 py-3">Jenis Surat</th>
                <th className="px-6 py-3">Keperluan</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {letters.length > 0 ? (
                letters.map((letter) => (
                  <tr key={letter.id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4 text-xs font-mono text-slate-500">{letter.referenceNumber}</td>
                    <td className="px-6 py-4 text-sm text-slate-900">{letter.date}</td>
                    <td className="px-6 py-4 text-sm font-medium text-slate-900">{letter.residentName}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                        {letter.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500 italic">{letter.notes || '-'}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                        {letter.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500 text-sm">
                    Belum ada riwayat surat.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Letter Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white">
              <h2 className="text-xl font-bold text-slate-900">Buat Surat Pengantar</h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Pilih Warga</label>
                <select 
                  name="residentId" 
                  value={newLetter.residentId} 
                  onChange={handleInputChange} 
                  required
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                >
                  <option value="">-- Pilih Warga --</option>
                  {residents.map(r => (
                    <option key={r.id} value={r.id}>{r.kepalaKeluarga} - {r.blok}/{r.noRumah}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Jenis Surat</label>
                <select 
                  name="type" 
                  value={newLetter.type} 
                  onChange={handleInputChange} 
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                >
                  {letterTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Tanggal Surat</label>
                <input 
                  type="date" 
                  name="date"
                  value={newLetter.date}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Keperluan / Catatan</label>
                <textarea 
                  name="notes" 
                  value={newLetter.notes} 
                  onChange={handleInputChange} 
                  rows={3}
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  placeholder="Contoh: Untuk persyaratan pembuatan KTP baru"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2.5 bg-amber-500 text-slate-900 font-bold rounded-xl hover:bg-amber-400 transition-all shadow-lg shadow-amber-500/20"
                >
                  Buat Surat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LetterManagementPage;
