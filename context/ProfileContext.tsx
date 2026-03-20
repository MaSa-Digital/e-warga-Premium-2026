
import React, { createContext, useContext, useState, useEffect } from 'react';
import { AppUser } from '../types';
import { sheetService } from '../services/sheetService';
import { waService } from '../services/waService';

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
  sendOTP: (phone: string) => Promise<{ success: boolean; message?: string }>;
  verifyOTP: (phone: string, code: string) => Promise<{ success: boolean; message?: string }>;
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
  sopLink: 'https://drive.google.com/file/d/1zlzSKfGmtsCdoTD2EdqJEsU_9x63p-yn/view?usp=drive_link',
  isLoggedIn: false
};

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export const ProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<Profile>(() => {
    const saved = localStorage.getItem('user_profile');
    return saved ? JSON.parse(saved) : defaultProfile;
  });

  const [otpData, setOtpData] = useState<{ [phone: string]: { code: string; expiry: number } }>({});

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
      
      let user = users.find(u => {
        const uName = (u.username || (u as any).userName || (u as any).Username || (u as any).name || '').toString().trim().toLowerCase();
        const uPass = (u.password || (u as any).Password || (u as any).pass || '').toString();
        const matches = uName === username.trim().toLowerCase() && uPass === password;
        return matches;
      });
      
      if (user) {
        console.log('User found:', user.username, 'Role:', user.role);
      } else {
        console.log('User not found with provided credentials, checking NIK fallback...');
      }

      // 2. Support NIK as username & 6 last digits as password for residents
      if (!user && username && password) {
        const residents = await sheetService.getResidents();
        const resident = residents.find(r => r.nik === username.trim());
        
        if (resident && resident.nik) {
          const last6Digits = resident.nik.slice(-6);
          if (password === last6Digits) {
            console.log('NIK Login match found for:', resident.kepalaKeluarga);
            
            // Check if user account already exists for this resident
            user = users.find(u => u.residentId === resident.id || u.username === resident.nik);
            
            if (!user) {
              console.log('Auto-creating user account for NIK login...');
              const newUser: AppUser = {
                id: `user_${resident.id}`,
                username: resident.nik,
                password: last6Digits,
                role: 'warga',
                name: resident.kepalaKeluarga,
                residentId: resident.id,
                noKK: resident.noKK,
                allowedMenus: []
              };
              await sheetService.addUser(newUser);
              user = newUser;
            }
          }
        }
      }

      // 3. Support Blok + NoRumah as username & password (Legacy fallback)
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

  const sendOTP = async (phone: string) => {
    try {
      const residents = await sheetService.getResidents();
      const normalizedInput = waService.normalizePhoneNumber(phone);
      
      const resident = residents.find(r => {
        const rPhone = waService.normalizePhoneNumber(r.noWhatsapp || '');
        return rPhone === normalizedInput && rPhone.length > 0;
      });

      if (!resident) {
        return { success: false, message: 'Nomor WhatsApp tidak terdaftar sebagai warga.' };
      }

      // Generate 6-digit OTP
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      const expiry = Date.now() + 5 * 60 * 1000; // 5 minutes expiry

      setOtpData(prev => ({
        ...prev,
        [normalizedInput]: { code, expiry }
      }));

      // Get WA Config
      const waConfig = await sheetService.getWAConfig();
      if (!waConfig.apiKey || waConfig.status !== 'Connected') {
        // For testing/demo if not connected, we can log it to console
        console.log(`[DEMO MODE] OTP for ${phone}: ${code}`);
        // But we should still try to send if apiKey exists
        if (!waConfig.apiKey) {
          return { success: false, message: 'Gateway WhatsApp belum dikonfigurasi oleh Admin.' };
        }
      }

      const message = `Kode OTP login E-Warga Anda adalah: *${code}*. Kode ini berlaku selama 5 menit. Jangan berikan kode ini kepada siapapun.`;
      
      const sent = await waService.sendMessage(
        waConfig.apiKey,
        normalizedInput,
        message,
        waConfig.provider,
        resident.kepalaKeluarga,
        'Manual'
      );

      if (sent) {
        return { success: true };
      } else {
        return { success: false, message: 'Gagal mengirim OTP. Pastikan Gateway WA aktif.' };
      }
    } catch (error) {
      console.error('Send OTP error', error);
      return { success: false, message: 'Terjadi kesalahan sistem.' };
    }
  };

  const verifyOTP = async (phone: string, code: string) => {
    try {
      const normalizedPhone = waService.normalizePhoneNumber(phone);
      const stored = otpData[normalizedPhone];

      if (!stored) {
        return { success: false, message: 'Silakan minta kode OTP terlebih dahulu.' };
      }

      if (Date.now() > stored.expiry) {
        return { success: false, message: 'Kode OTP sudah kadaluarsa.' };
      }

      if (stored.code !== code) {
        return { success: false, message: 'Kode OTP salah.' };
      }

      // OTP Correct, find resident and login
      const residents = await sheetService.getResidents();
      const resident = residents.find(r => waService.normalizePhoneNumber(r.noWhatsapp || '') === normalizedPhone);

      if (!resident) {
        return { success: false, message: 'Data warga tidak ditemukan.' };
      }

      // Find or create user account
      const users = await sheetService.getUsers();
      const formattedUsername = `${resident.blok || ''}${resident.noRumah || ''}`.replace(/\s+/g, '').toLowerCase();
      
      let user = users.find(u => u.username.replace(/\s+/g, '').toLowerCase() === formattedUsername);

      if (!user) {
        // Auto-create user account
        const newUser: AppUser = {
          id: `user_${resident.id}_${formattedUsername}`,
          username: formattedUsername,
          password: formattedUsername, // Default password same as username
          role: 'warga',
          name: resident.kepalaKeluarga,
          residentId: resident.id,
          noKK: resident.noKK,
          allowedMenus: []
        };
        await sheetService.addUser(newUser);
        user = newUser;
      }

      // Check verification status
      if (resident.status === 'Menunggu Verifikasi') {
        return { success: false, message: 'Akun Anda sedang menunggu verifikasi dari Admin.' };
      }

      const userProfile: Profile = {
        ...profile,
        name: user.name,
        email: (user as any).email || `${user.username}@rt011.com`,
        role: user.role as any,
        photo: `https://ui-avatars.com/api/?name=${user.name}&background=random`,
        appUser: user,
        isLoggedIn: true
      };

      setProfile(userProfile);
      localStorage.setItem('user_profile', JSON.stringify(userProfile));
      sheetService.setRole(userProfile.role);
      await sheetService.loginAppwrite();
      
      // Clear OTP
      setOtpData(prev => {
        const next = { ...prev };
        delete next[normalizedPhone];
        return next;
      });

      sheetService.addActivityLog('LOGIN_OTP', 'Sistem', `User ${user.name} login via WhatsApp OTP`, user.name);

      return { success: true };
    } catch (error) {
      console.error('Verify OTP error', error);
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
