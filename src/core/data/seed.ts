import type { CalendarEvent, Family, Member, ShoppingItem, TaskItem } from '../types';

function isoTodayAt(hour: number, minute = 0, dayOffset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function dateKey(dayOffset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export interface FamilySnapshot {
  family: Family;
  members: Member[];
  events: CalendarEvent[];
  tasks: TaskItem[];
  shopping: ShoppingItem[];
}

export function createInitialSeed(): FamilySnapshot {
  const familyId = 'fam-madenci-001';

  const members: Member[] = [
    {
      id: 'mem-anne',
      family_id: familyId,
      name: 'Anne',
      role: 'parent',
      color: '#C95D3A',
      points: 0,
    },
    {
      id: 'mem-baba',
      family_id: familyId,
      name: 'Baba',
      role: 'parent',
      color: '#3A73A8',
      points: 0,
    },
    {
      id: 'mem-cocuk',
      family_id: familyId,
      name: 'Ege',
      role: 'child',
      color: '#468B6B',
      points: 45,
    },
  ];

  const events: CalendarEvent[] = [
    {
      id: 'evt-1',
      family_id: familyId,
      title: 'Okul Veli Toplantısı',
      start_at: isoTodayAt(16, 0, 0),
      end_at: isoTodayAt(17, 0, 0),
      category: 'school',
      member_ids: ['mem-anne', 'mem-baba'],
      reminder_minutes: 30,
      note: '3-B sınıfı, öğretmen görüşmesi',
    },
    {
      id: 'evt-2',
      family_id: familyId,
      title: 'Ege Diş Hekimi Kontrolü',
      start_at: isoTodayAt(16, 30, 0),
      end_at: isoTodayAt(17, 30, 0),
      category: 'health',
      member_ids: ['mem-baba', 'mem-cocuk'],
      reminder_minutes: 60,
      note: '6 aylık rutin kontrol (veli toplantısıyla saat çakışması var)',
    },
    {
      id: 'evt-3',
      family_id: familyId,
      title: 'Aile Akşam Yürüyüşü',
      start_at: isoTodayAt(19, 30, 0),
      end_at: isoTodayAt(20, 30, 0),
      category: 'family',
      member_ids: ['mem-anne', 'mem-baba', 'mem-cocuk'],
      reminder_minutes: 15,
      note: 'Sahil parkı',
    },
    {
      id: 'evt-4',
      family_id: familyId,
      title: 'Basketbol Antrenmanı',
      start_at: isoTodayAt(17, 0, 1),
      end_at: isoTodayAt(18, 30, 1),
      category: 'school',
      member_ids: ['mem-cocuk'],
      reminder_minutes: 30,
      note: 'Spor çantasını hazırlamayı unutma',
    },
  ];

  const tasks: TaskItem[] = [
    {
      id: 'tsk-1',
      family_id: familyId,
      title: 'Matematik ödevini bitir',
      assignee_id: 'mem-cocuk',
      due_date: dateKey(0),
      recurrence: 'daily',
      completed: false,
      points: 15,
    },
    {
      id: 'tsk-2',
      family_id: familyId,
      title: 'Odayı topla ve oyuncakları yerleştir',
      assignee_id: 'mem-cocuk',
      due_date: dateKey(0),
      recurrence: 'daily',
      completed: true,
      points: 10,
    },
    {
      id: 'tsk-3',
      family_id: familyId,
      title: 'Elektrik faturasını kontrol et',
      assignee_id: 'mem-baba',
      due_date: dateKey(0),
      recurrence: 'once',
      completed: false,
      points: 0,
    },
    {
      id: 'tsk-4',
      family_id: familyId,
      title: 'Haftalık çamaşır ve ütü düzeni',
      assignee_id: 'mem-anne',
      due_date: dateKey(1),
      recurrence: 'weekly',
      completed: false,
      points: 0,
    },
  ];

  const shopping: ShoppingItem[] = [
    {
      id: 'shp-1',
      family_id: familyId,
      name: 'Günlük Süt',
      quantity: '2 litre',
      category: 'dairy',
      checked: false,
      added_by: 'mem-anne',
    },
    {
      id: 'shp-2',
      family_id: familyId,
      name: 'Domates & Salatalık',
      quantity: '1 kg',
      category: 'produce',
      checked: false,
      added_by: 'mem-anne',
    },
    {
      id: 'shp-3',
      family_id: familyId,
      name: 'Tam Buğday Ekmek',
      quantity: '1 adet',
      category: 'pantry',
      checked: false,
      added_by: 'mem-baba',
    },
    {
      id: 'shp-4',
      family_id: familyId,
      name: 'Bulaşık Makinesi Tableti',
      quantity: '1 paket',
      category: 'cleaning',
      checked: true,
      added_by: 'mem-baba',
    },
  ];

  return {
    family: {
      id: familyId,
      name: 'Madenci Ailesi',
      invite_code: 'MDN482',
    },
    members,
    events,
    tasks,
    shopping,
  };
}
