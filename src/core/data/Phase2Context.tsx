import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  BillItem,
  FinanceTransaction,
  HealthProfile,
  MealPlanItem,
  MealType,
  MedicationItem,
  PantryItem,
  PantryStatus,
  RewardItem,
  RewardRedemption,
  SavingsGoal,
  VaultDocType,
  VaultDocument,
} from '../phase2Types';
import { dateKey } from './seed';
import { useFamily } from './FamilyContext';
import { encryptSecretText } from '../crypto/vaultCrypto';

const PHASE2_STORAGE_KEY = 'madencihome_phase2_v1';

interface Phase2Snapshot {
  transactions: FinanceTransaction[];
  bills: BillItem[];
  savings: SavingsGoal[];
  meals: MealPlanItem[];
  pantry: PantryItem[];
  healthProfiles: HealthProfile[];
  medications: MedicationItem[];
  vaultDocs: VaultDocument[];
  rewards: RewardItem[];
  redemptions: RewardRedemption[];
  pointToTlRate: number; // 10 puan = X TL
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createPhase2Seed(familyId: string): Phase2Snapshot {
  return {
    transactions: [
      {
        id: 'tx-1',
        family_id: familyId,
        title: 'Aylık Maaş Geliri',
        amount: 68000,
        type: 'income',
        category: 'salary',
        paid_by: 'mem-baba',
        tx_date: dateKey(-8),
      },
      {
        id: 'tx-2',
        family_id: familyId,
        title: 'Haftalık Market Alışverişi',
        amount: 4850,
        type: 'expense',
        category: 'market',
        paid_by: 'mem-anne',
        tx_date: dateKey(-3),
      },
      {
        id: 'tx-3',
        family_id: familyId,
        title: 'Manav & Kasap',
        amount: 5100,
        type: 'expense',
        category: 'market',
        paid_by: 'mem-baba',
        tx_date: dateKey(-1),
      },
      {
        id: 'tx-4',
        family_id: familyId,
        title: 'Okul Servis Ücreti',
        amount: 4200,
        type: 'expense',
        category: 'school',
        paid_by: 'mem-anne',
        tx_date: dateKey(-2),
      },
      {
        id: 'tx-5',
        family_id: familyId,
        title: 'Yakıt Dolumu',
        amount: 2400,
        type: 'expense',
        category: 'transport',
        paid_by: 'mem-baba',
        tx_date: dateKey(0),
      },
    ],
    bills: [
      {
        id: 'bill-1',
        family_id: familyId,
        title: 'Elektrik Faturası',
        amount: 1420,
        due_date: dateKey(2),
        paid: false,
      },
      {
        id: 'bill-2',
        family_id: familyId,
        title: 'Ev İnterneti (Fiber)',
        amount: 640,
        due_date: dateKey(5),
        paid: false,
      },
      {
        id: 'bill-3',
        family_id: familyId,
        title: 'Doğalgaz Faturası',
        amount: 2150,
        due_date: dateKey(-1),
        paid: true,
      },
    ],
    savings: [
      {
        id: 'sav-1',
        family_id: familyId,
        title: 'Yaz Tatili Fonu',
        target_amount: 45000,
        current_amount: 26500,
      },
      {
        id: 'sav-2',
        family_id: familyId,
        title: 'Acil Durum & Sağlık Fonu',
        target_amount: 30000,
        current_amount: 18000,
      },
    ],
    meals: [
      {
        id: 'meal-1',
        family_id: familyId,
        day_index: 0,
        meal_type: 'dinner',
        title: 'Mercimek Çorbası & Fırın Tavuk',
        ingredients: ['Kırmızı Mercimek', 'Tavuk But', 'Patates', 'Havuç'],
      },
      {
        id: 'meal-2',
        family_id: familyId,
        day_index: 1,
        meal_type: 'dinner',
        title: 'Zeytinyağlı Taze Fasulye & Pilav',
        ingredients: ['Taze Fasulye', 'Pirinç', 'Domates', 'Zeytinyağı'],
      },
      {
        id: 'meal-3',
        family_id: familyId,
        day_index: 2,
        meal_type: 'dinner',
        title: 'Ev Yapımı Köfte & Yoğurtlu Salata',
        ingredients: ['Kıyma', 'Soğan', 'Yoğurt', 'Salatalık'],
      },
      {
        id: 'meal-4',
        family_id: familyId,
        day_index: 3,
        meal_type: 'dinner',
        title: 'Kıymalı Makarna & Mevsim Salata',
        ingredients: ['Makarna', 'Kıyma', 'Domates', 'Marul'],
      },
      {
        id: 'meal-5',
        family_id: familyId,
        day_index: 4,
        meal_type: 'dinner',
        title: 'Fırında Somon & Roka Salatası',
        ingredients: ['Somon', 'Roka', 'Limon', 'Zeytinyağı'],
      },
    ],
    pantry: [
      { id: 'pan-1', family_id: familyId, name: 'Kırmızı Mercimek', quantity: '1 kg', status: 'ok' },
      { id: 'pan-2', family_id: familyId, name: 'Zeytinyağı', quantity: '500 ml', status: 'low' },
      { id: 'pan-3', family_id: familyId, name: 'Pirinç', quantity: '1.5 kg', status: 'ok' },
      { id: 'pan-4', family_id: familyId, name: 'Tavuk But', quantity: '0', status: 'out' },
      { id: 'pan-5', family_id: familyId, name: 'Makarna', quantity: '3 paket', status: 'ok' },
      { id: 'pan-6', family_id: familyId, name: 'Yoğurt', quantity: 'Az kaldı', status: 'low' },
    ],
    healthProfiles: [
      {
        id: 'hp-1',
        family_id: familyId,
        member_id: 'mem-anne',
        blood_type: 'A Rh+',
        allergies: 'Polen (bahar ayları)',
        notes: 'Yıllık göz kontrolü Mayıs ayında',
      },
      {
        id: 'hp-2',
        family_id: familyId,
        member_id: 'mem-baba',
        blood_type: '0 Rh+',
        allergies: 'Bilinen alerji yok',
        notes: 'Check-up tamamlandı',
      },
      {
        id: 'hp-3',
        family_id: familyId,
        member_id: 'mem-cocuk',
        blood_type: 'A Rh+',
        allergies: 'Fıstık (hafif hassasiyet)',
        notes: 'Çocuk doktoru: Dr. Selin Kaya · Aşı takvimi güncel',
      },
    ],
    medications: [
      {
        id: 'med-1',
        family_id: familyId,
        member_id: 'mem-cocuk',
        name: 'D Vitamini Damla',
        dosage: '3 damla',
        schedule_time: '08:30',
        taken_today: true,
      },
      {
        id: 'med-2',
        family_id: familyId,
        member_id: 'mem-anne',
        name: 'Magnezyum Takviyesi',
        dosage: '1 tablet',
        schedule_time: '21:00',
        taken_today: false,
      },
    ],
    vaultDocs: [],
    rewards: [
      { id: 'rew-1', family_id: familyId, title: '30 dk Ekstra Oyun / Ekran Süresi', cost_points: 20, allowance_tl: 0 },
      { id: 'rew-2', family_id: familyId, title: 'Haftalık Ekstra Harçlık', cost_points: 30, allowance_tl: 75 },
      { id: 'rew-3', family_id: familyId, title: 'Hafta Sonu Sinema / Kitap Seçimi', cost_points: 50, allowance_tl: 150 },
    ],
    redemptions: [],
    pointToTlRate: 25, // 10 puan = 25 TL
  };
}

function loadPhase2(familyId: string): Phase2Snapshot {
  try {
    const raw = localStorage.getItem(PHASE2_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Phase2Snapshot;
      if (parsed && Array.isArray(parsed.transactions)) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  const seed = createPhase2Seed(familyId);
  localStorage.setItem(PHASE2_STORAGE_KEY, JSON.stringify(seed));
  return seed;
}

interface Phase2ContextValue {
  transactions: FinanceTransaction[];
  bills: BillItem[];
  savings: SavingsGoal[];
  meals: MealPlanItem[];
  pantry: PantryItem[];
  healthProfiles: HealthProfile[];
  medications: MedicationItem[];
  vaultDocs: VaultDocument[];
  rewards: RewardItem[];
  redemptions: RewardRedemption[];
  pointToTlRate: number;
  addTransaction: (input: Omit<FinanceTransaction, 'id' | 'family_id'>) => void;
  deleteTransaction: (id: string) => void;
  addBill: (input: Omit<BillItem, 'id' | 'family_id' | 'paid'>) => void;
  toggleBillPaid: (id: string) => void;
  contributeSavings: (id: string, amount: number) => void;
  upsertMeal: (input: {
    day_index: number;
    meal_type: MealType;
    title: string;
    ingredients: string[];
  }) => void;
  addPantryItem: (input: { name: string; quantity: string; status: PantryStatus }) => void;
  cyclePantryStatus: (id: string) => void;
  deletePantryItem: (id: string) => void;
  sendMissingMealIngredientsToShopping: (mealId: string) => Promise<number>;
  upsertHealthProfile: (memberId: string, blood_type: string, allergies: string, notes: string) => void;
  addMedication: (input: Omit<MedicationItem, 'id' | 'family_id' | 'taken_today'>) => void;
  toggleMedicationTaken: (id: string) => void;
  deleteMedication: (id: string) => void;
  addVaultDocument: (input: {
    title: string;
    doc_type: VaultDocType;
    plainSecret: string;
    pin: string;
  }) => Promise<void>;
  deleteVaultDocument: (id: string) => void;
  addReward: (input: { title: string; cost_points: number; allowance_tl: number }) => void;
  redeemReward: (rewardId: string, memberId: string) => Promise<boolean>;
}

const Phase2Context = createContext<Phase2ContextValue | null>(null);

export function Phase2Provider({ children }: { children: React.ReactNode }) {
  const { family, members, addShoppingItem, adjustMemberPoints, showToast } = useFamily();
  const [state, setState] = useState<Phase2Snapshot>(() => loadPhase2(family.id));

  const updateState = useCallback((updater: (prev: Phase2Snapshot) => Phase2Snapshot) => {
    setState((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(PHASE2_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === PHASE2_STORAGE_KEY && e.newValue) {
        try {
          setState(JSON.parse(e.newValue) as Phase2Snapshot);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const addTransaction = useCallback(
    (input: Omit<FinanceTransaction, 'id' | 'family_id'>) => {
      const item: FinanceTransaction = {
        id: makeId('tx'),
        family_id: family.id,
        ...input,
      };
      updateState((prev) => ({
        ...prev,
        transactions: [item, ...prev.transactions],
      }));
      showToast(`${input.type === 'income' ? 'Gelir' : 'Gider'} kaydı eklendi.`);
    },
    [family.id, updateState, showToast]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((t) => t.id !== id),
      }));
      showToast('Finans kaydı silindi.');
    },
    [updateState, showToast]
  );

  const addBill = useCallback(
    (input: Omit<BillItem, 'id' | 'family_id' | 'paid'>) => {
      const bill: BillItem = {
        id: makeId('bill'),
        family_id: family.id,
        paid: false,
        ...input,
      };
      updateState((prev) => ({ ...prev, bills: [bill, ...prev.bills] }));
      showToast(`${input.title} faturası eklendi.`);
    },
    [family.id, updateState, showToast]
  );

  const toggleBillPaid = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        bills: prev.bills.map((b) => (b.id === id ? { ...b, paid: !b.paid } : b)),
      }));
    },
    [updateState]
  );

