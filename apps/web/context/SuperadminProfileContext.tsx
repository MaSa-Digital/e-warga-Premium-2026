import React, { createContext, useContext, useState } from 'react';
import { PlatformAdmin } from '../types';
import { superadminService } from '../services/superadminService';

interface SuperadminProfile {
  isLoggedIn: boolean;
  admin: PlatformAdmin | null;
}

interface SuperadminProfileContextType {
  profile: SuperadminProfile;
  login: (username: string, password: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
}

const STORAGE_KEY = 'superadmin_profile';

const defaultProfile: SuperadminProfile = { isLoggedIn: false, admin: null };

const SuperadminProfileContext = createContext<SuperadminProfileContextType | undefined>(undefined);

export const SuperadminProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<SuperadminProfile>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : defaultProfile;
  });

  const login = async (username: string, password: string) => {
    try {
      const { admin } = await superadminService.login(username, password);
      const next: SuperadminProfile = { isLoggedIn: true, admin };
      setProfile(next);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return { success: true };
    } catch (error: any) {
      return { success: false, message: error?.message || 'Terjadi kesalahan sistem.' };
    }
  };

  const logout = () => {
    superadminService.setToken(null);
    setProfile(defaultProfile);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <SuperadminProfileContext.Provider value={{ profile, login, logout }}>
      {children}
    </SuperadminProfileContext.Provider>
  );
};

export const useSuperadminProfile = () => {
  const context = useContext(SuperadminProfileContext);
  if (context === undefined) {
    throw new Error('useSuperadminProfile must be used within a SuperadminProfileProvider');
  }
  return context;
};
