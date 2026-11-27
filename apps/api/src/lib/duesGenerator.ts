import { prisma } from './prisma.js';

// JS Date#getDay(): 0=Sunday..6=Saturday — indexed to match our Indonesian day names.
const HARI_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function daysInMonth(year: number, month1to12: number): number {
  return new Date(year, month1to12, 0).getDate();
}

// ISO 8601 week key ("2026-W33") — stable and consecutive across year boundaries, unlike a
// plain day-of-year count, so "already billed this week" comparisons stay correct in Jan/Dec.
function isoWeekKey(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = (d.getUTCDay() + 6) % 7; // Monday=0 .. Sunday=6
  d.setUTCDate(d.getUTCDate() - dayNum + 3);
  const firstThursday = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const weekNo =
    1 + Math.round(((d.getTime() - firstThursday.getTime()) / 86400000 - 3 + ((firstThursday.getUTCDay() + 6) % 7)) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function periodKeyFor(periode: string, today: Date): string {
  if (periode === 'Pekanan') return isoWeekKey(today);
  if (periode === 'Bulanan') return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  if (periode === 'Tahunan') return `${today.getFullYear()}`;
  return today.toISOString().slice(0, 10);
}

// Clamps the configured billing date to the last real day of the target month, so "tanggal 31"
// still fires in February instead of silently never matching.
function matchesSchedule(
  periode: string,
  hariPekanan: string | null,
  tanggalPenagihan: number | null,
  bulanPenagihan: number | null,
  today: Date
): boolean {
  if (periode === 'Pekanan') {
    return !!hariPekanan && HARI_NAMES[today.getDay()] === hariPekanan;
  }
  if (periode === 'Bulanan') {
    const target = Math.min(tanggalPenagihan || 1, daysInMonth(today.getFullYear(), today.getMonth() + 1));
    return today.getDate() === target;
  }
  if (periode === 'Tahunan') {
    const month = bulanPenagihan || 1;
    const target = Math.min(tanggalPenagihan || 1, daysInMonth(today.getFullYear(), month));
    return today.getMonth() + 1 === month && today.getDate() === target;
  }
  return false;
}

export interface GenerationResult {
  created: number;
  skipped: number;
  details: string[];
}

// Master Iuran / Iuran per Rumah each has its own plan-based RBAC key (iuran_master / iuran_rumah).
// A tenant whose plan doesn't include that key shouldn't have the scheduler auto-generate its bills
// either — unchecking the feature in the superadmin package editor should stop it everywhere, not
// just hide the menu. Cached per tenantId so a run touching many templates/batches for the same
// tenant only looks its plan up once.
async function getTenantMenuKeys(tenantId: string, cache: Map<string, string[]>): Promise<string[]> {
  if (cache.has(tenantId)) return cache.get(tenantId)!;
  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
  const plan = tenant?.planId ? await prisma.plan.findUnique({ where: { id: tenant.planId } }) : null;
  const menuKeys = Array.isArray(plan?.menuKeys) ? (plan!.menuKeys as string[]) : [];
  cache.set(tenantId, menuKeys);
  return menuKeys;
}

async function createIfAbsent(params: {
  tenantId: string;
  residentId: string;
  type: string;
  amount: number;
  sourceType: 'template' | 'rumah';
  sourceId: string;
  periodKey: string;
  keterangan?: string | null;
  today: Date;
}): Promise<'created' | 'skipped'> {
  // One bill per (source, period, resident) — re-running generation for the same day/week/
  // month/year never double-bills, whether triggered by cron or the manual button.
  const existing = await prisma.due.findFirst({
    where: {
      tenantId: params.tenantId,
      sourceType: params.sourceType,
      sourceId: params.sourceId,
      periodKey: params.periodKey,
      residentId: params.residentId,
    },
  });
  if (existing) return 'skipped';

  await prisma.due.create({
    data: {
      residentId: params.residentId,
      type: params.type,
      month: params.today.getMonth() + 1,
      year: params.today.getFullYear(),
      amount: params.amount,
      status: 'Belum',
      date: params.today.toISOString().slice(0, 10),
      sourceType: params.sourceType,
      sourceId: params.sourceId,
      periodKey: params.periodKey,
      keterangan: params.keterangan || null,
      tenantId: params.tenantId,
    },
  });
  return 'created';
}

async function generateFromTemplate(template: NonNullable<Awaited<ReturnType<typeof prisma.dueTemplate.findFirst>>>, today: Date, result: GenerationResult) {
  const periodKey = periodKeyFor(template.periode, today);
  const residents = await prisma.resident.findMany({ where: { tenantId: template.tenantId, status: 'Aktif' } });

  const targets: { residentId: string; amount: number }[] = [];

  if (template.jenisTagihan === 'Per KK') {
    for (const r of residents) targets.push({ residentId: r.id, amount: template.nominal });
  } else if (template.jenisTagihan === 'Per Rumah') {
    // Bill the address once even if two family cards (KK) share the same house — the physical
    // unit is the billing target, not the number of KK registered at it.
    const seen = new Set<string>();
    for (const r of residents) {
      const key = `${r.blok}|${r.noRumah}`;
      if (seen.has(key)) continue;
      seen.add(key);
      targets.push({ residentId: r.id, amount: template.nominal });
    }
  } else if (template.jenisTagihan === 'Per Orang') {
    for (const r of residents) {
      const members = Array.isArray(r.members) ? r.members : [];
      const count = members.length > 0 ? members.length : 1;
      targets.push({ residentId: r.id, amount: template.nominal * count });
    }
  }

  for (const t of targets) {
    const outcome = await createIfAbsent({
      tenantId: template.tenantId,
      residentId: t.residentId,
      type: template.nama,
      amount: t.amount,
      sourceType: 'template',
      sourceId: template.id,
      periodKey,
      today,
    });
    if (outcome === 'created') result.created++;
    else result.skipped++;
  }
  result.details.push(`Master Iuran "${template.nama}": ${targets.length} target diproses.`);
}

async function generateFromBatch(batch: NonNullable<Awaited<ReturnType<typeof prisma.rumahDuesBatch.findFirst>>>, today: Date, result: GenerationResult) {
  const periodKey = periodKeyFor(batch.periode, today);
  const items = await prisma.rumahDuesItem.findMany({ where: { tenantId: batch.tenantId, batchId: batch.id } });

  for (const item of items) {
    const outcome = await createIfAbsent({
      tenantId: batch.tenantId,
      residentId: item.residentId || '',
      type: batch.nama,
      amount: item.nominal,
      sourceType: 'rumah',
      sourceId: item.id,
      periodKey,
      keterangan: item.pic || item.deskripsi || null,
      today,
    });
    if (outcome === 'created') result.created++;
    else result.skipped++;
  }
  result.details.push(`Iuran per Rumah "${batch.nama}": ${items.length} rumah diproses.`);
}

/**
 * Runs the dues generator. Pass `force: true` (used by the manual "Generate Sekarang" button)
 * to generate now regardless of whether today matches the configured schedule — the cron job
 * always calls this without `force` so the daily run only bills templates/batches actually due
 * today. Either way, createIfAbsent's dedup means re-running is always safe.
 */
export async function runDuesGeneration(tenantId?: string, force = false): Promise<GenerationResult> {
  const today = new Date();
  const result: GenerationResult = { created: 0, skipped: 0, details: [] };

  const templateWhere = tenantId ? { tenantId, isActive: true } : { isActive: true };
  const batchWhere = tenantId ? { tenantId, isActive: true } : { isActive: true };

  const templates = await prisma.dueTemplate.findMany({ where: templateWhere });
  const batches = await prisma.rumahDuesBatch.findMany({ where: batchWhere });
  const planMenuKeysCache = new Map<string, string[]>();

  for (const template of templates) {
    if (!force && !matchesSchedule(template.periode, template.hariPekanan, template.tanggalPenagihan, template.bulanPenagihan, today)) {
      continue;
    }
    const menuKeys = await getTenantMenuKeys(template.tenantId, planMenuKeysCache);
    if (!menuKeys.includes('iuran_master')) {
      result.details.push(`Master Iuran "${template.nama}" dilewati: fitur Master Iuran tidak aktif di paket tenant.`);
      continue;
    }
    await generateFromTemplate(template, today, result);
  }

  for (const batch of batches) {
    if (!force && !matchesSchedule(batch.periode, batch.hariPekanan, batch.tanggalPenagihan, batch.bulanPenagihan, today)) {
      continue;
    }
    const menuKeys = await getTenantMenuKeys(batch.tenantId, planMenuKeysCache);
    if (!menuKeys.includes('iuran_rumah')) {
      result.details.push(`Iuran per Rumah "${batch.nama}" dilewati: fitur Iuran per Rumah tidak aktif di paket tenant.`);
      continue;
    }
    await generateFromBatch(batch, today, result);
  }

  return result;
}
