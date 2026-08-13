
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
  status?: 'Aktif' | 'Meninggal' | 'Pindah';
  isPetugas?: boolean;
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
  status: 'Aktif' | 'Pindah' | 'Meninggal' | 'Menunggu Verifikasi';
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
  residentId?: string;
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

export interface AppUser {
  id: string;
  username: string;
  email?: string;
  password?: string; // omitted in list responses
  role: 'admin' | 'petugas' | 'staff' | 'bendahara' | 'sekertaris' | 'satpam' | 'warga';
  allowedMenus: string[]; // List of menu paths or names
  name: string;
  residentId?: string;
  noKK?: string;
  tenantId?: string;
  tenantSlug?: string;
  tenantName?: string;
}

export interface MudikRecord {
  id: string;
  residentId?: string;
  residentName?: string;
  alamat?: string;
  blok?: string;
  noRumah?: string;
  gang?: string;
  startDate: string;
  endDate: string;
  departureDate?: string; // For backward compatibility
  returnDate?: string;    // For backward compatibility
  destination: string;
  emergencyContact: string;
  status: string; // Changed from union to string for more flexibility
  notes: string;
  transportation?: string;
  reportedAt?: string;
  reportedBy?: string;
}

export interface SecurityGuard {
  id: string;
  name: string;
  shift: 'Pagi' | 'Siang' | 'Malam';
  date: string;
  location: string;
  notes: string;
  photo?: string;
  whatsapp?: string;
}

export interface GuestBookEntry {
  id: string;
  name: string;
  visitDate: string;
  visitTime: string;
  purpose: string;
  hostResidentId?: string;
  hostName?: string;
  vehicleNumber?: string;
  photo?: string;
  status?: 'Sedang di dalam' | 'Checkout' | 'Menginap';
  type?: 'Tamu' | 'Keluarga' | 'Kurir' | 'Pekerja' | 'Lainnya';
  checkoutDate?: string;
  checkoutTime?: string;
}

export interface Package {
  id: string;
  recipientResidentId: string;
  courier: string;
  arrivalDate: string;
  arrivalTime: string;
  status: 'Diterima Satpam' | 'Diambil Warga';
  pickupDate?: string;
  photo?: string;
  receivedBy?: string;
}

export interface Asset {
  id: string;
  name: string;
  category: 'Elektronik' | 'Peralatan' | 'Infrastruktur' | 'Mabel' | 'Lainnya';
  condition: 'Baik' | 'Rusak Ringan' | 'Rusak Berat' | 'Hilang';
  location: string;
  purchaseDate: string;
  purchasePrice: number;
  quantity: number;
  responsiblePerson: string;
  ownerType: 'RT' | 'Gang';
  gangName?: string;
  notes?: string;
  imageUrl?: string;
}

export interface AssetLoan {
  id: string;
  assetId: string;
  assetName: string;
  residentId: string;
  residentName: string;
  loanDate: string;
  expectedReturnDate: string;
  actualReturnDate?: string;
  status: 'Dipinjam' | 'Dikembalikan' | 'Terlambat';
  purpose: string;
  quantity: number;
  ownerType: 'RT' | 'Gang';
  notes?: string;
}

export interface SocialFundRecord {
  id: string;
  residentId: string;
  residentName: string;
  blok?: string;
  noRumah?: string;
  noKK?: string;
  date: string;
  amount: number;
  category: 'Kematian' | 'Sakit' | 'Bencana' | 'Lainnya';
  description: string;
  notes?: string;
  kasTransactionId?: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  module: string;
  description: string;
  user: string;
  timestamp: string;
}

export interface WAGatewayConfig {
  id: string;
  provider: 'Fonnte' | 'Wablas' | 'Custom';
  apiKey: string;
  senderNumber: string;
  status: 'Connected' | 'Disconnected';
  updatedAt: string;
  dueDate?: string;
}

export interface WAMessageTemplate {
  id: string;
  name: string;
  category: 'Tagihan' | 'Informasi' | 'Undangan' | 'Lainnya';
  content: string;
  variables: string[];
}

export interface WAMessageLog {
  id: string;
  recipientNumber: string;
  recipientName: string;
  message: string;
  status: 'Sent' | 'Failed' | 'Pending';
  timestamp: string;
  type: 'Broadcast' | 'Manual' | 'Reminder';
  error?: string;
}
