
import React, { createContext, useContext, useState, useEffect } from 'react';
import { AppUser } from '../types';
import { sheetService } from '../services/sheetService';
import { waService } from '../services/waService';

interface Profile {
  name: string;
  email: string;
  phone: string;
  role: 'warga' | 'admin' | 'petugas' | 'staff' | 'bendahara' | 'sekertaris' | 'satpam';
  photo: string;
  systemName: string;
  perumahan: string;
  rt: string;
  rw: string;
  kelurahan?: string;
  kecamatan?: string;
  kota?: string;
  provinsi?: string;
  gangs: string[];
  sopLink: string;
  appUser?: AppUser;
  isLoggedIn: boolean;
  tenantSlug?: string;
  tenantName?: string;
  tenantPlanId?: string;
  tenantPlanCode?: 'starter' | 'premium' | 'bisnis';
  tenantPlanName?: string;
  tenantPlanMenuKeys?: string[];
  latitude?: number;
  longitude?: number;
}

interface ProfileContextType {
  profile: Profile;
  updateProfile: (newProfile: Partial<Profile>) => void;
  login: (slug: string, username: string, password?: string) => Promise<{ success: boolean; message?: string }>;
  sendOTP: (slug: string, phone: string) => Promise<{ success: boolean; message?: string }>;
  verifyOTP: (slug: string, phone: string, code: string) => Promise<{ success: boolean; message?: string }>;
  register: (slug: string, userData: any, residentData: any) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
  verifyAdminPassword: (password: string) => Promise<boolean>;
}

