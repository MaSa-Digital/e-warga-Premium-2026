
import React from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import ResidentList from './pages/ResidentList';
import DuesManagement from './pages/DuesManagement';
import JadwalSampahPage from './pages/JadwalSampahPage';
import AnnouncementsPage from './pages/AnnouncementsPage';
import ActivitiesPage from './pages/ActivitiesPage';
import LetterManagementPage from './pages/LetterManagementPage';
import SettingsPage from './pages/SettingsPage';
import KasRTPage from './pages/KasRTPage';
import KasGangPage from './pages/KasGangPage';
import BankSampahPage from './pages/BankSampahPage';
import ReportChartsPage from './pages/ReportChartsPage';
import ReportPage from './pages/ReportPage';
import SuggestionBoxPage from './pages/SuggestionBoxPage';
import OrganizationPage from './pages/OrganizationPage';
import { ProfileProvider } from './context/ProfileContext';

const App: React.FC = () => {
  return (
    <ProfileProvider>
      <HashRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/warga" element={<ResidentList />} />
            <Route path="/iuran" element={<DuesManagement />} />
            <Route path="/kas-rt" element={<KasRTPage />} />
            <Route path="/kas-gang" element={<KasGangPage />} />
            <Route path="/bank-sampah" element={<BankSampahPage />} />
            <Route path="/sampah" element={<JadwalSampahPage />} />
            <Route path="/grafik-laporan" element={<ReportChartsPage />} />
            <Route path="/pengumuman" element={<AnnouncementsPage />} />
            <Route path="/kegiatan" element={<ActivitiesPage />} />
            <Route path="/surat" element={<LetterManagementPage />} />
            <Route path="/laporan" element={<ReportPage />} />
            <Route path="/saran" element={<SuggestionBoxPage />} />
            <Route path="/organisasi" element={<OrganizationPage />} />
            <Route path="/pengaturan" element={<SettingsPage />} />
          </Routes>
        </Layout>
      </HashRouter>
    </ProfileProvider>
  );
};

export default App;
