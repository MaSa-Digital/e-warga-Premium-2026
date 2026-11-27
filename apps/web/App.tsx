import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import ResidentList from './pages/ResidentList';
import DuesManagement from './pages/DuesManagement';
import DuesTemplatePage from './pages/DuesTemplatePage';
import IuranRumahPage from './pages/IuranRumahPage';
import JadwalSampahPage from './pages/JadwalSampahPage';
import AnnouncementsPage from './pages/AnnouncementsPage';
import ActivitiesPage from './pages/ActivitiesPage';
import LetterManagementPage from './pages/LetterManagementPage';
import SuratTemplatePage from './pages/SuratTemplatePage';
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
import MapPageOld from './pages/MapPageOld';
import MudikMapPage from './pages/MudikMapPage';
import ActivityLogPage from './pages/ActivityLogPage';
import WAGatewayPage from './pages/WAGatewayPage';
import PanicMonitorPage from './pages/PanicMonitorPage';
import { ProfileProvider } from './context/ProfileContext';
import { SuperadminProfileProvider } from './context/SuperadminProfileContext';
import { MenuCatalogProvider } from './context/MenuCatalogContext';
import HomePage from './pages/public/HomePage';
import RegisterTenantPage from './pages/public/RegisterTenantPage';
import PaymentPage from './pages/public/PaymentPage';
import TenantLoginPage from './pages/public/TenantLoginPage';
import InviteRegisterPage from './pages/public/InviteRegisterPage';
import SuperadminLoginPage from './pages/superadmin/SuperadminLoginPage';
import SuperadminLayout from './pages/superadmin/SuperadminLayout';
import TenantListPage from './pages/superadmin/TenantListPage';
import TenantDetailPage from './pages/superadmin/TenantDetailPage';
import PackageManagementPage from './pages/superadmin/PackageManagementPage';
import PackageEditPage from './pages/superadmin/PackageEditPage';
import MenuPermissionsPage from './pages/superadmin/MenuPermissionsPage';
import AuditLogPage from './pages/superadmin/AuditLogPage';

import RbacGuard from './components/RbacGuard';

const App: React.FC = () => {
  return (
    <MenuCatalogProvider>
    <ProfileProvider>
      <SuperadminProfileProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/daftar" element={<RegisterTenantPage />} />
          <Route path="/pembayaran/:orderId" element={<PaymentPage />} />
          <Route path="/login" element={<TenantLoginPage />} />
          <Route path="/undang/:token" element={<InviteRegisterPage />} />
          <Route path="/superadmin/login" element={<SuperadminLoginPage />} />
          <Route path="/superadmin" element={<SuperadminLayout />}>
            <Route index element={<Navigate to="tenants" replace />} />
            <Route path="tenants" element={<TenantListPage />} />
            <Route path="tenants/:id" element={<TenantDetailPage />} />
            <Route path="packages" element={<PackageManagementPage />} />
            <Route path="packages/new" element={<PackageEditPage />} />
            <Route path="packages/:id" element={<PackageEditPage />} />
            <Route path="menu-permissions" element={<MenuPermissionsPage />} />
            <Route path="audit-logs" element={<AuditLogPage />} />
          </Route>
          <Route path="/app" element={<Layout />}>
            <Route index element={<RbacGuard menuKey="dashboard"><Dashboard /></RbacGuard>} />
            <Route path="warga" element={<RbacGuard menuKey="warga"><ResidentList /></RbacGuard>} />
            <Route path="denah" element={<RbacGuard menuKey="denah"><MapPage /></RbacGuard>} />
            <Route path="denah-old" element={<RbacGuard menuKey="denah_matriks"><MapPageOld /></RbacGuard>} />
            <Route path="mudik" element={<RbacGuard menuKey="mudik"><MudikPage /></RbacGuard>} />
            <Route path="mudik/denah" element={<RbacGuard menuKey="mudik_peta"><MudikMapPage /></RbacGuard>} />
            <Route path="mudik/jaga" element={<RbacGuard menuKey="satpam"><SecuritySchedulePage /></RbacGuard>} />
            <Route path="mudik/tamu" element={<RbacGuard menuKey="tamu"><GuestBookPage /></RbacGuard>} />
            <Route path="mudik/paket" element={<RbacGuard menuKey="paket"><PackagePage /></RbacGuard>} />
            <Route path="mudik/panic" element={<RbacGuard menuKey="panic"><PanicMonitorPage /></RbacGuard>} />
            <Route path="iuran" element={<RbacGuard menuKey="iuran"><DuesManagement /></RbacGuard>} />
            <Route path="iuran/master" element={<RbacGuard menuKey="iuran_master"><DuesTemplatePage /></RbacGuard>} />
            <Route path="iuran/rumah" element={<RbacGuard menuKey="iuran_rumah"><IuranRumahPage /></RbacGuard>} />
            <Route path="kas-rt" element={<RbacGuard menuKey="kas_rt"><KasRTPage /></RbacGuard>} />
            <Route path="dana-sosial" element={<RbacGuard menuKey="dana_sosial"><DanaSosialPage /></RbacGuard>} />
            <Route path="aset" element={<RbacGuard menuKey="aset"><AssetPage /></RbacGuard>} />
            <Route path="kas-gang" element={<RbacGuard menuKey="kas_gang"><KasGangPage /></RbacGuard>} />
            <Route path="bank-sampah" element={<RbacGuard menuKey="bank_sampah"><BankSampahPage /></RbacGuard>} />
            <Route path="sampah" element={<RbacGuard menuKey="sampah"><JadwalSampahPage /></RbacGuard>} />
            <Route path="grafik-laporan" element={<RbacGuard menuKey="grafik"><ReportChartsPage /></RbacGuard>} />
            <Route path="pengumuman" element={<RbacGuard menuKey="pengumuman"><AnnouncementsPage /></RbacGuard>} />
            <Route path="kegiatan" element={<RbacGuard menuKey="kegiatan"><ActivitiesPage /></RbacGuard>} />
            <Route path="surat" element={<RbacGuard menuKey="surat"><LetterManagementPage /></RbacGuard>} />
            <Route path="surat/template" element={<RbacGuard menuKey="surat_template"><SuratTemplatePage /></RbacGuard>} />
            <Route path="laporan" element={<RbacGuard menuKey="laporan"><ReportPage /></RbacGuard>} />
            <Route path="saran" element={<RbacGuard menuKey="saran"><SuggestionBoxPage /></RbacGuard>} />
            <Route path="organisasi" element={<RbacGuard menuKey="organisasi"><OrganizationPage /></RbacGuard>} />
            <Route path="wa-gateway" element={<RbacGuard menuKey="wa_gateway"><WAGatewayPage /></RbacGuard>} />
            <Route path="users" element={<RbacGuard menuKey="users"><UserManagementPage /></RbacGuard>} />
            <Route path="log-aktivitas" element={<RbacGuard menuKey="log_aktivitas"><ActivityLogPage /></RbacGuard>} />
            <Route path="pengaturan" element={<RbacGuard menuKey="pengaturan"><SettingsPage /></RbacGuard>} />
            <Route path="import-export" element={<Navigate to="/app/pengaturan?tab=backup" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
      </SuperadminProfileProvider>
    </ProfileProvider>
    </MenuCatalogProvider>
  );
};

export default App;
