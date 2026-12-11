import {
  AlertTriangle,
  Calendar,
  Check,
  CheckSquare,
  Plus,
  ShoppingCart,
  Star,
  Users,
} from 'lucide-react';
import { useFamily } from '../../core/data/FamilyContext';
import { dateKey } from '../../core/data/seed';
import { EVENT_CATEGORY_LABELS, type NavTab } from '../../core/types';
import {
  findConflictingEventIds,
  formatTimeTR,
  isSameDay,
} from '../../core/utils/calendarUtils';
import type { QuickAddTab } from '../../components/QuickAddModal';

interface DashboardViewProps {
  onNavigate: (tab: NavTab) => void;
  onQuickAdd: (tab: QuickAddTab) => void;
}

export function DashboardView({ onNavigate, onQuickAdd }: DashboardViewProps) {
  const {
    family,
    members,
    events,
    tasks,
    shopping,
    activeMember,
    toggleTask,
    toggleShoppingItem,
  } = useFamily();

  const today = dateKey(0);
  const todayEvents = events.filter((e) => isSameDay(e.start_at, today));
  const conflicts = findConflictingEventIds(todayEvents);
  const pendingTasks = tasks.filter((t) => !t.completed);
  const myPendingTasks =
    activeMember.role === 'child'
      ? pendingTasks.filter((t) => t.assignee_id === activeMember.id)
      : pendingTasks;
  const openShopping = shopping.filter((s) => !s.checked);

  const todayFormatted = new Date().toLocaleDateString('tr-TR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const getMember = (id: string | null) => members.find((m) => m.id === id);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Merhaba, {activeMember.name}</h1>
          <p className="page-subtitle">
            {family.name} · {todayFormatted}
          </p>
        </div>
        <button
          id="dashboard-quick-add"
          type="button"
          className="btn btn-primary"
          onClick={() => onQuickAdd('event')}
        >
          <Plus size={17} />
          Hızlı Ekle
        </button>
      </div>

      {conflicts.size > 0 && (
        <div className="alert-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={18} />
            <span>
              <strong>Takvim çakışması tespit edildi:</strong> Bugün aynı saate denk gelen{' '}
              {conflicts.size} etkinlik var.
            </span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate('calendar')}
          >
            Takvime Bak
          </button>
        </div>
      )}

      <div className="stats-grid">
        <button type="button" className="stat-card" onClick={() => onNavigate('calendar')}>
          <span className="stat-label">
            Bugünkü Plan <Calendar size={16} />
          </span>
          <span className="stat-value">{todayEvents.length}</span>
          <span className="stat-hint">
            {conflicts.size > 0 ? `${conflicts.size} çakışan etkinlik` : 'Çakışma yok'}
          </span>
        </button>

        <button type="button" className="stat-card" onClick={() => onNavigate('tasks')}>
          <span className="stat-label">
            Bekleyen Görev <CheckSquare size={16} />
          </span>
          <span className="stat-value">{myPendingTasks.length}</span>
          <span className="stat-hint">
            {tasks.filter((t) => t.completed).length} tamamlandı
          </span>
        </button>

        <button type="button" className="stat-card" onClick={() => onNavigate('shopping')}>
          <span className="stat-label">
            Alışveriş Listesi <ShoppingCart size={16} />
          </span>
          <span className="stat-value">{openShopping.length}</span>
          <span className="stat-hint">Alınacak ürün</span>
        </button>

        <button type="button" className="stat-card" onClick={() => onNavigate('family')}>
          <span className="stat-label">
            {activeMember.role === 'child' ? 'Yıldız Puanım' : 'Aile Üyeleri'}{' '}
            {activeMember.role === 'child' ? <Star size={16} /> : <Users size={16} />}
          </span>
          <span className="stat-value">
            {activeMember.role === 'child' ? activeMember.points : members.length}
          </span>
          <span className="stat-hint">
            {activeMember.role === 'child'
              ? 'Görev tamamla, puan kazan'
              : `Davet kodu: ${family.invite_code}`}
          </span>
        </button>
      </div>

      <div className="two-col">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Calendar size={18} />
              Bugünün Akışı
            </h2>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('calendar')}
            >
              Tümünü Gör
            </button>
          </div>
          {todayEvents.length === 0 ? (
            <div className="empty-state">Bugün için planlanmış etkinlik yok.</div>
          ) : (
            <div className="list-stack">
              {todayEvents.map((evt) => {
                const isConflict = conflicts.has(evt.id);
                return (
                  <div key={evt.id} className="row-item">
                    <div
                      style={{
                        minWidth: 56,
                        textAlign: 'center',
                        fontWeight: 700,
                        fontSize: '0.86rem',
                        color: 'var(--accent-primary)',
                      }}
                    >
                      {formatTimeTR(evt.start_at)}
                    </div>
                    <div className="row-body">
                      <div className="row-title">
                        {evt.title}
                        <span className={`tag tag-${evt.category}`}>
                          {EVENT_CATEGORY_LABELS[evt.category]}
                        </span>
                        {isConflict && (
                          <span className="tag tag-conflict">Çakışma</span>
                        )}
                      </div>
                      <div className="row-meta">
                        <span>
                          {formatTimeTR(evt.start_at)} – {formatTimeTR(evt.end_at)}
                        </span>
                        {evt.member_ids.length > 0 && (
                          <span>
                            {evt.member_ids
                              .map((id) => getMember(id)?.name)
                              .filter(Boolean)
                              .join(', ')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <div className="list-stack" style={{ gap: 20 }}>
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <CheckSquare size={18} />
                Öncelikli Görevler
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onQuickAdd('task')}
              >
                + Ekle
              </button>
            </div>
            {myPendingTasks.length === 0 ? (
              <div className="empty-state">Tüm görevler tamamlandı!</div>
            ) : (
              <div className="list-stack">
                {myPendingTasks.slice(0, 4).map((task) => {
                  const assignee = getMember(task.assignee_id);
                  return (
                    <div key={task.id} className="row-item">
                      <button
                        type="button"
                        className={`check-btn ${task.completed ? 'done' : ''}`}
                        onClick={() => void toggleTask(task.id)}
                        aria-label="Görevi tamamla"
                      >
                        {task.completed && <Check size={14} />}
                      </button>
                      <div className="row-body">
                        <div className="row-title">
                          {task.title}
                          {task.points > 0 && (
                            <span className="tag tag-points">+{task.points} puan</span>
                          )}
                        </div>
                        <div className="row-meta">
                          {assignee && <span>{assignee.name}</span>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <ShoppingCart size={18} />
                Marketten Alınacaklar
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onQuickAdd('shopping')}
              >
                + Ekle
              </button>
            </div>
            {openShopping.length === 0 ? (
              <div className="empty-state">Alışveriş listesi boş.</div>
            ) : (
              <div className="list-stack">
                {openShopping.slice(0, 4).map((item) => (
                  <div key={item.id} className="row-item">
                    <button
                      type="button"
                      className={`check-btn ${item.checked ? 'done' : ''}`}
                      onClick={() => void toggleShoppingItem(item.id)}
                      aria-label="Alındı işaretle"
                    >
                      {item.checked && <Check size={14} />}
                    </button>
                    <div className="row-body">
                      <div className="row-title">{item.name}</div>
                      <div className="row-meta">{item.quantity}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
