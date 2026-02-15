
import React from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import ResidentList from './pages/ResidentList';
import DuesManagement from './pages/DuesManagement';
import TrashSchedulePage from './pages/TrashSchedulePage';
import AnnouncementsPage from './pages/AnnouncementsPage';
import ActivitiesPage from './pages/ActivitiesPage';
import KasRTPage from './pages/KasRTPage';
import KasGangPage from './pages/KasGangPage';
import BankSampahPage from './pages/BankSampahPage';

const App: React.FC = () => {
  return (
    <HashRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/warga" element={<ResidentList />} />
          <Route path="/iuran" element={<DuesManagement />} />
          <Route path="/kas-rt" element={<KasRTPage />} />
          <Route path="/kas-gang" element={<KasGangPage />} />
          <Route path="/bank-sampah" element={<BankSampahPage />} />
          <Route path="/sampah" element={<TrashSchedulePage />} />
          <Route path="/pengumuman" element={<AnnouncementsPage />} />
          <Route path="/kegiatan" element={<ActivitiesPage />} />
        </Routes>
      </Layout>
    </HashRouter>
  );
};

export default App;
