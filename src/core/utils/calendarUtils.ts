import type { CalendarEvent } from '../types';

export function formatTimeTR(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTR(isoOrDate: string): string {
  const d = isoOrDate.length === 10 ? new Date(`${isoOrDate}T12:00:00`) : new Date(isoOrDate);
  return d.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    weekday: 'short',
  });
}

export function toLocalDateKey(iso: string): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isSameDay(iso: string, targetDateKey: string): boolean {
  return toLocalDateKey(iso) === targetDateKey;
}

/**
 * Aynı zaman aralığına denk gelen ve en az bir ortak katılımcısı olan
 * (veya katılımcısı belirtilmemiş aile geneli) etkinliklerin ID setini döndürür.
 */
export function findConflictingEventIds(events: CalendarEvent[]): Set<string> {
  const conflicts = new Set<string>();

  for (let i = 0; i < events.length; i++) {
    for (let j = i + 1; j < events.length; j++) {
      const a = events[i];
      const b = events[j];
      const aStart = new Date(a.start_at).getTime();
      const aEnd = new Date(a.end_at).getTime();
      const bStart = new Date(b.start_at).getTime();
      const bEnd = new Date(b.end_at).getTime();

      const overlaps = aStart < bEnd && bStart < aEnd;
      if (!overlaps) continue;

      const sharedMember =
        a.member_ids.length === 0 ||
        b.member_ids.length === 0 ||
        a.member_ids.some((id) => b.member_ids.includes(id));

      if (sharedMember) {
        conflicts.add(a.id);
        conflicts.add(b.id);
      }
    }
  }

  return conflicts;
}

export function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}
