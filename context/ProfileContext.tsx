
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
  sopLink: string;
  appUser?: AppUser;
  isLoggedIn: boolean;
}

interface ProfileContextType {
  profile: Profile;
  updateProfile: (newProfile: Partial<Profile>) => void;
  login: (username: string, password?: string) => Promise<{ success: boolean; message?: string }>;
  register: (userData: any, residentData: any) => Promise<{ success: boolean; message?: string }>;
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
  gangs: ['Gang 1', 'Gang 2', 'Gang 3', 'Gang 4', 'Gang Li', 'Gang Li Rusa'],
  sopLink: 'https://drive.google.com',
  isLoggedIn: false
};

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export const ProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<Profile>(() => {
    const saved = localStorage.getItem('user_profile');
    return saved ? JSON.parse(saved) : defaultProfile;
  });

  useEffect(() => {
    console.log('Appwrite Configured:', sheetService.useAppwrite());
    // Seed default admin if needed on startup
    sheetService.checkAndSeedUsers();
    // Sync role to sheetService
    if (profile.isLoggedIn && profile.role) {
      sheetService.setRole(profile.role);
      // Use email login for all staff roles to enable Team-based permissions in Appwrite
      if (profile.role !== 'warga' && profile.appUser) {
        sheetService.loginAppwriteWithEmail(profile.email, profile.appUser.password);
      } else {
        sheetService.loginAppwrite();
      }
    }
  }, [profile.isLoggedIn, profile.role, profile.email, profile.appUser]);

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

  const login = async (username: string, password?: string) => {
    try {
      console.log('Attempting login for:', username);
      const users = await sheetService.getUsers();
      console.log('Fetched users count:', users.length);
      if (users.length > 0) {
        console.log('User document keys:', Object.keys(users[0]));
      }
      console.log('Users data (no passwords):', users.map(u => ({ ...u, password: '***' })));
      
      let user = users.find(u => {
        const uName = (u.username || (u as any).userName || (u as any).Username || (u as any).name || '').toString().trim().toLowerCase();
        const uPass = (u.password || (u as any).Password || (u as any).pass || '').toString();
        const matches = uName === username.trim().toLowerCase() && uPass === password;
        if (matches) console.log('Robust match found for:', uName);
        return matches;
      });
      
      if (user) {
        console.log('User found:', user.username, 'Role:', user.role);
      } else {
        console.log('User not found with provided credentials');
      }

      // Support Blok + NoRumah as username & password for residents who don't have an account yet
      if (!user && username === password) {
        console.log('Checking for resident auto-login...');
        const residents = await sheetService.getResidents();
        const formattedUsername = username.replace(/\s+/g, '').toLowerCase();
        
        const resident = residents.find(r => {
          const blokNo = `${r.blok || ''}${r.noRumah || ''}`.replace(/\s+/g, '').toLowerCase();
          return blokNo === formattedUsername && blokNo.length > 0;
        });
        
        if (resident) {
          console.log('Resident found for auto-login:', resident.kepalaKeluarga);
          // Check if this resident already has a user account
          const existingUser = users.find(u => u.username.replace(/\s+/g, '').toLowerCase() === formattedUsername);
          
          if (!existingUser) {
            console.log('Auto-creating user account for resident...');
            // Auto-create user account for this resident
            const newUser: AppUser = {
              id: `user_${resident.id}_${formattedUsername}`,
              username: username,
              password: username,
              role: 'warga',
              name: resident.kepalaKeluarga,
              residentId: resident.id,
              noKK: resident.noKK,
              allowedMenus: []
            };
            await sheetService.addUser(newUser);
            user = newUser;
          } else if (existingUser.password === password) {
            console.log('Existing resident user account found');
            // They already have an account and the password matches
            user = existingUser;
          }
        }
      }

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
          // Use user's specific email if it exists, otherwise fallback to default format
          email: (user as any).email || `${user.username}@rt011.com`,
          role: user.role as any,
          photo: `https://ui-avatars.com/api/?name=${user.name}&background=random`,
          appUser: user,
          isLoggedIn: true
        };
        setProfile(userProfile);
        localStorage.setItem('user_profile', JSON.stringify(userProfile));
        sheetService.setRole(userProfile.role);
        
        // Use email login for all staff roles
        if (user.role !== 'warga') {
          await sheetService.loginAppwriteWithEmail(userProfile.email, user.password);
        } else {
          await sheetService.loginAppwrite();
        }
        
        // Log activity
        sheetService.addActivityLog('LOGIN', 'Sistem', `User ${user.name} berhasil login`, user.name);
        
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

  const logout = async () => {
    setProfile(defaultProfile);
    localStorage.removeItem('user_profile');
    sheetService.setRole('warga');
    await sheetService.logoutAppwrite();
  };

  const verifyAdminPassword = async (password: string): Promise<boolean> => {
    try {
      const users = await sheetService.getUsers();
      const admin = users.find(u => u.role === 'admin');
      return admin ? admin.password === password : false;
    } catch (error) {
      console.error('Verify admin password error', error);
      return false;
    }
  };

  return (
    <ProfileContext.Provider value={{ profile, updateProfile, login, register, logout, verifyAdminPassword }}>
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
