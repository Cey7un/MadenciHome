import type { EventCategory, Member, ShoppingCategory } from '../types';
import type { PantryItem } from '../phase2Types';
import { dateKey } from '../data/seed';

export type ParsedAction =
  | {
      kind: 'event';
      title: string;
      date: string; // YYYY-MM-DD
      startTime: string; // HH:mm
      endTime: string; // HH:mm
      category: EventCategory;
      note?: string;
    }
  | {
      kind: 'shopping';
      name: string;
      quantity: string;
      category: ShoppingCategory;
    }
  | {
      kind: 'task';
      title: string;
      assigneeId: string | null;
      dueDate: string;
      points: number;
    };

function detectDateOffset(text: string): number {
  const low = text.toLocaleLowerCase('tr-TR');
  if (low.includes('yarın')) return 1;
  if (low.includes('öbür gün')) return 2;
  if (low.includes('haftaya')) return 7;
  return 0;
}

function detectTime(text: string): { start: string; end: string } {
  const m = text.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/);
  if (m) {
    const h = Number(m[1]);
    const min = m[2];
    const endH = (h + 1) % 24;
    return {
      start: `${String(h).padStart(2, '0')}:${min}`,
      end: `${String(endH).padStart(2, '0')}:${min}`,
    };
  }
  const hourOnly = text.match(/saat\s+([01]?\d|2[0-3])\b/i);
  if (hourOnly) {
    const h = Number(hourOnly[1]);
    const endH = (h + 1) % 24;
    return {
      start: `${String(h).padStart(2, '0')}:00`,
      end: `${String(endH).padStart(2, '0')}:00`,
    };
  }
  return { start: '15:00', end: '16:00' };
}

function detectEventCategory(text: string): EventCategory {
  const low = text.toLocaleLowerCase('tr-TR');
  if (/dişçi|doktor|hastane|kontrol|aşı|muayene|sağlık/.test(low)) return 'health';
  if (/okul|veli|sınav|ödev|şenlik|antrenman|kurs|öğretmen/.test(low)) return 'school';
  if (/toplantı|iş|sunum|ofis|seyahat/.test(low)) return 'work';
  return 'family';
}

function detectShoppingCategory(name: string): ShoppingCategory {
  const low = name.toLocaleLowerCase('tr-TR');
  if (/süt|yoğurt|peynir|yumurta|tereyağ|ayran/.test(low)) return 'dairy';
  if (/domates|salatalık|elma|muz|patates|soğan|biber|marul|limon|meyve|sebze/.test(low)) return 'produce';
  if (/deterjan|sabun|şampuan|peçete|tablet|temizlik|çamaşır/.test(low)) return 'cleaning';
  if (/ekmek|makarna|pirinç|mercimek|yağ|un|şeker|çay|kahve/.test(low)) return 'pantry';
  return 'other';
}