  const contributeSavings = useCallback(
    (id: string, amount: number) => {
      if (amount <= 0) return;
      updateState((prev) => ({
        ...prev,
        savings: prev.savings.map((s) =>
          s.id === id ? { ...s, current_amount: s.current_amount + amount } : s
        ),
      }));
      showToast(`Birikim hedefine +${amount.toLocaleString('tr-TR')} ₺ eklendi.`);
    },
    [updateState, showToast]
  );

  const upsertMeal = useCallback(
    (input: { day_index: number; meal_type: MealType; title: string; ingredients: string[] }) => {
      updateState((prev) => {
        const existing = prev.meals.find(
          (m) => m.day_index === input.day_index && m.meal_type === input.meal_type
        );
        if (existing) {
          return {
            ...prev,
            meals: prev.meals.map((m) =>
              m.id === existing.id
                ? { ...m, title: input.title, ingredients: input.ingredients }
                : m
            ),
          };
        }
        return {
          ...prev,
          meals: [
            ...prev.meals,
            {
              id: makeId('meal'),
              family_id: family.id,
              ...input,
            },
          ],
        };
      });
      showToast('Yemek planı güncellendi.');
    },
    [family.id, updateState, showToast]
  );

  const addPantryItem = useCallback(
    (input: { name: string; quantity: string; status: PantryStatus }) => {
      const item: PantryItem = {
        id: makeId('pan'),
        family_id: family.id,
        ...input,
      };
      updateState((prev) => ({ ...prev, pantry: [item, ...prev.pantry] }));
      showToast(`${input.name} kilere eklendi.`);
    },
    [family.id, updateState, showToast]
  );

