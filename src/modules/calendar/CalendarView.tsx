import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
} from 'lucide-react';
import { useFamily } from '../../core/data/FamilyContext';
import { EVENT_CATEGORY_LABELS, type EventCategory } from '../../core/types';
import { dateKey } from '../../core/data/seed';
import {
  findConflictingEventIds,
  formatDateTR,
  formatTimeTR,
  toLocalDateKey,
} from '../../core/utils/calendarUtils';

interface CalendarViewProps {
  onQuickAdd: () => void;
}

const WEEKDAYS_TR = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

const CATEGORY_DOT_COLOR: Record<EventCategory, string> = {
  school: '#3A73A8',
  health: '#D44438',
  family: '#C95D3A',
  work: '#6B7280',
};

export function CalendarView({ onQuickAdd }: CalendarViewProps) {
  const { events, members, activeMember, deleteEvent } = useFamily();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<EventCategory | 'all'>('all');
  const [memberFilter, setMemberFilter] = useState<string>('all');

  const todayKey = dateKey(0);

  const filteredEvents = useMemo(() => {
    return events.filter((evt) => {
      if (categoryFilter !== 'all' && evt.category !== categoryFilter) return false;
      if (memberFilter !== 'all' && !evt.member_ids.includes(memberFilter)) return false;
      return true;
    });
  }, [events, categoryFilter, memberFilter]);

  const conflicts = useMemo(
    () => findConflictingEventIds(filteredEvents),
    [filteredEvents]
  );

  const monthDays = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7; // Pazartesi = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{ key: string; dayNum: number; inMonth: boolean }> = [];
    for (let i = startOffset - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      cells.push({
        key: toLocalDateKey(d.toISOString()),
        dayNum: d.getDate(),
        inMonth: false,
      });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      cells.push({
        key: toLocalDateKey(d.toISOString()),
        dayNum: day,
        inMonth: true,
      });
    }
    while (cells.length % 7 !== 0) {
      const nextDay = cells.length - (startOffset + daysInMonth) + 1;
      const d = new Date(year, month + 1, nextDay);
      cells.push({
        key: toLocalDateKey(d.toISOString()),
        dayNum: d.getDate(),
        inMonth: false,
      });
    }
    return cells;
  }, [cursor]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, typeof filteredEvents>();
    for (const evt of filteredEvents) {
      const k = toLocalDateKey(evt.start_at);
      const arr = map.get(k) || [];
      arr.push(evt);
      map.set(k, arr);
    }
    return map;
  }, [filteredEvents]);

  const visibleAgenda = selectedDay
    ? eventsByDay.get(selectedDay) || []
    : filteredEvents;

  const monthLabel = cursor.toLocaleDateString('tr-TR', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Ortak Takvim</h1>
          <p className="page-subtitle">
            Okul, doktor randevuları ve aile planları tek ekranda.
          </p>
        </div>
        <button
          id="calendar-add-event"
          type="button"
          className="btn btn-primary"
          onClick={onQuickAdd}
        >
          <Plus size={17} />
          Etkinlik Ekle
        </button>
      </div>

      <div className="filter-bar">
        <button
          type="button"
          className={`pill-btn ${categoryFilter === 'all' ? 'active' : ''}`}
          onClick={() => setCategoryFilter('all')}
        >
          Tüm Kategoriler
        </button>
        {(Object.keys(EVENT_CATEGORY_LABELS) as EventCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            className={`pill-btn ${categoryFilter === cat ? 'active' : ''}`}
            onClick={() => setCategoryFilter(cat)}
          >
            {EVENT_CATEGORY_LABELS[cat]}
          </button>
        ))}
        <select
          className="select"
          style={{ width: 'auto', minWidth: 140, padding: '6px 12px', fontSize: '0.82rem' }}
          value={memberFilter}
          onChange={(e) => setMemberFilter(e.target.value)}
          aria-label="Kişiye göre filtrele"
        >
          <option value="all">Tüm Üyeler</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>

      <div className="two-col">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ textTransform: 'capitalize' }}>
              {monthLabel}
            </h2>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))
                }
                aria-label="Önceki ay"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  const now = new Date();
                  setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
                  setSelectedDay(null);
                }}
              >
                Bugün
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))
                }
                aria-label="Sonraki ay"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="calendar-grid-header">
            {WEEKDAYS_TR.map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="calendar-grid">
            {monthDays.map((cell) => {
              const dayEvents = eventsByDay.get(cell.key) || [];
              const isToday = cell.key === todayKey;
              const isSelected = cell.key === selectedDay;
              return (
                <button
                  key={cell.key}
                  type="button"
                  className={`cal-day ${!cell.inMonth ? 'muted' : ''} ${
                    isToday ? 'today' : ''
                  } ${isSelected ? 'selected' : ''}`}
                  onClick={() =>
                    setSelectedDay(selectedDay === cell.key ? null : cell.key)
                  }
                >
                  <span>{cell.dayNum}</span>
                  <div className="cal-dots">
                    {dayEvents.slice(0, 4).map((e) => (
                      <span
                        key={e.id}
                        className="cal-dot"
                        style={{ background: CATEGORY_DOT_COLOR[e.category] }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              {selectedDay ? formatDateTR(selectedDay) : 'Yaklaşan Etkinlikler'}
            </h2>
            {selectedDay && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setSelectedDay(null)}
              >
                Tümünü Göster
              </button>
            )}
          </div>

          {visibleAgenda.length === 0 ? (
            <div className="empty-state">Seçili aralıkta etkinlik bulunmuyor.</div>
          ) : (
            <div className="list-stack">
              {visibleAgenda.map((evt) => {
                const isConflict = conflicts.has(evt.id);
                return (
                  <div key={evt.id} className="row-item">
                    <div className="row-body">
                      <div className="row-title">
                        {evt.title}
                        <span className={`tag tag-${evt.category}`}>
                          {EVENT_CATEGORY_LABELS[evt.category]}
                        </span>
                        {isConflict && (
                          <span className="tag tag-conflict">
                            <AlertTriangle size={12} /> Çakışma
                          </span>
                        )}
                      </div>
                      <div className="row-meta">
                        <span>{formatDateTR(evt.start_at)}</span>
                        <span>
                          {formatTimeTR(evt.start_at)} – {formatTimeTR(evt.end_at)}
                        </span>
                        <span>
                          <Bell size={12} style={{ verticalAlign: -2, marginRight: 3 }} />
                          {evt.reminder_minutes >= 1440
                            ? '1 gün önce'
                            : `${evt.reminder_minutes} dk önce`}
                        </span>
                      </div>
                      {evt.note && (
                        <div className="row-meta" style={{ color: 'var(--ink-muted)' }}>
                          {evt.note}
                        </div>
                      )}
                    </div>
                    {activeMember.role !== 'child' && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => void deleteEvent(evt.id)}
                        aria-label="Etkinliği sil"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