function cleanPhrase(str: string): string {
  return str
    .replace(/\b(bugün|yarın|öbür gün|haftaya)\b/gi, '')
    .replace(/saat\s+([01]?\d|2[0-3])([:.][0-5]\d)?('?(te|ta|de|da))?/gi, '')
    .replace(/\b([01]?\d|2[0-3])[:.]([0-5]\d)('?(te|ta|de|da))?\b/gi, '')
    .replace(/\b(ekle|yaz|kaydet|oluştur|hatırlat|takvime|listeye|alışverişe|alışveriş listesine|görevlere|görev olarak)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function capitalizeTR(s: string): string {
  if (!s) return s;
  return s[0].toLocaleUpperCase('tr-TR') + s.slice(1);
}

/**
 * Türkçe doğal dil komutlarını (ör. "Yarın saat 15:00'te dişçi randevusu ekle ve süt almayı listeye yaz")
 * yapılandırılmış MadenciHome aksiyonlarına dönüştürür.
 */
export function parseNaturalLanguageCommand(
  input: string,
  members: Member[]
): ParsedAction[] {
  const raw = input.trim();
  if (!raw) return [];

  const clauses = raw
    .split(/\s+(?:ve|ayrıca|bir de)\s+|[,;]+/i)
    .map((c) => c.trim())
    .filter(Boolean);

  const actions: ParsedAction[] = [];

  for (const clause of clauses) {
    const low = clause.toLocaleLowerCase('tr-TR');

    // 1. Alışveriş niyeti
    if (/(listeye|alışveriş|market|almayı|alınacak|bitti|\bal\b)/.test(low)) {
      const qtyMatch = clause.match(/(\d+\s*(?:litre|lt|kg|kilo|adet|paket|tane|gr))/i);
      const quantity = qtyMatch ? qtyMatch[1] : '1 adet';
      let itemText = clause
        .replace(/(\d+\s*(?:litre|lt|kg|kilo|adet|paket|tane|gr))/i, '')
        .replace(/\b(almayı|alınacak|marketten|markete|al)\b/gi, '');
      itemText = cleanPhrase(itemText);
      if (itemText) {
        actions.push({
          kind: 'shopping',
          name: capitalizeTR(itemText),
          quantity,
          category: detectShoppingCategory(itemText),
        });
        continue;
      }
    }

    // 2. Takvim etkinliği niyeti
    if (/(randevu|toplantı|saat|\d{1,2}[:.]\d{2}|yarın|şenlik|antrenman|doğum günü|takvim|kontrol)/.test(low)) {
      const offset = detectDateOffset(clause);
      const { start, end } = detectTime(clause);
      const category = detectEventCategory(clause);
      const title = cleanPhrase(clause) || 'Yeni Aile Etkinliği';
      actions.push({
        kind: 'event',
        title: capitalizeTR(title),
        date: dateKey(offset),
        startTime: start,
        endTime: end,
        category,
      });
      continue;
    }

    // 3. Görev niyeti (varsayılan)
    const matchedMember = members.find((m) =>
      low.includes(m.name.toLocaleLowerCase('tr-TR'))
    );
    const offset = detectDateOffset(clause);
    const title = cleanPhrase(clause) || clause;
    actions.push({
      kind: 'task',
      title: capitalizeTR(title),
      assigneeId: matchedMember ? matchedMember.id : members[0]?.id || null,
      dueDate: dateKey(offset),
      points: matchedMember?.role === 'child' ? 15 : 0,
    });
  }

  return actions;
}

/**
 * Okuldan gelen WhatsApp veya e-posta metnini tarayarak takvim etkinliği ve
 * gerekiyorsa hazırlık görevi / malzeme listesi çıkarır.
 */
export function extractFromSchoolMessage(message: string, members: Member[]): ParsedAction[] {
  const clean = message.trim();
  if (!clean) return [];

  const actions: ParsedAction[] = [];
  const { start, end } = detectTime(clean);
  const offset = detectDateOffset(clean) || 2;

  // Başlık tahmini: ilk cümleden anlamlı bölüm
  const firstSentence = clean.split(/[.!?\n]/)[0] || clean;
  const titleMatch = firstSentence.match(/(?:sınıfı|okul|veliler,?)?\s*([^,]{6,70})/i);
  const rawTitle = (titleMatch ? titleMatch[1] : firstSentence)
    .replace(/sayın veliler,?/i, '')
    .replace(/yapılacaktır|gerçekleştirilecektir/gi, '')
    .trim();

  actions.push({
    kind: 'event',
    title: capitalizeTR(rawTitle.slice(0, 65) || 'Okul Etkinliği'),
    date: dateKey(offset),
    startTime: start,
    endTime: end,
    category: 'school',
    note: clean.slice(0, 140),
  });

  // "getirmesi gerekmektedir / getirin / unutmayın" malzemelerini ayıkla
  const bringMatch = clean.match(
    /(?:öğrencilerin|çocukların)?\s*([^.!?\n]+?)\s*(?:getirmesi|getirmeleri|getirin|hazırlaması)/i
  );
  if (bringMatch && bringMatch[1]) {
    const child = members.find((m) => m.role === 'child');
    const items = bringMatch[1]
      .split(/\s+ve\s+|,/i)
      .map((s) => s.trim())
      .filter((s) => s.length > 2);

    if (items.length > 0) {
      actions.push({
        kind: 'task',
        title: `Okul çantasına hazırla: ${items.join(', ')}`,
        assigneeId: child ? child.id : members[0]?.id || null,
        dueDate: dateKey(Math.max(0, offset - 1)),
        points: child ? 10 : 0,
      });
    }
  }

  return actions;
}

export interface RecipeSuggestion {
  title: string;
  matchedIngredients: string[];
  missingIngredients: string[];
  prepMinutes: number;
}

const RECIPE_BANK: Array<{ title: string; ingredients: string[]; prepMinutes: number }> = [
  {
    title: 'Kırmızı Mercimek Çorbası & Pilav',
    ingredients: ['Kırmızı Mercimek', 'Pirinç', 'Zeytinyağı'],
    prepMinutes: 30,
  },
  {
    title: 'Fırında Domates Soslu Makarna',
    ingredients: ['Makarna', 'Domates', 'Zeytinyağı', 'Yoğurt'],
    prepMinutes: 25,
  },
  {
    title: 'Tavuklu Sebzeli Sote & Pirinç Pilavı',
    ingredients: ['Tavuk But', 'Pirinç', 'Domates', 'Zeytinyağı'],
    prepMinutes: 40,
  },
  {
    title: 'Sarımsaklı Yoğurtlu Makarna',
    ingredients: ['Makarna', 'Yoğurt', 'Zeytinyağı'],
    prepMinutes: 15,
  },
];

export function suggestRecipesFromPantry(pantry: PantryItem[]): RecipeSuggestion[] {
  const available = new Set(
    pantry
      .filter((p) => p.status !== 'out')
      .map((p) => p.name.trim().toLocaleLowerCase('tr-TR'))
  );

  return RECIPE_BANK.map((rec) => {
    const matched = rec.ingredients.filter((i) =>
      available.has(i.toLocaleLowerCase('tr-TR'))
    );
    const missing = rec.ingredients.filter(
      (i) => !available.has(i.toLocaleLowerCase('tr-TR'))
    );
    return {
      title: rec.title,
      matchedIngredients: matched,
      missingIngredients: missing,
      prepMinutes: rec.prepMinutes,
    };
  }).sort((a, b) => b.matchedIngredients.length - a.matchedIngredients.length);
}
