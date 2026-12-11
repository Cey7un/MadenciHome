import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  CalendarEvent,
  EventCategory,
  Family,
  Member,
  MemberRole,
  ShoppingCategory,
  ShoppingItem,
  SyncStatus,
  TaskItem,
  TaskRecurrence,
} from '../types';
import { createInitialSeed, type FamilySnapshot } from './seed';
import { isSupabaseConfigured, supabase } from './supabaseClient';
import { generateInviteCode } from '../utils/calendarUtils';
import { sendLocalNotification } from '../notifications/pushManager';

const STORAGE_KEY = 'madencihome_snapshot_v1';
const ACTIVE_MEMBER_KEY = 'madencihome_active_member_v1';
const ACTIVE_FAMILY_ID_KEY = 'madencihome_active_family_id_v1';

interface FamilyContextValue {
  family: Family;
  members: Member[];
  events: CalendarEvent[];
  tasks: TaskItem[];
  shopping: ShoppingItem[];
  activeMember: Member;
  syncStatus: SyncStatus;
  toastMessage: string | null;
  setActiveMemberId: (id: string) => void;
  showToast: (msg: string) => void;
  addEvent: (input: {
    title: string;
    start_at: string;
    end_at: string;
    category: EventCategory;
    member_ids: string[];
    reminder_minutes: number;
    note?: string;
  }) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  addTask: (input: {
    title: string;
    assignee_id: string | null;
    due_date: string;
    recurrence: TaskRecurrence;
    points: number;
  }) => Promise<void>;
  toggleTask: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  addShoppingItem: (input: {
    name: string;
    quantity: string;
    category: ShoppingCategory;
  }) => Promise<void>;
  toggleShoppingItem: (id: string) => Promise<void>;
  deleteShoppingItem: (id: string) => Promise<void>;
  clearCheckedShopping: () => Promise<void>;
  addMember: (input: { name: string; role: MemberRole; color: string }) => Promise<void>;
  removeMember: (id: string) => Promise<void>;
  updateFamilyName: (name: string) => Promise<void>;
  createNewFamily: (familyName: string, creatorName: string) => Promise<void>;
  joinFamilyByCode: (inviteCode: string, memberName: string, role: MemberRole) => Promise<boolean>;
  adjustMemberPoints: (memberId: string, delta: number) => Promise<void>;
  resetDemoData: () => void;
  retrySupabaseSync: () => Promise<void>;
}

const FamilyContext = createContext<FamilyContextValue | null>(null);

