
export interface FamilyMember {
  nik: string;
  nama: string;
  peran: 'Kepala Keluarga' | 'Istri' | 'Anak' | 'Anggota';
  jenisKelamin: 'Laki-Laki' | 'Perempuan';
  agama: string;
  tempatLahir: string;
  tanggalLahir: string;
  pendidikan: string;
  pekerjaan: string;
  statusPerkawinan: string;
  noWhatsapp: string;
}

export interface Resident {
  id: string;
  noKK: string;
  statusKK: string;
  statusRumah: string;
  
  // Address
  alamat: string;
  blok: string;
  noRumah: string;
  rt: string;
  rw: string;
  kelurahan: string;
  kecamatan: string;
  kota: string;
  provinsi: string;
  gang?: string; // Optional, kept for backward compatibility if needed

  // Derived/Primary Contact
  kepalaKeluarga: string;
  nik?: string;
  nama?: string;
  tempatLahir?: string;
  tanggalLahir?: string;
  pekerjaan?: string;
  jenisKelamin?: string;
  members: FamilyMember[];
  noWhatsapp: string;
  status: 'Aktif' | 'Pindah' | 'Meninggal';
}

export interface DueRecord {
  id: string;
  residentId: string;
  type: 'Bulanan' | 'Gang' | 'Sampah';
  month: number;
  year: number;
  amount: number;
  status: 'Lunas' | 'Belum';
  date: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  date: string;
  category: 'Urgent' | 'Info' | 'Kegiatan';
  showOnDashboard: boolean;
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
  category: string;
  unitPrice?: number;
  quantity?: number;
  paymentMethod: 'Tunai' | 'Transfer';
  notes?: string;
}

export interface KasGangRecord extends Transaction {
  gangName: string;
}

export interface WasteDeposit {
  id: string;
  residentId: string;
  date: string;
  transactionType: 'Pemasukan' | 'Pengeluaran';
  paymentMethod: 'Tunai' | 'Transfer';
  wasteType: string;
  description: string;
  weight: number; // in kg
  pricePerKg: number;
  totalValue: number;
  gang?: string;
}

export interface GarbageSchedule {
  id: string;
  date: string;
  time: string;
  gang: string[];
  notes: string;
}

export interface Letter {
  id: string;
  residentId: string;
  residentName: string;
  type: string;
  date: string;
  status: 'Pending' | 'Disetujui' | 'Ditolak';
  notes: string;
  referenceNumber: string;
}

export interface Suggestion {
  id: string;
  name: string;
  date: string;
  subject: string;
  content: string;
  status: 'Pending' | 'Read' | 'Responded';
}

export interface OrganizationMember {
  id: string;
  position: string;
  name: string;
  period: string;
  photo?: string;
  order: number;
}