  const cyclePantryStatus = useCallback(
    (id: string) => {
      const order: PantryStatus[] = ['ok', 'low', 'out'];
      updateState((prev) => ({
        ...prev,
        pantry: prev.pantry.map((p) => {
          if (p.id !== id) return p;
          const nextStatus = order[(order.indexOf(p.status) + 1) % order.length];
          return { ...p, status: nextStatus };
        }),
      }));
    },
    [updateState]
  );

  const deletePantryItem = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        pantry: prev.pantry.filter((p) => p.id !== id),
      }));
    },
    [updateState]
  );

  const sendMissingMealIngredientsToShopping = useCallback(
    async (mealId: string): Promise<number> => {
      const meal = state.meals.find((m) => m.id === mealId);
      if (!meal) return 0;
      const inStockLower = new Set(
        state.pantry
          .filter((p) => p.status === 'ok')
          .map((p) => p.name.trim().toLowerCase())
      );
      const missing = meal.ingredients.filter(
        (ing) => !inStockLower.has(ing.trim().toLowerCase())
      );
      for (const ing of missing) {
        await addShoppingItem({ name: ing, quantity: '1 paket / kg', category: 'pantry' });
      }
      if (missing.length === 0) {
        showToast('Bu yemek için tüm malzemeler kilerde mevcut!');
      } else {
        showToast(`${missing.length} eksik malzeme alışveriş listesine eklendi.`);
      }
      return missing.length;
    },
    [state.meals, state.pantry, addShoppingItem, showToast]
  );

  const upsertHealthProfile = useCallback(
    (memberId: string, blood_type: string, allergies: string, notes: string) => {
      updateState((prev) => {
        const exists = prev.healthProfiles.some((h) => h.member_id === memberId);
        if (exists) {
          return {
            ...prev,
            healthProfiles: prev.healthProfiles.map((h) =>
              h.member_id === memberId ? { ...h, blood_type, allergies, notes } : h
            ),
          };
        }
        return {
          ...prev,
          healthProfiles: [
            ...prev.healthProfiles,
            {
              id: makeId('hp'),
              family_id: family.id,
              member_id: memberId,
              blood_type,
              allergies,
              notes,
            },
          ],
        };
      });
      showToast('Sağlık profili güncellendi.');
    },
    [family.id, updateState, showToast]
  );

  const addMedication = useCallback(
    (input: Omit<MedicationItem, 'id' | 'family_id' | 'taken_today'>) => {
      const med: MedicationItem = {
        id: makeId('med'),
        family_id: family.id,
        taken_today: false,
        ...input,
      };
      updateState((prev) => ({ ...prev, medications: [med, ...prev.medications] }));
      showToast(`${input.name} ilaç takibine eklendi.`);
    },
    [family.id, updateState, showToast]
  );

  const toggleMedicationTaken = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        medications: prev.medications.map((m) =>
          m.id === id ? { ...m, taken_today: !m.taken_today } : m
        ),
      }));
    },
    [updateState]
  );

  const deleteMedication = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        medications: prev.medications.filter((m) => m.id !== id),
      }));
    },
    [updateState]
  );

  const addVaultDocument = useCallback(
    async (input: {
      title: string;
      doc_type: VaultDocType;
      plainSecret: string;
      pin: string;
    }) => {
      const encrypted = await encryptSecretText(input.plainSecret, input.pin);
      const doc: VaultDocument = {
        id: makeId('vault'),
        family_id: family.id,
        title: input.title,
        doc_type: input.doc_type,
        ...encrypted,
        created_at: new Date().toISOString(),
      };
      updateState((prev) => ({
        ...prev,
        vaultDocs: [doc, ...prev.vaultDocs],
      }));
      showToast(`"${input.title}" AES-GCM ile şifrelenip kasaya kaydedildi.`);
    },
    [family.id, updateState, showToast]
  );

  const deleteVaultDocument = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        vaultDocs: prev.vaultDocs.filter((d) => d.id !== id),
      }));
      showToast('Belge kasadan silindi.');
    },
    [updateState, showToast]
  );

  const addReward = useCallback(
    (input: { title: string; cost_points: number; allowance_tl: number }) => {
      const rew: RewardItem = {
        id: makeId('rew'),
        family_id: family.id,
        ...input,
      };
      updateState((prev) => ({ ...prev, rewards: [...prev.rewards, rew] }));
      showToast('Yeni ödül kataloğa eklendi.');
    },
    [family.id, updateState, showToast]
  );

  const redeemReward = useCallback(
    async (rewardId: string, memberId: string): Promise<boolean> => {
      const reward = state.rewards.find((r) => r.id === rewardId);
      const member = members.find((m) => m.id === memberId);
      if (!reward || !member) return false;
      if (member.points < reward.cost_points) {
        showToast(`${member.name} için yeterli puan yok (${reward.cost_points} puan gerekli).`);
        return false;
      }
      await adjustMemberPoints(member.id, -reward.cost_points);
      const entry: RewardRedemption = {
        id: makeId('red'),
        member_id: member.id,
        reward_title: reward.title,
        cost_points: reward.cost_points,
        allowance_tl: reward.allowance_tl,
        redeemed_at: new Date().toISOString(),
      };
      updateState((prev) => ({
        ...prev,
        redemptions: [entry, ...prev.redemptions],
      }));
      showToast(`${member.name} "${reward.title}" ödülünü aldı!`);
      return true;
    },
    [state.rewards, members, adjustMemberPoints, updateState, showToast]
  );

  return (
    <Phase2Context.Provider
      value={{
        transactions: state.transactions,
        bills: state.bills,
        savings: state.savings,
        meals: state.meals,
        pantry: state.pantry,
        healthProfiles: state.healthProfiles,
        medications: state.medications,
        vaultDocs: state.vaultDocs,
        rewards: state.rewards,
        redemptions: state.redemptions,
        pointToTlRate: state.pointToTlRate,
        addTransaction,
        deleteTransaction,
        addBill,
        toggleBillPaid,
        contributeSavings,
        upsertMeal,
        addPantryItem,
        cyclePantryStatus,
        deletePantryItem,
        sendMissingMealIngredientsToShopping,
        upsertHealthProfile,
        addMedication,
        toggleMedicationTaken,
        deleteMedication,
        addVaultDocument,
        deleteVaultDocument,
        addReward,
        redeemReward,
      }}
    >
      {children}
    </Phase2Context.Provider>
  );
}

export function usePhase2(): Phase2ContextValue {
  const ctx = useContext(Phase2Context);
  if (!ctx) throw new Error('usePhase2 must be used inside Phase2Provider');
  return ctx;
}
