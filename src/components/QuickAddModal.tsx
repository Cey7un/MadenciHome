import React, { useState } from 'react';
import { Calendar, CheckSquare, ShoppingCart, X } from 'lucide-react';
import { useFamily } from '../core/data/FamilyContext';
import {
  EVENT_CATEGORY_LABELS,
  RECURRENCE_LABELS,
  SHOPPING_CATEGORY_LABELS,
  type EventCategory,
  type ShoppingCategory,
  type TaskRecurrence,
} from '../core/types';
import { dateKey } from '../core/data/seed';

export type QuickAddTab = 'event' | 'task' | 'shopping';

interface QuickAddModalProps {
  initialTab?: QuickAddTab;
  onClose: () => void;
}

export function QuickAddModal({ initialTab = 'event', onClose }: QuickAddModalProps) {
  const { members, activeMember, addEvent, addTask, addShoppingItem } = useFamily();
  const [tab, setTab] = useState<QuickAddTab>(initialTab);

  // Event state
  const [evtTitle, setEvtTitle] = useState('');
  const [evtDate, setEvtDate] = useState(dateKey(0));
  const [evtStart, setEvtStart] = useState('15:00');
  const [evtEnd, setEvtEnd] = useState('16:00');
  const [evtCategory, setEvtCategory] = useState<EventCategory>('family');
  const [evtReminder, setEvtReminder] = useState(30);
  const [evtMembers, setEvtMembers] = useState<string[]>([activeMember.id]);
  const [evtNote, setEvtNote] = useState('');

  // Task state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskAssignee, setTaskAssignee] = useState(activeMember.id);
  const [taskDue, setTaskDue] = useState(dateKey(0));
  const [taskRecurrence, setTaskRecurrence] = useState<TaskRecurrence>('once');
  const [taskPoints, setTaskPoints] = useState(10);

  // Shopping state
  const [shopName, setShopName] = useState('');
  const [shopQty, setShopQty] = useState('1 adet');
  const [shopCat, setShopCat] = useState<ShoppingCategory>('produce');

  const toggleMember = (id: string) => {
    setEvtMembers((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === 'event') {
      if (!evtTitle.trim()) return;
      const startIso = new Date(`${evtDate}T${evtStart}:00`).toISOString();
      const endIso = new Date(`${evtDate}T${evtEnd}:00`).toISOString();
      await addEvent({
        title: evtTitle.trim(),
        start_at: startIso,
        end_at: endIso > startIso ? endIso : startIso,
        category: evtCategory,
        member_ids: evtMembers,
        reminder_minutes: evtReminder,
        note: evtNote.trim(),
      });
      onClose();
    } else if (tab === 'task') {
      if (!taskTitle.trim()) return;
      await addTask({
        title: taskTitle.trim(),
        assignee_id: taskAssignee || null,
        due_date: taskDue,
        recurrence: taskRecurrence,
        points: Number(taskPoints) || 0,
      });
      onClose();
    } else {
      if (!shopName.trim()) return;
      await addShoppingItem({
        name: shopName.trim(),
        quantity: shopQty.trim() || '1 adet',
        category: shopCat,
      });
      onClose();
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <h2 className="card-title">Hızlı Ekle</h2>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            aria-label="Kapat"
          >
            <X size={18} />
          </button>
        </div>

        <div className="filter-bar">
          <button
            type="button"
            className={`pill-btn ${tab === 'event' ? 'active' : ''}`}
            onClick={() => setTab('event')}
          >
            <Calendar size={14} style={{ marginRight: 5, verticalAlign: -2 }} />
            Takvim
          </button>
          <button
            type="button"
            className={`pill-btn ${tab === 'task' ? 'active' : ''}`}
            onClick={() => setTab('task')}
          >
            <CheckSquare size={14} style={{ marginRight: 5, verticalAlign: -2 }} />
            Görev
          </button>
          <button
            type="button"
            className={`pill-btn ${tab === 'shopping' ? 'active' : ''}`}
            onClick={() => setTab('shopping')}
          >
            <ShoppingCart size={14} style={{ marginRight: 5, verticalAlign: -2 }} />
            Alışveriş
          </button>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          {tab === 'event' && (
            <>
              <div className="field">
                <label htmlFor="evt-title">Etkinlik Başlığı</label>
                <input
                  id="evt-title"
                  className="input"
                  placeholder="Örn: Dişçi randevusu, Okul gösterisi"
                  value={evtTitle}
                  onChange={(e) => setEvtTitle(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="evt-date">Tarih</label>
                  <input
                    id="evt-date"
                    type="date"
                    className="input"
                    value={evtDate}
                    onChange={(e) => setEvtDate(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="evt-cat">Kategori</label>
                  <select
                    id="evt-cat"
                    className="select"
                    value={evtCategory}
                    onChange={(e) => setEvtCategory(e.target.value as EventCategory)}
                  >
                    {(Object.keys(EVENT_CATEGORY_LABELS) as EventCategory[]).map((k) => (
                      <option key={k} value={k}>
                        {EVENT_CATEGORY_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="evt-start">Başlangıç</label>
                  <input
                    id="evt-start"
                    type="time"
                    className="input"
                    value={evtStart}
                    onChange={(e) => setEvtStart(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="evt-end">Bitiş</label>
                  <input
                    id="evt-end"
                    type="time"
                    className="input"
                    value={evtEnd}
                    onChange={(e) => setEvtEnd(e.target.value)}
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="evt-reminder">Hatırlatıcı</label>
                <select
                  id="evt-reminder"
                  className="select"
                  value={evtReminder}
                  onChange={(e) => setEvtReminder(Number(e.target.value))}
                >
                  <option value={15}>15 dakika önce</option>
                  <option value={30}>30 dakika önce</option>
                  <option value={60}>1 saat önce</option>
                  <option value={1440}>1 gün önce</option>
                </select>
              </div>
              <div className="field">
                <label>Katılımcılar</label>
                <div className="filter-bar">
                  {members.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`pill-btn ${evtMembers.includes(m.id) ? 'active' : ''}`}
                      onClick={() => toggleMember(m.id)}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <label htmlFor="evt-note">Not (İsteğe bağlı)</label>
                <input
                  id="evt-note"
                  className="input"
                  placeholder="Adres, doktor adı veya hatırlatma notu"
                  value={evtNote}
                  onChange={(e) => setEvtNote(e.target.value)}
                />
              </div>
            </>
          )}

          {tab === 'task' && (
            <>
              <div className="field">
                <label htmlFor="task-title">Görev</label>
                <input
                  id="task-title"
                  className="input"
                  placeholder="Örn: Çöpleri çıkar, İngilizce ödevini tamamla"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="task-assignee">Sorumlu Kişi</label>
                  <select
                    id="task-assignee"
                    className="select"
                    value={taskAssignee}
                    onChange={(e) => setTaskAssignee(e.target.value)}
                  >
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="task-due">Son Tarih</label>
                  <input
                    id="task-due"
                    type="date"
                    className="input"
                    value={taskDue}
                    onChange={(e) => setTaskDue(e.target.value)}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="task-rec">Tekrar</label>
                  <select
                    id="task-rec"
                    className="select"
                    value={taskRecurrence}
                    onChange={(e) => setTaskRecurrence(e.target.value as TaskRecurrence)}
                  >
                    {(Object.keys(RECURRENCE_LABELS) as TaskRecurrence[]).map((k) => (
                      <option key={k} value={k}>
                        {RECURRENCE_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="task-pts">Çocuk Ödül Puanı</label>
                  <input
                    id="task-pts"
                    type="number"
                    min={0}
                    max={100}
                    step={5}
                    className="input"
                    value={taskPoints}
                    onChange={(e) => setTaskPoints(Number(e.target.value))}
                  />
                </div>
              </div>
            </>
          )}

          {tab === 'shopping' && (
            <>
              <div className="field">
                <label htmlFor="shop-name">Ürün Adı</label>
                <input
                  id="shop-name"
                  className="input"
                  placeholder="Örn: Süt, Yumurta, Zeytinyağı"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="shop-qty">Miktar</label>
                  <input
                    id="shop-qty"
                    className="input"
                    placeholder="Örn: 2 litre, 1 kg"
                    value={shopQty}
                    onChange={(e) => setShopQty(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="shop-cat">Kategori</label>
                  <select
                    id="shop-cat"
                    className="select"
                    value={shopCat}
                    onChange={(e) => setShopCat(e.target.value as ShoppingCategory)}
                  >
                    {(Object.keys(SHOPPING_CATEGORY_LABELS) as ShoppingCategory[]).map((k) => (
                      <option key={k} value={k}>
                        {SHOPPING_CATEGORY_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Vazgeç
            </button>
            <button type="submit" className="btn btn-primary">
              Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
