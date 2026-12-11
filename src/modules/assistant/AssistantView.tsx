import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckSquare,
  ChefHat,
  MailOpen,
  Mic,
  MicOff,
  Send,
  ShoppingCart,
  Sparkles,
  Sun,
  Volume2,
} from 'lucide-react';
import { useFamily } from '../../core/data/FamilyContext';
import { usePhase2 } from '../../core/data/Phase2Context';
import {
  extractFromSchoolMessage,
  parseNaturalLanguageCommand,
  suggestRecipesFromPantry,
  type ParsedAction,
} from '../../core/ai/naturalLanguageParser';
import { dateKey } from '../../core/data/seed';
import { findConflictingEventIds, isSameDay } from '../../core/utils/calendarUtils';
import {
  FINANCE_CATEGORY_LABELS,
  MONTHLY_BUDGET_LIMITS,
  type FinanceCategory,
} from '../../core/phase2Types';

const SAMPLE_COMMAND =
  "Yarın saat 15:00'te dişçi randevusu ekle ve 2 litre süt almayı listeye yaz";

const SAMPLE_SCHOOL_MESSAGE =
  "Sayın veliler, yarın saat 10:30'da 3-B sınıfı Bilim Şenliği yapılacaktır. Öğrencilerin beyaz tişört ve makas getirmesi gerekmektedir.";

