
import React, { createContext, useContext, useState, useEffect } from 'react';

interface Profile {
  name: string;
  email: string;
  phone: string;
  role: 'warga' | 'admin';
  photo: string;
  systemName: string;
  perumahan: string;
  rt: string;
  rw: string;
  gangs: string[];
}

interface ProfileContextType {
  profile: Profile;
  updateProfile: (newProfile: Partial<Profile>) => void;
  loginAsAdmin: (password: string) => boolean;
  logout: () => void;
}

const defaultProfile: Profile = {
  name: 'Warga RT011',
  email: '-',
  phone: '-',
  role: 'warga',
  photo: 'https://picsum.photos/seed/user/200/200',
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
    return saved ? JSON.parse(saved) : defaultProfile;
  });

  const updateProfile = (newProfile: Partial<Profile>) => {
    setProfile(prev => {
      const updated = { ...prev, ...newProfile };
      localStorage.setItem('user_profile', JSON.stringify(updated));
      return updated;
    });
  };

  const loginAsAdmin = (password: string) => {
    if (password === 'admin123') {
      const adminProfile: Profile = {
        ...profile,
        name: 'Admin RT011',
        email: 'rtsebelaspnr@gmail.com',
        role: 'admin',
        photo: 'https://picsum.photos/seed/admin/200/200'
      };
      setProfile(adminProfile);
      localStorage.setItem('user_profile', JSON.stringify(adminProfile));
      return true;
    }
    return false;
  };

  const logout = () => {
    setProfile(defaultProfile);
    localStorage.removeItem('user_profile');
  };

  return (
    <ProfileContext.Provider value={{ profile, updateProfile, loginAsAdmin, logout }}>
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
