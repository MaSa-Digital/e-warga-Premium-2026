
import React, { createContext, useContext, useState, useEffect } from 'react';
import { AppUser } from '../types';
import { sheetService } from '../services/sheetService';

interface Profile {
  name: string;
  email: string;
  phone: string;
  role: 'warga' | 'admin' | 'petugas';
  photo: string;
  systemName: string;
  perumahan: string;
  rt: string;
  rw: string;
  gangs: string[];
  appUser?: AppUser;
}

interface ProfileContextType {
  profile: Profile;
  updateProfile: (newProfile: Partial<Profile>) => void;
  login: (username: string, password?: string) => Promise<boolean>;
  loginAsAdmin: (password: string) => Promise<boolean>; // Deprecated but kept for compatibility if needed
  logout: () => void;
}

const defaultProfile: Profile = {
  name: 'Admin RT011',
  email: 'admin@rt011.com',
  phone: '-',
  role: 'admin',
  photo: 'https://ui-avatars.com/api/?name=Admin&background=0f172a&color=fff',
  systemName: 'Premium System',
  perumahan: 'Perum. Puri Nirwana Residence',
  rt: '011',
  rw: '008',
  gangs: ['Gang 1', 'Gang 2', 'Gang 3', 'Gang 4', 'Gang Li', 'Gang Li Rusa']
};

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export const ProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<Profile>(() => {
    const saved = localStorage.getItem('user_profile');
    const p = saved ? JSON.parse(saved) : defaultProfile;
    return { ...p, role: 'admin' }; // Force admin for full access
  });

  const updateProfile = (newProfile: Partial<Profile>) => {
    setProfile(prev => {
      const updated = { ...prev, ...newProfile };
      localStorage.setItem('user_profile', JSON.stringify(updated));
      return updated;
    });
  };

  const login = async (username: string, password?: string) => {
    try {
      const users = await sheetService.getUsers();
      // Simple check. In production, use hashing.
      const user = users.find(u => u.username === username && u.password === password);
      
      if (user) {
        let profileRole: 'admin' | 'petugas' | 'warga' = 'admin';
        if (user.role === 'Warga') profileRole = 'warga';
        else if (user.role === 'Petugas') profileRole = 'petugas';
        else if (user.role === 'Read' || user.role === 'Write') profileRole = 'admin'; // Keep as admin for backward compatibility or define specifically
        
        const userProfile: Profile = {
          ...profile,
          name: user.name,
          email: `${user.username}@rt011.com`,
          role: profileRole,
          photo: `https://ui-avatars.com/api/?name=${user.name}&background=random`,
          appUser: user
        };
        setProfile(userProfile);
        localStorage.setItem('user_profile', JSON.stringify(userProfile));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Login error', error);
      return false;
    }
  };

  const loginAsAdmin = async (password: string) => {
    return login('admin', password);
  };

  const logout = () => {
    setProfile(defaultProfile);
    localStorage.removeItem('user_profile');
  };

  return (
    <ProfileContext.Provider value={{ profile, updateProfile, login, loginAsAdmin, logout }}>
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
