import React from 'react';

const LetterManagementPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Kelola Surat</h1>
        <p className="text-slate-500 text-sm">Buat dan kelola surat pengantar untuk warga.</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-8 text-center">
        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <h3 className="text-lg font-bold text-slate-900 mb-2">Fitur Segera Hadir</h3>
        <p className="text-slate-500 max-w-md mx-auto">
          Modul pengelolaan surat menyurat sedang dalam pengembangan. Nantikan pembaruan selanjutnya untuk fitur pembuatan surat pengantar otomatis.
        </p>
      </div>
    </div>
  );
};

export default LetterManagementPage;