export function AssistantView() {
  const {
    family,
    members,
    events,
    tasks,
    shopping,
    addEvent,
    addTask,
    addShoppingItem,
    showToast,
  } = useFamily();
  const { transactions, bills, pantry, medications, upsertMeal } = usePhase2();

  const [commandInput, setCommandInput] = useState('');
  const [schoolInput, setSchoolInput] = useState('');
  const [pendingActions, setPendingActions] = useState<ParsedAction[]>([]);
  const [isListening, setIsListening] = useState(false);

  // Morning briefing stats
  const today = dateKey(0);
  const todayEvents = events.filter((e) => isSameDay(e.start_at, today));
  const conflicts = findConflictingEventIds(todayEvents);
  const pendingTasks = tasks.filter((t) => !t.completed);
  const openShopping = shopping.filter((s) => !s.checked);
  const unpaidBills = bills.filter((b) => !b.paid);
  const pendingMeds = medications.filter((m) => !m.taken_today);

  const overBudgetCats = useMemo(() => {
    const spentMap: Partial<Record<FinanceCategory, number>> = {};
    for (const tx of transactions) {
      if (tx.type === 'expense') {
        spentMap[tx.category] = (spentMap[tx.category] || 0) + tx.amount;
      }
    }
    return (Object.keys(MONTHLY_BUDGET_LIMITS) as FinanceCategory[]).filter((cat) => {
      const limit = MONTHLY_BUDGET_LIMITS[cat] || 0;
      return limit > 0 && (spentMap[cat] || 0) / limit >= 0.8;
    });
  }, [transactions]);

  const recipes = useMemo(() => suggestRecipesFromPantry(pantry), [pantry]);

  const briefingText = useMemo(() => {
    const parts = [
      `Günaydın ${family.name}.`,
      `Bugün ${todayEvents.length} takvim etkinliğiniz var${
        conflicts.size > 0 ? `, bunlardan ${conflicts.size} tanesi çakışıyor` : ''
      }.`,
      `${pendingTasks.length} bekleyen görev ve alışveriş listesinde ${openShopping.length} ürün bulunuyor.`,
    ];
    if (pendingMeds.length > 0) {
      parts.push(`Bugün alınması gereken ${pendingMeds.length} ilaç veya takviye var.`);
    }
    if (unpaidBills.length > 0) {
      parts.push(`Ödenmemiş ${unpaidBills.length} fatura bulunuyor.`);
    }
    if (overBudgetCats.length > 0) {
      parts.push(
        `Bütçe uyarısı: ${overBudgetCats
          .map((c) => FINANCE_CATEGORY_LABELS[c])
          .join(', ')} kategorisi yüzde 80 limitini aştı.`
      );
    }
    return parts.join(' ');
  }, [
    family.name,
    todayEvents.length,
    conflicts.size,
    pendingTasks.length,
    openShopping.length,
    pendingMeds.length,
    unpaidBills.length,
    overBudgetCats,
  ]);

  const handleReadBriefing = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showToast('Bu tarayıcı sesli okumayı desteklemiyor.');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(briefingText);
    utter.lang = 'tr-TR';
    window.speechSynthesis.speak(utter);
    showToast('Sabah brifingi sesli okunuyor...');
  };

  const handleVoiceInput = () => {
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (!SpeechRec) {
      showToast('Sesli dikte bu tarayıcıda desteklenmiyor; yazılı komut girebilirsiniz.');
      return;
    }

    const recognition = new (SpeechRec as new () => {
      lang: string;
      interimResults: boolean;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    })();
    recognition.lang = 'tr-TR';
    recognition.interimResults = false;
    setIsListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || '';
      if (transcript) {
        setCommandInput(transcript);
        const parsed = parseNaturalLanguageCommand(transcript, members);
        setPendingActions(parsed);
      }
    };
    recognition.onerror = () => {
      setIsListening(false);
      showToast('Mikrofon dinleme başlatılamadı.');
    };
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const handleParseCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseNaturalLanguageCommand(commandInput, members);
    if (parsed.length === 0) {
      showToast('Komuttan bir aksiyon çıkarılamadı.');
      return;
    }
    setPendingActions(parsed);
  };

  const handleExtractSchool = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = extractFromSchoolMessage(schoolInput, members);
    if (parsed.length === 0) {
      showToast('Mesajdan tarih veya etkinlik bulunamadı.');
      return;
    }
    setPendingActions(parsed);
  };

  const applyAction = async (action: ParsedAction) => {
    if (action.kind === 'event') {
      await addEvent({
        title: action.title,
        start_at: new Date(`${action.date}T${action.startTime}:00`).toISOString(),
        end_at: new Date(`${action.date}T${action.endTime}:00`).toISOString(),
        category: action.category,
        member_ids: members.map((m) => m.id),
        reminder_minutes: 30,
        note: action.note || 'AI Asistan ile eklendi',
      });
    } else if (action.kind === 'shopping') {
      await addShoppingItem({
        name: action.name,
        quantity: action.quantity,
        category: action.category,
      });
    } else {
      await addTask({
        title: action.title,
        assignee_id: action.assigneeId,
        due_date: action.dueDate,
        recurrence: 'once',
        points: action.points,
      });
    }
  };

  const handleApproveAll = async () => {
    for (const act of pendingActions) {
      await applyAction(act);
    }
    setPendingActions([]);
    setCommandInput('');
    setSchoolInput('');
    showToast('Tüm AI önerileri MadenciHome kayıtlarına işlendi.');
  };

  const handleApproveSingle = async (idx: number) => {
    const act = pendingActions[idx];
    if (!act) return;
    await applyAction(act);
    setPendingActions((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>AI Asistan ve Otomasyon</h1>
          <p className="page-subtitle">
            Doğal dille kayıt oluşturun, okul mesajlarını takvime dönüştürün ve günlük brifingi alın.
          </p>
        </div>
      </div>

      {/* Sabah Günlük Brifingi */}
      <section className="card" style={{ background: 'var(--bg-surface)' }}>
        <div className="card-header">
          <h2 className="card-title">
            <Sun size={19} color="var(--ochre)" />
            Sabah Günlük Brifingi
          </h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleReadBriefing}
          >
            <Volume2 size={15} />
            Sesli Oku
          </button>
        </div>
        <p style={{ margin: '0 0 12px', fontSize: '0.96rem', lineHeight: 1.6 }}>
          {briefingText}
        </p>
        {overBudgetCats.length > 0 && (
          <div className="alert-banner">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={16} />
              <span>
                <strong>Proaktif Bütçe Uyarısı:</strong>{' '}
                {overBudgetCats.map((c) => FINANCE_CATEGORY_LABELS[c]).join(', ')} limiti %80'in üzerinde.
              </span>
            </div>
          </div>
        )}
      </section>

      <div className="two-col">
        <div className="list-stack" style={{ gap: 20 }}>
          {/* Doğal Dil Girişi */}
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Sparkles size={18} color="var(--accent-primary)" />
                Doğal Dil Komutu (Sesli & Yazılı)
              </h2>
            </div>
            <form className="form-grid" onSubmit={handleParseCommand}>
              <textarea
                id="ai-command-input"
                className="textarea"
                rows={2}
                placeholder='Örn: "Yarın saat 15:00&#39;te dişçi randevusu ekle ve süt almayı listeye yaz"'
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
              />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="submit" className="btn btn-primary">
                  <Send size={15} />
                  Komutu Çözümle
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleVoiceInput}
                >
                  {isListening ? <MicOff size={15} /> : <Mic size={15} />}
                  {isListening ? 'Dinleniyor...' : 'Sesle Söyle'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setCommandInput(SAMPLE_COMMAND);
                    setPendingActions(parseNaturalLanguageCommand(SAMPLE_COMMAND, members));
                  }}
                >
                  Örnek Dene
                </button>
              </div>
            </form>
          </section>

          {/* Okul Mesajı / E-posta Ayıklayıcı */}
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <MailOpen size={18} color="var(--sky)" />
                Okul Mesajından Otomatik Veri Çıkarma
              </h2>
            </div>
            <form className="form-grid" onSubmit={handleExtractSchool}>
              <textarea
                id="ai-school-input"
                className="textarea"
                rows={3}
                placeholder="Okuldan gelen WhatsApp veya e-posta duyurusunu buraya yapıştırın..."
                value={schoolInput}
                onChange={(e) => setSchoolInput(e.target.value)}
              />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="submit" className="btn btn-primary">
                  Etkinlik & Görev Çıkar
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setSchoolInput(SAMPLE_SCHOOL_MESSAGE);
                    setPendingActions(extractFromSchoolMessage(SAMPLE_SCHOOL_MESSAGE, members));
                  }}
                >
                  Örnek Okul Duyurusu
                </button>
              </div>
            </form>
          </section>
        </div>

        <div className="list-stack" style={{ gap: 20 }}>
          {/* Onay Bekleyen AI Aksiyonları */}
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">AI Öneri & Onay Kartları</h2>
              {pendingActions.length > 0 && (
                <button
                  id="ai-approve-all"
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => void handleApproveAll()}
                >
                  <Check size={14} />
                  Tümünü Kaydet ({pendingActions.length})
                </button>
              )}
            </div>

            {pendingActions.length === 0 ? (
              <div className="empty-state">
                Soldan bir komut yazın veya okul mesajı yapıştırın; sistem aksiyonları onayınıza sunacaktır.
              </div>
            ) : (
              <div className="list-stack">
                {pendingActions.map((act, i) => (
                  <div key={i} className="row-item">
                    {act.kind === 'event' ? (
                      <Calendar size={18} color="var(--sky)" />
                    ) : act.kind === 'shopping' ? (
                      <ShoppingCart size={18} color="var(--accent-primary)" />
                    ) : (
                      <CheckSquare size={18} color="var(--sage)" />
                    )}
                    <div className="row-body">
                      <div className="row-title">
                        {act.kind === 'shopping' ? act.name : act.title}
                        <span className="tag tag-work">
                          {act.kind === 'event'
                            ? 'Takvim'
                            : act.kind === 'shopping'
                            ? 'Alışveriş'
                            : 'Görev'}
                        </span>
                      </div>
                      <div className="row-meta">
                        {act.kind === 'event' && (
                          <span>
                            {act.date} · {act.startTime}–{act.endTime}
                          </span>
                        )}
                        {act.kind === 'shopping' && <span>Miktar: {act.quantity}</span>}
                        {act.kind === 'task' && (
                          <span>
                            Son tarih: {act.dueDate}
                            {act.points > 0 ? ` · +${act.points} puan` : ''}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => void handleApproveSingle(i)}
                    >
                      Onayla
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Kilerden Akıllı Yemek Önerisi */}
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <ChefHat size={18} color="var(--sage)" />
                Kilerdeki Malzemelere Göre Yemek Önerileri
              </h2>
            </div>
            <div className="list-stack">
              {recipes.slice(0, 3).map((rec) => (
                <div key={rec.title} className="row-item" style={{ alignItems: 'flex-start' }}>
                  <div className="row-body">
                    <div className="row-title">
                      {rec.title}
                      <span className="tag tag-role">{rec.prepMinutes} dk</span>
                    </div>
                    <div className="row-meta">
                      <span>Evde var: {rec.matchedIngredients.join(', ') || 'Yok'}</span>
                    </div>
                    {rec.missingIngredients.length > 0 && (
                      <div className="row-meta" style={{ color: 'var(--ochre)' }}>
                        Eksik: {rec.missingIngredients.join(', ')}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      upsertMeal({
                        day_index: 5,
                        meal_type: 'dinner',
                        title: rec.title,
                        ingredients: [...rec.matchedIngredients, ...rec.missingIngredients],
                      })
                    }
                  >
                    Menüye Ekle
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
