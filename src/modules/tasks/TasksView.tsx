import React, { useMemo, useState } from 'react';
import { Check, Gift, Plus, Repeat, Star, Trash2 } from 'lucide-react';
import { useFamily } from '../../core/data/FamilyContext';
import { usePhase2 } from '../../core/data/Phase2Context';
import { RECURRENCE_LABELS } from '../../core/types';
import { formatDateTR } from '../../core/utils/calendarUtils';

interface TasksViewProps {
  onQuickAdd: () => void;
}

export function TasksView({ onQuickAdd }: TasksViewProps) {
  const { tasks, members, activeMember, toggleTask, deleteTask } = useFamily();
  const { rewards, redemptions, pointToTlRate, addReward, redeemReward } = usePhase2();

  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [memberFilter, setMemberFilter] = useState<string>(
    activeMember.role === 'child' ? activeMember.id : 'all'
  );
  const [newRewardTitle, setNewRewardTitle] = useState('');
  const [newRewardPts, setNewRewardPts] = useState(25);
  const [newRewardTl, setNewRewardTl] = useState(50);

  const visibleTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (statusFilter === 'pending' && t.completed) return false;
      if (statusFilter === 'done' && !t.completed) return false;
      if (memberFilter !== 'all' && t.assignee_id !== memberFilter) return false;
      return true;
    });
  }, [tasks, statusFilter, memberFilter]);

  const childrenMembers = members.filter((m) => m.role === 'child');
  const targetChild =
    activeMember.role === 'child' ? activeMember : childrenMembers[0] || null;

  const handleAddReward = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRewardTitle.trim()) return;
    addReward({
      title: newRewardTitle.trim(),
      cost_points: Number(newRewardPts) || 10,
      allowance_tl: Number(newRewardTl) || 0,
    });
    setNewRewardTitle('');
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Görevler ve Çocuk Ödül Sistemi</h1>
          <p className="page-subtitle">
            Ev işleri, ödevler, puan kazanımı ve haftalık harçlık dönüşümü.
          </p>
        </div>
        <button
          id="tasks-add-btn"
          type="button"
          className="btn btn-primary"
          onClick={onQuickAdd}
        >
          <Plus size={17} />
          Görev Ekle
        </button>
      </div>

      {childrenMembers.length > 0 && (
        <div className="card" style={{ padding: '14px 18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Star size={18} color="var(--ochre)" />
              <strong>Çocuk Puan & Harçlık Bakiyesi</strong>
              <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                (10 puan = {pointToTlRate} ₺)
              </span>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {childrenMembers.map((child) => {
                const tlEquiv = Math.round((child.points / 10) * pointToTlRate);
                return (
                  <div
                    key={child.id}
                    className="tag tag-points"
                    style={{ padding: '5px 12px', fontSize: '0.84rem' }}
                  >
                    {child.name}: {child.points} puan (≈ {tlEquiv} ₺)
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className="filter-bar">
        <button
          type="button"
          className={`pill-btn ${statusFilter === 'all' ? 'active' : ''}`}
          onClick={() => setStatusFilter('all')}
        >
          Tümü ({tasks.length})
        </button>
        <button
          type="button"
          className={`pill-btn ${statusFilter === 'pending' ? 'active' : ''}`}
          onClick={() => setStatusFilter('pending')}
        >
          Bekleyen ({tasks.filter((t) => !t.completed).length})
        </button>
        <button
          type="button"
          className={`pill-btn ${statusFilter === 'done' ? 'active' : ''}`}
          onClick={() => setStatusFilter('done')}
        >
          Tamamlanan ({tasks.filter((t) => t.completed).length})
        </button>

        <select
          className="select"
          style={{ width: 'auto', minWidth: 140, padding: '6px 12px', fontSize: '0.82rem' }}
          value={memberFilter}
          onChange={(e) => setMemberFilter(e.target.value)}
          aria-label="Kişiye göre görev filtresi"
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
            <h2 className="card-title">Görev Listesi</h2>
          </div>
          {visibleTasks.length === 0 ? (
            <div className="empty-state">Bu filtrede görev bulunmuyor.</div>
          ) : (
            <div className="list-stack">
              {visibleTasks.map((task) => {
                const assignee = members.find((m) => m.id === task.assignee_id);
                const canToggle =
                  activeMember.role !== 'child' || task.assignee_id === activeMember.id;
                const canDelete = activeMember.role !== 'child';

                return (
                  <div key={task.id} className={`row-item ${task.completed ? 'checked' : ''}`}>
                    <button
                      type="button"
                      className={`check-btn ${task.completed ? 'done' : ''}`}
                      onClick={() => canToggle && void toggleTask(task.id)}
                      disabled={!canToggle}
                      title={canToggle ? 'Durumu değiştir' : 'Sadece kendi görevlerinizi işaretleyebilirsiniz'}
                      aria-label="Görev durumunu değiştir"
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
                        {assignee && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <span
                              className="avatar-dot"
                              style={{ width: 18, height: 18, fontSize: '0.65rem', background: assignee.color }}
                            >
                              {assignee.name[0]}
                            </span>
                            {assignee.name}
                          </span>
                        )}
                        <span>{formatDateTR(task.due_date)}</span>
                        {task.recurrence !== 'once' && (
                          <span>
                            <Repeat size={12} style={{ verticalAlign: -2, marginRight: 3 }} />
                            {RECURRENCE_LABELS[task.recurrence]}
                          </span>
                        )}
                      </div>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => void deleteTask(task.id)}
                        aria-label="Görevi sil"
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

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Gift size={18} color="var(--accent-primary)" />
              Ödül ve Harçlık Kataloğu
            </h2>
          </div>

          <div className="list-stack" style={{ marginBottom: 16 }}>
            {rewards.map((rew) => {
              const canAfford = Boolean(targetChild && targetChild.points >= rew.cost_points);
              return (
                <div key={rew.id} className="row-item">
                  <div className="row-body">
                    <div className="row-title">{rew.title}</div>
                    <div className="row-meta">
                      <span className="tag tag-points">{rew.cost_points} puan</span>
                      {rew.allowance_tl > 0 && <span>Harçlık: {rew.allowance_tl} ₺</span>}
                    </div>
                  </div>
                  {targetChild && (
                    <button
                      type="button"
                      className={`btn btn-sm ${canAfford ? 'btn-primary' : 'btn-secondary'}`}
                      disabled={!canAfford}
                      onClick={() => void redeemReward(rew.id, targetChild.id)}
                    >
                      Ödülü Al
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {activeMember.role === 'parent' && (
            <form className="form-grid" onSubmit={handleAddReward}>
              <input
                className="input"
                placeholder="Yeni ödül (Örn: Bisiklet turu)"
                value={newRewardTitle}
                onChange={(e) => setNewRewardTitle(e.target.value)}
                required
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8 }}>
                <input
                  type="number"
                  min={5}
                  className="input"
                  placeholder="Puan"
                  value={newRewardPts}
                  onChange={(e) => setNewRewardPts(Number(e.target.value))}
                />
                <input
                  type="number"
                  min={0}
                  className="input"
                  placeholder="Harçlık ₺"
                  value={newRewardTl}
                  onChange={(e) => setNewRewardTl(Number(e.target.value))}
                />
                <button type="submit" className="btn btn-secondary btn-sm">
                  Ekle
                </button>
              </div>
            </form>
          )}

          {redemptions.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-muted)', marginBottom: 8 }}>
                Son Alınan Ödüller
              </div>
              <div className="list-stack">
                {redemptions.slice(0, 3).map((r) => {
                  const m = members.find((x) => x.id === r.member_id);
                  return (
                    <div key={r.id} className="row-meta">
                      • {m?.name || 'Üye'}: <strong>{r.reward_title}</strong> (-{r.cost_points} puan)
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
