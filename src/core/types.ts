export type MemberRole = 'parent' | 'child' | 'caregiver';

export type EventCategory = 'school' | 'health' | 'family' | 'work';

export type TaskRecurrence = 'once' | 'daily' | 'weekly';

export type ShoppingCategory = 'produce' | 'dairy' | 'pantry' | 'cleaning' | 'other';

export type NavTab =
  | 'dashboard'
  | 'calendar'
  | 'tasks'
  | 'shopping'
  | 'finance'
  | 'meals'
  | 'health'
  | 'assistant'
  | 'integrations'
  | 'family';

export interface Family {
  id: string;
  name: string;
  invite_code: string;
}

export interface Member {
  id: string;
  family_id: string;
  name: string;
  role: MemberRole;
  color: string;
  points: number;
}

export interface CalendarEvent {
  id: string;
  family_id: string;
  title: string;
  start_at: string; // ISO string
  end_at: string; // ISO string
  category: EventCategory;
  member_ids: string[];
  reminder_minutes: number;
  note?: string;
}

export interface TaskItem {
  id: string;
  family_id: string;
  title: string;
  assignee_id: string | null;
  due_date: string; // YYYY-MM-DD
  recurrence: TaskRecurrence;
  completed: boolean;
  points: number;
}

export interface ShoppingItem {
  id: string;
  family_id: string;
  name: string;
  quantity: string;
  category: ShoppingCategory;
  checked: boolean;
  added_by: string | null;
}

export type SyncMode = 'supabase' | 'local';

export interface SyncStatus {
  mode: SyncMode;
  connected: boolean;
  message: string;
}

export const ROLE_LABELS: Record<MemberRole, string> = {
  parent: 'Ebeveyn',
  child: 'Çocuk',
  caregiver: 'Bakıcı',
};

export const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  school: 'Okul',
  health: 'Sağlık',
  family: 'Aile',
  work: 'İş / Özel',
};

export const RECURRENCE_LABELS: Record<TaskRecurrence, string> = {
  once: 'Tek seferlik',
  daily: 'Günlük',
  weekly: 'Haftalık',
};

export const SHOPPING_CATEGORY_LABELS: Record<ShoppingCategory, string> = {
  produce: 'Manav & Meyve',
  dairy: 'Süt & Kahvaltılık',
  pantry: 'Temel Gıda',
  cleaning: 'Temizlik & Ev',
  other: 'Diğer',
};

export const MEMBER_COLORS = [
  '#C95D3A',
  '#468B6B',
  '#3A73A8',
  '#C78C26',
  '#8A5A9E',
  '#B84A62',
];
