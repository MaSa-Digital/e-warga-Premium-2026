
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
  isLoggedIn: boolean;
}

interface ProfileContextType {
  profile: Profile;
  updateProfile: (newProfile: Partial<Profile>) => void;
  login: (username: string, password?: string) => Promise<{ success: boolean; message?: string }>;
  register: (userData: any, residentData: any) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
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
  gangs: ['Gang 1', 'Gang 2', 'Gang 3', 'Gang 4', 'Gang Li', 'Gang Li Rusa'],
  isLoggedIn: false
};

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export const ProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<Profile>(() => {
    const saved = localStorage.getItem('user_profile');
    return saved ? JSON.parse(saved) : defaultProfile;
  });

  useEffect(() => {
    // Seed default admin if needed on startup
    sheetService.checkAndSeedAdmin();
  }, []);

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
      const user = users.find(u => u.username === username && u.password === password);
      
      if (user) {
        // Check resident status if it's a resident
        if (user.role === 'warga' && user.residentId) {
          const residents = await sheetService.getResidents();
          const resident = residents.find(r => r.id === user.residentId);
          if (resident && resident.status === 'Menunggu Verifikasi') {
            return { success: false, message: 'Akun Anda sedang menunggu verifikasi dari Admin.' };
          }
        }

        const userProfile: Profile = {
          ...profile,
          name: user.name,
          email: `${user.username}@rt011.com`,
          role: user.role as any,
          photo: `https://ui-avatars.com/api/?name=${user.name}&background=random`,
          appUser: user,
          isLoggedIn: true
        };
        setProfile(userProfile);
        localStorage.setItem('user_profile', JSON.stringify(userProfile));
        return { success: true };
      }
      return { success: false, message: 'Username atau Password salah.' };
    } catch (error) {
      console.error('Login error', error);
      return { success: false, message: 'Terjadi kesalahan sistem.' };
    }
  };

  const register = async (userData: any, residentData: any) => {
    try {
      // Check if username already exists
      const users = await sheetService.getUsers();
      if (users.find(u => u.username === userData.username)) {
        return { success: false, message: 'Username sudah digunakan.' };
      }
      
      await sheetService.registerUser(userData, residentData);
      return { success: true };
    } catch (error) {
      console.error('Registration error', error);
      return { success: false, message: 'Gagal melakukan pendaftaran. Silakan coba lagi.' };
    }
  };

  const logout = () => {
    setProfile(defaultProfile);
    localStorage.removeItem('user_profile');
  };

  return (
    <ProfileContext.Provider value={{ profile, updateProfile, login, register, logout }}>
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