const defaultProfile: Profile = {
  name: 'Tamu',
  email: '-',
  phone: '-',
  role: 'warga',
  photo: 'https://ui-avatars.com/api/?name=Guest&background=e2e8f0&color=475569',
  systemName: 'E-Warga Premium',
  perumahan: 'Perum. Puri Nirwana Residence',
  rt: '011',
  rw: '008',
  kelurahan: 'Sukatani',
  kecamatan: 'Karang Bahagia',
  kota: 'Kabupaten Bekasi',
  provinsi: 'Jawa Barat',
  latitude: -6.229722,
  longitude: 106.860556,
  gangs: ['Gang 1', 'Gang 2', 'Gang 3', 'Gang 4', 'Gang Li', 'Gang Li Rusa'],
  sopLink: 'https://drive.google.com/file/d/1zlzSKfGmtsCdoTD2EdqJEsU_9x63p-yn/view?usp=drive_link',
  isLoggedIn: false,
  tenantPlanCode: 'premium',
  tenantPlanName: 'Premium',
};

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export const ProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<Profile>(() => {
    const saved = localStorage.getItem('user_profile');
    return saved ? JSON.parse(saved) : defaultProfile;
  });

  const [otpData, setOtpData] = useState<{ [phone: string]: { code: string; expiry: number } }>({});

  useEffect(() => {
    if (profile.isLoggedIn && profile.role) {
      sheetService.setRole(profile.role);
    }
  }, [profile.isLoggedIn, profile.role]);

  const updateProfile = (newProfile: Partial<Profile>) => {
    setProfile(prev => {
      const updated = { ...prev, ...newProfile };
      localStorage.setItem('user_profile', JSON.stringify(updated));
      if (updated.role) {
        sheetService.setRole(updated.role);
      }
      return updated;
    });
  };

  const login = async (slug: string, username: string, password?: string) => {
    try {
      if (!password) {
        return { success: false, message: 'Username atau Password salah.' };
      }

      const { user, tenant } = await sheetService.login(slug, username, password);

      const userProfile: Profile = {
        ...profile,
        name: user.name,
        email: user.email || `${user.username}@rt011.com`,
        role: user.role as any,
        photo: `https://ui-avatars.com/api/?name=${user.name}&background=random`,
        appUser: user,
        isLoggedIn: true,
        tenantSlug: tenant?.slug || slug,
        tenantName: tenant?.name || user.name,
        tenantPlanId: tenant?.planId || user.tenantPlanId,
        tenantPlanCode: (tenant?.planCode || user.tenantPlanCode || 'starter') as any,
        tenantPlanName: tenant?.planName || user.tenantPlanName || 'Starter',
        tenantPlanMenuKeys: tenant?.menuKeys || user.tenantPlanMenuKeys || [],
        perumahan: tenant?.perumahan || profile.perumahan,
        rt: tenant?.rt || profile.rt,
        rw: tenant?.rw || profile.rw,
        kelurahan: tenant?.kelurahan || profile.kelurahan,
        kecamatan: tenant?.kecamatan || profile.kecamatan,
        kota: tenant?.kota || profile.kota,
        provinsi: tenant?.provinsi || profile.provinsi,
        systemName: tenant?.name || profile.systemName,
        latitude: tenant?.latitude ?? profile.latitude,
        longitude: tenant?.longitude ?? profile.longitude,
      };
      setProfile(userProfile);
      localStorage.setItem('user_profile', JSON.stringify(userProfile));
      localStorage.setItem('ewarga_tenant_slug', slug);
      sheetService.setRole(userProfile.role);
      sheetService.addActivityLog('LOGIN', 'Sistem', `User ${user.name} berhasil login`, user.name);

      return { success: true };
    } catch (error: any) {
      console.error('Login error', error);
      return { success: false, message: error?.message || 'Terjadi kesalahan sistem.' };
    }
  };

  const sendOTP = async (slug: string, phone: string) => {
    try {
      const API_URL = import.meta.env.DEV ? '/api' : (import.meta.env.VITE_API_URL || '/api');
      const response = await fetch(`${API_URL}/auth/otp/lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, phone }),
      });
      const body = await response.json();
      if (!response.ok) {
        return { success: false, message: body.error || 'Nomor WhatsApp tidak terdaftar sebagai warga.' };
      }

      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const expiry = Date.now() + 5 * 60 * 1000;

      const waRes = await waService.sendOtp(phone, otp);
      if (!waRes.success) {
        return { success: false, message: waRes.message || 'Gagal mengirim OTP via WhatsApp.' };
      }

      setOtpData(prev => ({
        ...prev,
        [phone]: { code: otp, expiry }
      }));

      return { success: true };
    } catch (error: any) {
      console.error('Send OTP error', error);
      return { success: false, message: error?.message || 'Terjadi kesalahan saat mengirim OTP.' };
    }
  };

  const verifyOTP = async (slug: string, phone: string, code: string) => {
    try {
      const normalizedPhone = phone.trim();
      const stored = otpData[normalizedPhone];
      if (!stored) {
        return { success: false, message: 'Permintaan OTP tidak ditemukan. Silakan kirim ulang.' };
      }
      if (Date.now() > stored.expiry) {
        return { success: false, message: 'Kode OTP sudah kadaluarsa.' };
      }
      if (stored.code !== code) {
        return { success: false, message: 'Kode OTP salah.' };
      }

      const { user, tenant } = await sheetService.completeOtpLogin(slug, normalizedPhone);

      const userProfile: Profile = {
        ...profile,
        name: user.name,
        email: user.email || `${user.username}@rt011.com`,
        role: user.role as any,
        photo: `https://ui-avatars.com/api/?name=${user.name}&background=random`,
        appUser: user,
        isLoggedIn: true,
        tenantSlug: slug,
        tenantPlanId: tenant?.planId || user.tenantPlanId,
        tenantPlanCode: (tenant?.planCode || user.tenantPlanCode || 'starter') as any,
        tenantPlanName: tenant?.planName || user.tenantPlanName || 'Starter',
        tenantPlanMenuKeys: tenant?.menuKeys || user.tenantPlanMenuKeys || [],
        perumahan: tenant?.perumahan || profile.perumahan,
        rt: tenant?.rt || profile.rt,
        rw: tenant?.rw || profile.rw,
        kelurahan: tenant?.kelurahan || profile.kelurahan,
        kecamatan: tenant?.kecamatan || profile.kecamatan,
        kota: tenant?.kota || profile.kota,
        provinsi: tenant?.provinsi || profile.provinsi,
        latitude: tenant?.latitude ?? profile.latitude,
        longitude: tenant?.longitude ?? profile.longitude,
      };

      setProfile(userProfile);
      localStorage.setItem('user_profile', JSON.stringify(userProfile));
      localStorage.setItem('ewarga_tenant_slug', slug);
      sheetService.setRole(userProfile.role);

      setOtpData(prev => {
        const next = { ...prev };
        delete next[normalizedPhone];
        return next;
      });

      sheetService.addActivityLog('LOGIN_OTP', 'Sistem', `User ${user.name} login via WhatsApp OTP`, user.name);
      return { success: true };
    } catch (error: any) {
      console.error('Verify OTP error', error);
      return { success: false, message: error?.message || 'Terjadi kesalahan sistem.' };
    }
  };

  const register = async (slug: string, userData: any, residentData: any) => {
    try {
      await sheetService.registerUser(userData, residentData, slug);
      return { success: true };
    } catch (error: any) {
      console.error('Registration error', error);
      return { success: false, message: error?.message || 'Gagal melakukan pendaftaran. Silakan coba lagi.' };
    }
  };

  const logout = async () => {
    setProfile(defaultProfile);
    localStorage.removeItem('user_profile');
    sheetService.setRole('warga');
    await sheetService.logoutAppwrite();
  };

  const verifyAdminPassword = async (password: string): Promise<boolean> => {
    try {
      return await sheetService.verifyAdminPassword(password);
    } catch (error) {
      console.error('Verify admin password error', error);
      return false;
    }
  };

  return (
    <ProfileContext.Provider value={{ profile, updateProfile, login, sendOTP, verifyOTP, register, logout, verifyAdminPassword }}>
      {children}
    </ProfileContext.Provider>
  );
};

export const useProfile = () => {
  const context = useContext(ProfileContext);
  if (context === undefined) {
    throw new Error('useProfile must be used within a ProfileProvider');
  }
  return context;
};
