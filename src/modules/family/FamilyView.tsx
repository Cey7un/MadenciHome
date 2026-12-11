import React, { useState } from 'react';
import {
  Bell,
  Cloud,
  Copy,
  RefreshCw,
  Shield,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useFamily } from '../../core/data/FamilyContext';
import {
  MEMBER_COLORS,
  ROLE_LABELS,
  type MemberRole,
} from '../../core/types';
import { getSupabaseProjectHost } from '../../core/data/supabaseClient';
import {
  getNotificationPermission,
  requestNotificationPermission,
  sendLocalNotification,
} from '../../core/notifications/pushManager';

export function FamilyView() {
  const {
    family,
    members,
    activeMember,
    syncStatus,
    addMember,
    removeMember,
    updateFamilyName,
    joinFamilyByCode,
    createNewFamily,
    retrySupabaseSync,
    resetDemoData,
    showToast,
  } = useFamily();

  const [familyNameInput, setFamilyNameInput] = useState(family.name);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<MemberRole>('child');
  const [newMemberColor, setNewMemberColor] = useState(MEMBER_COLORS[2]);

  const [joinCode, setJoinCode] = useState('');
  const [joinName, setJoinName] = useState('');
  const [joinRole, setJoinRole] = useState<MemberRole>('parent');

  const [newFamName, setNewFamName] = useState('');
  const [newFamCreator, setNewFamCreator] = useState('');

  const [notifPerm, setNotifPerm] = useState(() => getNotificationPermission());

  const isParent = activeMember.role === 'parent';

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(family.invite_code);
      showToast(`Davet kodu kopyalandı: ${family.invite_code}`);
    } catch {
      showToast(`Davet kodu: ${family.invite_code}`);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    await addMember({
      name: newMemberName.trim(),
      role: newMemberRole,
      color: newMemberColor,
    });
    setNewMemberName('');
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim() || !joinName.trim()) return;
    const ok = await joinFamilyByCode(joinCode, joinName.trim(), joinRole);
    if (ok) {
      setJoinCode('');
      setJoinName('');
    }
  };

  const handleCreateFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFamName.trim() || !newFamCreator.trim()) return;
    await createNewFamily(newFamName.trim(), newFamCreator.trim());
    setNewFamName('');
    setNewFamCreator('');
  };

  const handleEnableNotifications = async () => {
    const res = await requestNotificationPermission();
    setNotifPerm(res);
    if (res === 'granted') {
      await sendLocalNotification(
        'MadenciHome Bildirimleri Aktif',
        'Takvim hatırlatmaları ve aile güncellemeleri artık anlık gelecek.'
      );
      showToast('Anlık bildirimler etkinleştirildi.');
    } else {
      showToast('Bildirim izni tarayıcıda onaylanmadı.');
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Aile ve Roller</h1>
          <p className="page-subtitle">
            Davet koduyla aile üyelerini ekleyin, yetkileri ve canlı senkronizasyonu yönetin.
          </p>
        </div>
      </div>

      <div className="two-col">
        <div className="list-stack" style={{ gap: 20 }}>
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Users size={18} />
                {family.name}
              </h2>
            </div>

            <div className="invite-box" style={{ marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  Aile Davet Kodu
                </div>
                <div className="invite-code">{family.invite_code}</div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void handleCopyCode()}
              >
                <Copy size={14} />
                Kopyala
              </button>
            </div>

            {isParent && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (familyNameInput.trim()) void updateFamilyName(familyNameInput.trim());
                }}
                style={{ display: 'flex', gap: 8, marginBottom: 18 }}
              >
                <input
                  className="input"
                  value={familyNameInput}
                  onChange={(e) => setFamilyNameInput(e.target.value)}
                  placeholder="Aile adı"
                />
                <button type="submit" className="btn btn-secondary">
                  Kaydet
                </button>
              </form>
            )}

            <div className="list-stack">
              {members.map((m) => (
                <div key={m.id} className="row-item">
                  <span className="avatar-md" style={{ background: m.color }}>
                    {m.name[0]}
                  </span>
                  <div className="row-body">
                    <div className="row-title">
                      {m.name}
                      <span className="tag tag-role">{ROLE_LABELS[m.role]}</span>
                      {m.role === 'child' && (
                        <span className="tag tag-points">{m.points} puan</span>
                      )}
                    </div>
                    <div className="row-meta">
                      {m.role === 'parent'
                        ? 'Tam yönetim yetkisi'
                        : m.role === 'child'
                        ? 'Kendi görevleri + ortak alışveriş ekleme'
                        : 'Takvim ve görev takibi'}
                    </div>
                  </div>
                  {isParent && members.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => void removeMember(m.id)}
                      aria-label="Üyeyi kaldır"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          {isParent && (
            <section className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <UserPlus size={18} />
                  Yeni Üye Ekle
                </h2>
              </div>
              <form className="form-grid" onSubmit={handleAddMember}>
                <div className="form-row">
                  <div className="field">
                    <label htmlFor="mem-name">Ad</label>
                    <input
                      id="mem-name"
                      className="input"
                      placeholder="Örn: Zeynep"
                      value={newMemberName}
                      onChange={(e) => setNewMemberName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="mem-role">Rol</label>
                    <select
                      id="mem-role"
                      className="select"
                      value={newMemberRole}
                      onChange={(e) => setNewMemberRole(e.target.value as MemberRole)}
                    >
                      <option value="parent">Ebeveyn</option>
                      <option value="child">Çocuk</option>
                      <option value="caregiver">Bakıcı</option>
                    </select>
                  </div>
                </div>
                <div className="field">
                  <label>Profil Rengi</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {MEMBER_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewMemberColor(c)}
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: '50%',
                          background: c,
                          border:
                            newMemberColor === c
                              ? '3px solid var(--ink-primary)'
                              : '2px solid transparent',
                        }}
                        aria-label={`Renk ${c}`}
                      />
                    ))}
                  </div>
                </div>
                <button type="submit" className="btn btn-primary">
                  Aileye Ekle
                </button>
              </form>
            </section>
          )}
        </div>

        <div className="list-stack" style={{ gap: 20 }}>
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Cloud size={18} />
                Supabase & Anlık Bildirimler
              </h2>
            </div>

            <div className="list-stack">
              <div className="row-item">
                <span
                  className={`sync-dot ${syncStatus.connected ? 'live' : 'local'}`}
                  style={{ width: 10, height: 10 }}
                />
                <div className="row-body">
                  <div className="row-title">{syncStatus.message}</div>
                  <div className="row-meta">Sunucu: {getSupabaseProjectHost()}</div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => void retrySupabaseSync()}
                >
                  <RefreshCw size={14} />
                  Kontrol Et
                </button>
              </div>

              <div className="row-item">
                <Bell size={18} color="var(--accent-primary)" />
                <div className="row-body">
                  <div className="row-title">Anlık Bildirimler (PWA Push)</div>
                  <div className="row-meta">
                    Durum:{' '}
                    {notifPerm === 'granted'
                      ? 'Aktif'
                      : notifPerm === 'denied'
                      ? 'Tarayıcıda engelli'
                      : notifPerm === 'unsupported'
                      ? 'Bu tarayıcı desteklemiyor'
                      : 'İzin bekleniyor'}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => void handleEnableNotifications()}
                >
                  {notifPerm === 'granted' ? 'Test Gönder' : 'İzin Ver'}
                </button>
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Shield size={18} />
                Davet Koduyla Katıl veya Yeni Grup Kur
              </h2>
            </div>
            <form className="form-grid" onSubmit={handleJoin}>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="join-code">Davet Kodu</label>
                  <input
                    id="join-code"
                    className="input"
                    placeholder="Örn: MDN482"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="join-name">Adınız</label>
                  <input
                    id="join-name"
                    className="input"
                    placeholder="Örn: Mehmet"
                    value={joinName}
                    onChange={(e) => setJoinName(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <select
                  className="select"
                  value={joinRole}
                  onChange={(e) => setJoinRole(e.target.value as MemberRole)}
                  style={{ maxWidth: 160 }}
                >
                  <option value="parent">Ebeveyn</option>
                  <option value="child">Çocuk</option>
                  <option value="caregiver">Bakıcı</option>
                </select>
                <button type="submit" className="btn btn-secondary" style={{ flex: 1 }}>
                  Gruba Katıl
                </button>
              </div>
            </form>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)', margin: '18px 0' }} />

            <form className="form-grid" onSubmit={handleCreateFamily}>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="new-fam-name">Yeni Aile Adı</label>
                  <input
                    id="new-fam-name"
                    className="input"
                    placeholder="Örn: MadenciHome"
                    value={newFamName}
                    onChange={(e) => setNewFamName(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="new-fam-creator">Kurucu Adı</label>
                  <input
                    id="new-fam-creator"
                    className="input"
                    placeholder="Adınız"
                    value={newFamCreator}
                    onChange={(e) => setNewFamCreator(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <button type="submit" className="btn btn-secondary">
                  Yeni Aile Oluştur
                </button>
                {syncStatus.mode === 'local' && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={resetDemoData}
                  >
                    Örnek Veriyi Sıfırla
                  </button>
                )}
              </div>
            </form>
          </section>
        </div>
      </div>
    </>
  );
}