function loadLocalSnapshot(): FamilySnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FamilySnapshot;
      if (parsed?.family && Array.isArray(parsed.members) && parsed.members.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  const seed = createInitialSeed();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
  return seed;
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function FamilyProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<FamilySnapshot>(() => loadLocalSnapshot());
  const [activeMemberId, setActiveMemberIdState] = useState<string>(() => {
    return localStorage.getItem(ACTIVE_MEMBER_KEY) || '';
  });
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    mode: 'local',
    connected: false,
    message: isSupabaseConfigured ? 'Supabase bağlantısı kontrol ediliyor...' : 'Yerel Depolama Modu',
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3000);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const persistLocal = useCallback((next: FamilySnapshot) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  }, []);

  const updateSnapshot = useCallback(
    (updater: (prev: FamilySnapshot) => FamilySnapshot) => {
      setSnapshot((prev) => {
        const next = updater(prev);
        persistLocal(next);
        return next;
      });
    },
    [persistLocal]
  );

  // Sync between browser tabs in local mode
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setSnapshot(JSON.parse(e.newValue) as FamilySnapshot);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const fetchSupabaseFamily = useCallback(
    async (familyId: string) => {
      if (!supabase) return false;
      const [famRes, memRes, evtRes, tskRes, shpRes] = await Promise.all([
        supabase.from('families').select('*').eq('id', familyId).single(),
        supabase.from('members').select('*').eq('family_id', familyId).order('created_at'),
        supabase.from('calendar_events').select('*').eq('family_id', familyId).order('start_at'),
        supabase.from('tasks').select('*').eq('family_id', familyId).order('due_date'),
        supabase.from('shopping_items').select('*').eq('family_id', familyId).order('created_at'),
      ]);

      if (famRes.error || !famRes.data) return false;

      const next: FamilySnapshot = {
        family: famRes.data as Family,
        members: (memRes.data || []) as Member[],
        events: (evtRes.data || []) as CalendarEvent[],
        tasks: (tskRes.data || []) as TaskItem[],
        shopping: (shpRes.data || []) as ShoppingItem[],
      };

      if (next.members.length > 0) {
        setSnapshot(next);
        persistLocal(next);
      }
      return true;
    },
    [persistLocal]
  );

  const connectSupabase = useCallback(async () => {
    if (!supabase) {
      setSyncStatus({
        mode: 'local',
        connected: false,
        message: 'Yerel Mod (Supabase anahtarı tanımlı değil)',
      });
      return;
    }

    try {
      const savedFamilyId = localStorage.getItem(ACTIVE_FAMILY_ID_KEY);
      const { data: families, error } = await supabase
        .from('families')
        .select('*')
        .limit(5);

      if (error) {
        setSyncStatus({
          mode: 'local',
          connected: false,
          message: 'Yerel Mod (Supabase uyandırılmayı veya SQL şemasını bekliyor)',
        });
        return;
      }

      if (families && families.length > 0) {
        const target =
          families.find((f) => f.id === savedFamilyId) || families[0];
        localStorage.setItem(ACTIVE_FAMILY_ID_KEY, target.id);
        await fetchSupabaseFamily(target.id);
      } else {
        // İlk kez canlı Supabase bağlantısında Madenci Ailesi başlangıç kaydını oluştur
        const { data: createdFam, error: createErr } = await supabase
          .from('families')
          .insert({ name: 'Madenci Ailesi', invite_code: generateInviteCode() })
          .select()
          .single();

        if (!createErr && createdFam) {
          await supabase.from('members').insert([
            { family_id: createdFam.id, name: 'Anne', role: 'parent', color: '#C95D3A', points: 0 },
            { family_id: createdFam.id, name: 'Baba', role: 'parent', color: '#3A73A8', points: 0 },
            { family_id: createdFam.id, name: 'Ege', role: 'child', color: '#468B6B', points: 25 },
          ]);
          localStorage.setItem(ACTIVE_FAMILY_ID_KEY, createdFam.id);
          await fetchSupabaseFamily(createdFam.id);
        }
      }

      setSyncStatus({
        mode: 'supabase',
        connected: true,
        message: 'Supabase Canlı Senkronizasyon Aktif',
      });
    } catch {
      setSyncStatus({
        mode: 'local',
        connected: false,
        message: 'Yerel Mod (Supabase şu an çevrimdışı / uykuda)',
      });
    }
  }, [fetchSupabaseFamily]);

  useEffect(() => {
    void connectSupabase();
  }, [connectSupabase]);

  // Supabase Realtime subscription when connected
  useEffect(() => {
    if (!supabase || syncStatus.mode !== 'supabase' || !syncStatus.connected) return;
    const familyId = snapshot.family.id;

    const channel = supabase
      .channel(`madencihome-${familyId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'calendar_events', filter: `family_id=eq.${familyId}` },
        () => void fetchSupabaseFamily(familyId)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks', filter: `family_id=eq.${familyId}` },
        () => void fetchSupabaseFamily(familyId)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'shopping_items', filter: `family_id=eq.${familyId}` },
        () => void fetchSupabaseFamily(familyId)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'members', filter: `family_id=eq.${familyId}` },
        () => void fetchSupabaseFamily(familyId)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'families', filter: `id=eq.${familyId}` },
        () => void fetchSupabaseFamily(familyId)
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [syncStatus.mode, syncStatus.connected, snapshot.family.id, fetchSupabaseFamily]);

  const activeMember =
    snapshot.members.find((m) => m.id === activeMemberId) || snapshot.members[0];

  const setActiveMemberId = useCallback((id: string) => {
    setActiveMemberIdState(id);
    localStorage.setItem(ACTIVE_MEMBER_KEY, id);
  }, []);

  const addEvent = useCallback(
    async (input: {
      title: string;
      start_at: string;
      end_at: string;
      category: EventCategory;
      member_ids: string[];
      reminder_minutes: number;
      note?: string;
    }) => {
      const item: CalendarEvent = {
        id: makeId('evt'),
        family_id: snapshot.family.id,
        ...input,
      };
      if (syncStatus.mode === 'supabase' && supabase) {
        const { error } = await supabase.from('calendar_events').insert({
          family_id: snapshot.family.id,
          title: input.title,
          start_at: input.start_at,
          end_at: input.end_at,
          category: input.category,
          member_ids: input.member_ids,
          reminder_minutes: input.reminder_minutes,
          note: input.note || '',
          created_by: activeMember?.id || null,
        });
        if (!error) {
          await fetchSupabaseFamily(snapshot.family.id);
          showToast('Etkinlik takvime eklendi.');
          return;
        }
      }
      updateSnapshot((prev) => ({
        ...prev,
        events: [...prev.events, item].sort((a, b) => a.start_at.localeCompare(b.start_at)),
      }));
      showToast('Etkinlik takvime eklendi.');
      void sendLocalNotification('Yeni Takvim Etkinliği', `${input.title} eklendi.`);
    },
    [snapshot.family.id, syncStatus.mode, activeMember?.id, fetchSupabaseFamily, updateSnapshot, showToast]
  );

  const deleteEvent = useCallback(
    async (id: string) => {
      if (syncStatus.mode === 'supabase' && supabase) {
        await supabase.from('calendar_events').delete().eq('id', id);
        await fetchSupabaseFamily(snapshot.family.id);
        showToast('Etkinlik silindi.');
        return;
      }
      updateSnapshot((prev) => ({
        ...prev,
        events: prev.events.filter((e) => e.id !== id),
      }));
      showToast('Etkinlik silindi.');
    },
    [syncStatus.mode, snapshot.family.id, fetchSupabaseFamily, updateSnapshot, showToast]
  );

  const addTask = useCallback(
    async (input: {
      title: string;
      assignee_id: string | null;
      due_date: string;
      recurrence: TaskRecurrence;
      points: number;
    }) => {
      const item: TaskItem = {
        id: makeId('tsk'),
        family_id: snapshot.family.id,
        completed: false,
        ...input,
      };
      if (syncStatus.mode === 'supabase' && supabase) {
        const { error } = await supabase.from('tasks').insert({
          family_id: snapshot.family.id,
          title: input.title,
          assignee_id: input.assignee_id,
          due_date: input.due_date,
          recurrence: input.recurrence,
          points: input.points,
          created_by: activeMember?.id || null,
        });
        if (!error) {
          await fetchSupabaseFamily(snapshot.family.id);
          showToast('Yeni görev eklendi.');
          return;
        }
      }
      updateSnapshot((prev) => ({
        ...prev,
        tasks: [item, ...prev.tasks],
      }));
      showToast('Yeni görev eklendi.');
    },
    [snapshot.family.id, syncStatus.mode, activeMember?.id, fetchSupabaseFamily, updateSnapshot, showToast]
  );

  const toggleTask = useCallback(
    async (id: string) => {
      const target = snapshot.tasks.find((t) => t.id === id);
      if (!target) return;
      const nextCompleted = !target.completed;
      const delta = target.points > 0 ? (nextCompleted ? target.points : -target.points) : 0;

      if (syncStatus.mode === 'supabase' && supabase) {
        await supabase.from('tasks').update({ completed: nextCompleted }).eq('id', id);
        if (delta !== 0 && target.assignee_id) {
          const assignee = snapshot.members.find((m) => m.id === target.assignee_id);
          if (assignee) {
            await supabase
              .from('members')
              .update({ points: Math.max(0, assignee.points + delta) })
              .eq('id', assignee.id);
          }
        }
        await fetchSupabaseFamily(snapshot.family.id);
        return;
      }

      updateSnapshot((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, completed: nextCompleted } : t)),
        members:
          delta !== 0 && target.assignee_id
            ? prev.members.map((m) =>
                m.id === target.assignee_id
                  ? { ...m, points: Math.max(0, m.points + delta) }
                  : m
              )
            : prev.members,
      }));
      if (nextCompleted && delta > 0) {
        showToast(`Harika! +${delta} puan kazanıldı.`);
      }
    },
    [snapshot.tasks, snapshot.members, snapshot.family.id, syncStatus.mode, fetchSupabaseFamily, updateSnapshot, showToast]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      if (syncStatus.mode === 'supabase' && supabase) {
        await supabase.from('tasks').delete().eq('id', id);
        await fetchSupabaseFamily(snapshot.family.id);
        showToast('Görev silindi.');
        return;
      }
      updateSnapshot((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== id),
      }));
      showToast('Görev silindi.');
    },
    [syncStatus.mode, snapshot.family.id, fetchSupabaseFamily, updateSnapshot, showToast]
  );

  const addShoppingItem = useCallback(
    async (input: { name: string; quantity: string; category: ShoppingCategory }) => {
      const item: ShoppingItem = {
        id: makeId('shp'),
        family_id: snapshot.family.id,
        checked: false,
        added_by: activeMember?.id || null,
        ...input,
      };
      if (syncStatus.mode === 'supabase' && supabase) {
        const { error } = await supabase.from('shopping_items').insert({
          family_id: snapshot.family.id,
          name: input.name,
          quantity: input.quantity,
          category: input.category,
          added_by: activeMember?.id || null,
        });
        if (!error) {
          await fetchSupabaseFamily(snapshot.family.id);
          showToast(`${input.name} alışveriş listesine eklendi.`);
          return;
        }
      }
      updateSnapshot((prev) => ({
        ...prev,
        shopping: [item, ...prev.shopping],
      }));
      showToast(`${input.name} alışveriş listesine eklendi.`);
    },
    [snapshot.family.id, activeMember?.id, syncStatus.mode, fetchSupabaseFamily, updateSnapshot, showToast]
  );

  const toggleShoppingItem = useCallback(
    async (id: string) => {
      const target = snapshot.shopping.find((s) => s.id === id);
      if (!target) return;
      if (syncStatus.mode === 'supabase' && supabase) {
        await supabase.from('shopping_items').update({ checked: !target.checked }).eq('id', id);
        await fetchSupabaseFamily(snapshot.family.id);
        return;
      }
      updateSnapshot((prev) => ({
        ...prev,
        shopping: prev.shopping.map((s) => (s.id === id ? { ...s, checked: !s.checked } : s)),
      }));
    },
    [snapshot.shopping, snapshot.family.id, syncStatus.mode, fetchSupabaseFamily, updateSnapshot]
  );

  const deleteShoppingItem = useCallback(
    async (id: string) => {
      if (syncStatus.mode === 'supabase' && supabase) {
        await supabase.from('shopping_items').delete().eq('id', id);
        await fetchSupabaseFamily(snapshot.family.id);
        return;
      }
      updateSnapshot((prev) => ({
        ...prev,
        shopping: prev.shopping.filter((s) => s.id !== id),
      }));
    },
    [syncStatus.mode, snapshot.family.id, fetchSupabaseFamily, updateSnapshot]
  );

  const clearCheckedShopping = useCallback(async () => {
    if (syncStatus.mode === 'supabase' && supabase) {
      await supabase
        .from('shopping_items')
        .delete()
        .eq('family_id', snapshot.family.id)
        .eq('checked', true);
      await fetchSupabaseFamily(snapshot.family.id);
      showToast('Alınan ürünler temizlendi.');
      return;
    }
    updateSnapshot((prev) => ({
      ...prev,
      shopping: prev.shopping.filter((s) => !s.checked),
    }));
    showToast('Alınan ürünler temizlendi.');
  }, [syncStatus.mode, snapshot.family.id, fetchSupabaseFamily, updateSnapshot, showToast]);

  const addMember = useCallback(
    async (input: { name: string; role: MemberRole; color: string }) => {
      const member: Member = {
        id: makeId('mem'),
        family_id: snapshot.family.id,
        points: 0,
        ...input,
      };
      if (syncStatus.mode === 'supabase' && supabase) {
        const { error } = await supabase.from('members').insert({
          family_id: snapshot.family.id,
          name: input.name,
          role: input.role,
          color: input.color,
          points: 0,
        });
        if (!error) {
          await fetchSupabaseFamily(snapshot.family.id);
          showToast(`${input.name} aileye eklendi.`);
          return;
        }
      }
      updateSnapshot((prev) => ({
        ...prev,
        members: [...prev.members, member],
      }));
      showToast(`${input.name} aileye eklendi.`);
    },
    [snapshot.family.id, syncStatus.mode, fetchSupabaseFamily, updateSnapshot, showToast]
  );

  const removeMember = useCallback(
    async (id: string) => {
      if (snapshot.members.length <= 1) {
        showToast('Ailede en az bir üye kalmalıdır.');
        return;
      }
      if (syncStatus.mode === 'supabase' && supabase) {
        await supabase.from('members').delete().eq('id', id);
        await fetchSupabaseFamily(snapshot.family.id);
        showToast('Üye kaldırıldı.');
        return;
      }
      updateSnapshot((prev) => ({
        ...prev,
        members: prev.members.filter((m) => m.id !== id),
      }));
      showToast('Üye kaldırıldı.');
    },
    [snapshot.members.length, snapshot.family.id, syncStatus.mode, fetchSupabaseFamily, updateSnapshot, showToast]
  );

  const updateFamilyName = useCallback(
    async (name: string) => {
      if (syncStatus.mode === 'supabase' && supabase) {
        await supabase.from('families').update({ name }).eq('id', snapshot.family.id);
        await fetchSupabaseFamily(snapshot.family.id);
        showToast('Aile adı güncellendi.');
        return;
      }
      updateSnapshot((prev) => ({
        ...prev,
        family: { ...prev.family, name },
      }));
      showToast('Aile adı güncellendi.');
    },
    [syncStatus.mode, snapshot.family.id, fetchSupabaseFamily, updateSnapshot, showToast]
  );

  const createNewFamily = useCallback(
    async (familyName: string, creatorName: string) => {
      const code = generateInviteCode();
      if (syncStatus.mode === 'supabase' && supabase) {
        const { data: fam, error } = await supabase
          .from('families')
          .insert({ name: familyName, invite_code: code })
          .select()
          .single();
        if (!error && fam) {
          await supabase.from('members').insert({
            family_id: fam.id,
            name: creatorName,
            role: 'parent',
            color: '#C95D3A',
            points: 0,
          });
          localStorage.setItem(ACTIVE_FAMILY_ID_KEY, fam.id);
          await fetchSupabaseFamily(fam.id);
          showToast(`${familyName} oluşturuldu! Davet kodu: ${code}`);
          return;
        }
      }
      const famId = makeId('fam');
      const creator: Member = {
        id: makeId('mem'),
        family_id: famId,
        name: creatorName,
        role: 'parent',
        color: '#C95D3A',
        points: 0,
      };
      const next: FamilySnapshot = {
        family: { id: famId, name: familyName, invite_code: code },
        members: [creator],
        events: [],
        tasks: [],
        shopping: [],
      };
      setSnapshot(next);
      persistLocal(next);
      setActiveMemberId(creator.id);
      showToast(`${familyName} oluşturuldu! Davet kodu: ${code}`);
    },
    [syncStatus.mode, fetchSupabaseFamily, persistLocal, setActiveMemberId, showToast]
  );

  const joinFamilyByCode = useCallback(
    async (inviteCode: string, memberName: string, role: MemberRole): Promise<boolean> => {
      const clean = inviteCode.trim().toUpperCase();
      if (syncStatus.mode === 'supabase' && supabase) {
        const { data: fam, error } = await supabase
          .from('families')
          .select('*')
          .eq('invite_code', clean)
          .single();
        if (error || !fam) {
          showToast('Bu davet koduna ait aile bulunamadı.');
          return false;
        }
        const { data: createdMem } = await supabase
          .from('members')
          .insert({
            family_id: fam.id,
            name: memberName,
            role,
            color: '#468B6B',
            points: 0,
          })
          .select()
          .single();
        localStorage.setItem(ACTIVE_FAMILY_ID_KEY, fam.id);
        await fetchSupabaseFamily(fam.id);
        if (createdMem) setActiveMemberId(createdMem.id);
        showToast(`${fam.name} grubuna katıldınız!`);
        return true;
      }

      if (clean === snapshot.family.invite_code.toUpperCase()) {
        await addMember({ name: memberName, role, color: '#468B6B' });
        showToast(`${snapshot.family.name} grubuna katıldınız!`);
        return true;
      }
      showToast(`Yerel modda geçerli davet kodu: ${snapshot.family.invite_code}`);
      return false;
    },
    [syncStatus.mode, snapshot.family.invite_code, snapshot.family.name, fetchSupabaseFamily, setActiveMemberId, addMember, showToast]
  );

  const adjustMemberPoints = useCallback(
    async (memberId: string, delta: number) => {
      const target = snapshot.members.find((m) => m.id === memberId);
      if (!target) return;
      const nextPoints = Math.max(0, target.points + delta);
      if (syncStatus.mode === 'supabase' && supabase) {
        await supabase.from('members').update({ points: nextPoints }).eq('id', memberId);
        await fetchSupabaseFamily(snapshot.family.id);
        return;
      }
      updateSnapshot((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === memberId ? { ...m, points: nextPoints } : m
        ),
      }));
    },
    [snapshot.members, snapshot.family.id, syncStatus.mode, fetchSupabaseFamily, updateSnapshot]
  );

  const resetDemoData = useCallback(() => {
    const seed = createInitialSeed();
    setSnapshot(seed);
    persistLocal(seed);
    setActiveMemberId(seed.members[0].id);
    showToast('Örnek aile verisi sıfırlandı.');
  }, [persistLocal, setActiveMemberId, showToast]);

  return (
    <FamilyContext.Provider
      value={{
        family: snapshot.family,
        members: snapshot.members,
        events: snapshot.events,
        tasks: snapshot.tasks,
        shopping: snapshot.shopping,
        activeMember,
        syncStatus,
        toastMessage,
        setActiveMemberId,
        showToast,
        addEvent,
        deleteEvent,
        addTask,
        toggleTask,
        deleteTask,
        addShoppingItem,
        toggleShoppingItem,
        deleteShoppingItem,
        clearCheckedShopping,
        addMember,
        removeMember,
        updateFamilyName,
        createNewFamily,
        joinFamilyByCode,
        adjustMemberPoints,
        resetDemoData,
        retrySupabaseSync: connectSupabase,
      }}
    >
      {children}
    </FamilyContext.Provider>
  );
}

export function useFamily(): FamilyContextValue {
  const ctx = useContext(FamilyContext);
  if (!ctx) throw new Error('useFamily must be used inside FamilyProvider');
  return ctx;
}
