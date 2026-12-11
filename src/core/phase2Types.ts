export type FinanceCategory =
  | 'market'
  | 'bills'
  | 'school'
  | 'health'
  | 'transport'
  | 'home'
  | 'salary'
  | 'other';

export interface FinanceTransaction {
  id: string;
  family_id: string;
  title: string;
  amount: number;
  type: 'income' | 'expense';
  category: FinanceCategory;
  paid_by: string | null;
  tx_date: string; // YYYY-MM-DD
}

export interface BillItem {
  id: string;
  family_id: string;
  title: string;
  amount: number;
  due_date: string;
  paid: boolean;
}

export interface SavingsGoal {
  id: string;
  family_id: string;
  title: string;
  target_amount: number;
  current_amount: number;
}

export type MealType = 'breakfast' | 'dinner';

export interface MealPlanItem {
  id: string;
  family_id: string;
  day_index: number; // 0 = Pazartesi .. 6 = Pazar
  meal_type: MealType;
  title: string;
  ingredients: string[];
}

export type PantryStatus = 'ok' | 'low' | 'out';

export interface PantryItem {
  id: string;
  family_id: string;
  name: string;
  quantity: string;
  status: PantryStatus;
}

export interface HealthProfile {
  id: string;
  family_id: string;
  member_id: string;
  blood_type: string;
  allergies: string;
  notes: string;
}

export interface MedicationItem {
  id: string;
  family_id: string;
  member_id: string | null;
  name: string;
  dosage: string;
  schedule_time: string; // HH:mm
  taken_today: boolean;
}

export type VaultDocType = 'identity' | 'passport' | 'insurance' | 'health' | 'other';

export interface VaultDocument {
  id: string;
  family_id: string;
  title: string;
  doc_type: VaultDocType;
  encrypted_payload: string;
  salt: string;
  iv: string;
  created_at: string;
}

export interface RewardItem {
  id: string;
  family_id: string;
  title: string;
  cost_points: number;
  allowance_tl: number;
}

export interface RewardRedemption {
  id: string;
  member_id: string;
  reward_title: string;
  cost_points: number;
  allowance_tl: number;
  redeemed_at: string;
}

export const FINANCE_CATEGORY_LABELS: Record<FinanceCategory, string> = {
  market: 'Market & Gıda',
  bills: 'Faturalar',
  school: 'Okul & Eğitim',
  health: 'Sağlık',
  transport: 'Ulaşım & Yakıt',
  home: 'Ev & Kira',
  salary: 'Maaş / Gelir',
  other: 'Diğer',
};

export const MONTHLY_BUDGET_LIMITS: Partial<Record<FinanceCategory, number>> = {
  market: 12000,
  bills: 5500,
  school: 6000,
  health: 3000,
  transport: 4500,
};

export const WEEKDAYS_FULL_TR = [
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
  'Pazar',
];

export const PANTRY_STATUS_LABELS: Record<PantryStatus, string> = {
  ok: 'Yeterli',
  low: 'Azalıyor',
  out: 'Bitti',
};

export const VAULT_DOC_LABELS: Record<VaultDocType, string> = {
  identity: 'Kimlik',
  passport: 'Pasaport',
  insurance: 'Sigorta Poliçesi',
  health: 'Sağlık / Aşı',
  other: 'Diğer Belge',
};
