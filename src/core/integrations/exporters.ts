import type { CalendarEvent, ShoppingItem } from '../types';
import { EVENT_CATEGORY_LABELS, SHOPPING_CATEGORY_LABELS } from '../types';

function formatIcsDate(iso: string): string {
  const d = new Date(iso);
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/**
 * Apple Calendar, Google Calendar ve Outlook uyumlu RFC 5545 .ics dosyası üretir.
 */
export function generateICS(familyName: string, events: CalendarEvent[]): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MadenciHome//Aile Asistani//TR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(familyName)}`,
  ];

  for (const evt of events) {
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${evt.id}@madencihome.app`);
    lines.push(`DTSTAMP:${formatIcsDate(new Date().toISOString())}`);
    lines.push(`DTSTART:${formatIcsDate(evt.start_at)}`);
    lines.push(`DTEND:${formatIcsDate(evt.end_at)}`);
    lines.push(`SUMMARY:${escapeIcsText(evt.title)}`);
    lines.push(`CATEGORIES:${EVENT_CATEGORY_LABELS[evt.category]}`);
    if (evt.note) {
      lines.push(`DESCRIPTION:${escapeIcsText(evt.note)}`);
    }
    if (evt.reminder_minutes > 0) {
      lines.push('BEGIN:VALARM');
      lines.push(`TRIGGER:-PT${evt.reminder_minutes}M`);
      lines.push('ACTION:DISPLAY');
      lines.push(`DESCRIPTION:${escapeIcsText(evt.title)}`);
      lines.push('END:VALARM');
    }
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadICS(familyName: string, events: CalendarEvent[]): void {
  const content = generateICS(familyName, events);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'MadenciHome-Takvim.ics';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildGoogleCalendarUrl(evt: CalendarEvent): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: evt.title,
    dates: `${formatIcsDate(evt.start_at)}/${formatIcsDate(evt.end_at)}`,
    details: evt.note || 'MadenciHome Aile Takvimi',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function formatShoppingListText(
  familyName: string,
  items: ShoppingItem[]
): string {
  const open = items.filter((i) => !i.checked);
  if (open.length === 0) {
    return `${familyName} — Alışveriş listesi şu an boş.`;
  }

  const lines = [`🛒 ${familyName} — Alışveriş Listesi (${open.length} ürün)`, ''];
  const grouped = new Map<string, ShoppingItem[]>();
  for (const item of open) {
    const label = SHOPPING_CATEGORY_LABELS[item.category];
    const arr = grouped.get(label) || [];
    arr.push(item);
    grouped.set(label, arr);
  }

  for (const [cat, list] of grouped.entries()) {
    lines.push(`• ${cat}:`);
    for (const item of list) {
      lines.push(`  - ${item.name} (${item.quantity})`);
    }
  }
  return lines.join('\n');
}

export function buildWhatsAppShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
