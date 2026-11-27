export const REQUESTED_STATUS = 'requested';

export function isPendingResident(status?: string | null) {
  const value = String(status || '').trim();
  return value === 'requested' || value === '0' || value === 'Menunggu Verifikasi';
}
