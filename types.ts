
export interface FamilyMember {
  nik: string;
  nama: string;
  peran: 'Kepala Keluarga' | 'Istri' | 'Anak' | 'Anggota';
}

export interface Resident {
  id: string;
  noKK: string;
  kepalaKeluarga: string;
  members: FamilyMember[];
  noWhatsapp: string;
  alamat: string;
  blok: string;
  noRumah: string;
  gang: string;
  statusDues: 'Lunas' | 'Menunggak';
}

export interface DueRecord {
  id: string;
  residentId: string;
  tipe: 'Bulanan' | 'Gang' | 'Sampah';
  bulan: string; // YYYY-MM
  jumlah: number;
  status: 'Lunas' | 'Belum';
  tanggalBayar?: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  date: string;
  category: 'Urgent' | 'Info' | 'Kegiatan';
}

export interface Activity {
  id: string;
  name: string;
  date: string;
  time: string;
  location: string;
  description: string;
}

export interface TrashSchedule {
  day: string;
  type: string;
  time: string;
}

export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: 'Masuk' | 'Keluar';
}

export interface KasGangRecord extends Transaction {
  gangName: string;
}

export interface WasteDeposit {
  id: string;
  residentId: string;
  date: string;
  wasteType: 'Plastik' | 'Kertas' | 'Logam' | 'Minyak Jelantah';
  weight: number; // in kg or liters
  totalValue: number;
}
