import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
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
import DanaSosialPage from './pages/DanaSosialPage';
import KasGangPage from './pages/KasGangPage';
import BankSampahPage from './pages/BankSampahPage';
import ReportChartsPage from './pages/ReportChartsPage';
import ReportPage from './pages/ReportPage';
import SuggestionBoxPage from './pages/SuggestionBoxPage';
import OrganizationPage from './pages/OrganizationPage';
import UserManagementPage from './pages/UserManagementPage';
import MudikPage from './pages/MudikPage';
import SecuritySchedulePage from './pages/SecuritySchedulePage';
import GuestBookPage from './pages/GuestBookPage';
import PackagePage from './pages/PackagePage';
import AssetPage from './pages/AssetPage';
import ImportExportPage from './pages/ImportExportPage';
import MapPage from './pages/MapPage';
import MudikMapPage from './pages/MudikMapPage';
import ActivityLogPage from './pages/ActivityLogPage';
import WAGatewayPage from './pages/WAGatewayPage';
import { ProfileProvider } from './context/ProfileContext';
import HomePage from './pages/public/HomePage';
import RegisterTenantPage from './pages/public/RegisterTenantPage';
import PaymentPage from './pages/public/PaymentPage';
import TenantLoginPage from './pages/public/TenantLoginPage';

const App: React.FC = () => {
  return (
    <ProfileProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/daftar" element={<RegisterTenantPage />} />
          <Route path="/pembayaran/:orderId" element={<PaymentPage />} />
          <Route path="/login" element={<TenantLoginPage />} />
          <Route path="/app" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="warga" element={<ResidentList />} />
            <Route path="denah" element={<MapPage />} />
            <Route path="mudik" element={<MudikPage />} />
            <Route path="mudik/denah" element={<MudikMapPage />} />
            <Route path="mudik/jaga" element={<SecuritySchedulePage />} />
            <Route path="mudik/tamu" element={<GuestBookPage />} />
            <Route path="mudik/paket" element={<PackagePage />} />
            <Route path="iuran" element={<DuesManagement />} />
            <Route path="kas-rt" element={<KasRTPage />} />
            <Route path="dana-sosial" element={<DanaSosialPage />} />
            <Route path="aset" element={<AssetPage />} />
            <Route path="kas-gang" element={<KasGangPage />} />
            <Route path="bank-sampah" element={<BankSampahPage />} />
            <Route path="sampah" element={<JadwalSampahPage />} />
            <Route path="grafik-laporan" element={<ReportChartsPage />} />
            <Route path="pengumuman" element={<AnnouncementsPage />} />
            <Route path="kegiatan" element={<ActivitiesPage />} />
            <Route path="surat" element={<LetterManagementPage />} />
            <Route path="laporan" element={<ReportPage />} />
            <Route path="saran" element={<SuggestionBoxPage />} />
            <Route path="organisasi" element={<OrganizationPage />} />
            <Route path="wa-gateway" element={<WAGatewayPage />} />
            <Route path="users" element={<UserManagementPage />} />
            <Route path="log-aktivitas" element={<ActivityLogPage />} />
            <Route path="pengaturan" element={<SettingsPage />} />
            <Route path="import-export" element={<ImportExportPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ProfileProvider>
  );
};

export default App;
