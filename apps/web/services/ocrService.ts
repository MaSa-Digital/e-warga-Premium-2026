import { sheetService } from './sheetService';

export type OcrDocType = 'ktp' | 'kk';

export type OcrMember = {
  nik: string;
  nama: string;
  jenisKelamin: 'Laki-Laki' | 'Perempuan';
  tempatLahir: string;
  tanggalLahir: string;
  agama: string;
  pendidikan: string;
  pekerjaan: string;
  statusPerkawinan: string;
  peran: 'Kepala Keluarga' | 'Istri' | 'Anak' | 'Anggota';
};

export type OcrResult = {
  documentType: 'KTP' | 'KK';
  noKK: string;
  nik: string;
  nama: string;
  kepalaKeluarga: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: 'Laki-Laki' | 'Perempuan';
  alamat: string;
  blok: string;
  noRumah: string;
  rt: string;
  rw: string;
  kelurahan: string;
  kecamatan: string;
  kota: string;
  provinsi: string;
  agama: string;
  statusPerkawinan: string;
  pekerjaan: string;
  pendidikan: string;
  members: OcrMember[];
};

export async function compressImage(file: File): Promise<{ mimeType: string; imageBase64: string; previewUrl: string }> {
  const previewUrl = URL.createObjectURL(file);
  try {
    const bitmap = await createImageBitmap(file);
    const max = 1400;
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Gagal memproses gambar.');
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
    return { mimeType: 'image/jpeg', imageBase64: dataUrl.split(',')[1] || '', previewUrl };
  } catch {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Gagal membaca file.'));
      reader.readAsDataURL(file);
    });
    return {
      mimeType: file.type || 'image/jpeg',
      imageBase64: dataUrl.split(',')[1] || '',
      previewUrl,
    };
  }
}

export async function scanIdentityDocument(type: OcrDocType, file: File, inviteToken?: string): Promise<OcrResult> {
  const payload = await compressImage(file);
  const API_URL = import.meta.env.DEV ? '/api' : (import.meta.env.VITE_API_URL || '/api');
  const token = sheetService.getToken();
  const response = await fetch(`${API_URL}/ocr/identity`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      type,
      mimeType: payload.mimeType,
      imageBase64: payload.imageBase64,
      ...(inviteToken ? { inviteToken } : {}),
    }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || 'Gagal membaca dokumen.');
  return body.result as OcrResult;
}
