import React, { useState } from 'react';
import {
  Check,
  HeartPulse,
  KeyRound,
  Lock,
  Pill,
  Plus,
  Trash2,
  Unlock,
} from 'lucide-react';
import { useFamily } from '../../core/data/FamilyContext';
import { usePhase2 } from '../../core/data/Phase2Context';
import { VAULT_DOC_LABELS, type VaultDocType } from '../../core/phase2Types';
import { decryptSecretText } from '../../core/crypto/vaultCrypto';

export function HealthView() {
  const { members, activeMember, showToast } = useFamily();
  const {
    healthProfiles,
    medications,
    vaultDocs,
    addMedication,
    toggleMedicationTaken,
    deleteMedication,
    addVaultDocument,
    deleteVaultDocument,
  } = usePhase2();

  // Medication form
  const [medName, setMedName] = useState('');
  const [medDosage, setMedDosage] = useState('1 tablet');
  const [medTime, setMedTime] = useState('09:00');
  const [medMember, setMedMember] = useState(activeMember.id);

  // Vault state
  const [vaultPin, setVaultPin] = useState('');
  const [unlockedPin, setUnlockedPin] = useState<string | null>(null);
  const [decryptedMap, setDecryptedMap] = useState<Record<string, string>>({});
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState<VaultDocType>('identity');
  const [docSecret, setDocSecret] = useState('');

  const handleAddMed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName.trim()) return;
    addMedication({
      member_id: medMember,
      name: medName.trim(),
      dosage: medDosage.trim() || '1 doz',
      schedule_time: medTime,
    });
    setMedName('');
  };

  const handleUnlockVault = async (e: React.FormEvent) => {
    e.preventDefault();
    if (vaultPin.trim().length < 4) {
      showToast('Kasa PIN kodu en az 4 karakter olmalıdır.');
      return;
    }
    const nextMap: Record<string, string> = {};
    for (const doc of vaultDocs) {
      const plain = await decryptSecretText(doc, vaultPin.trim());
      if (plain !== null) {
        nextMap[doc.id] = plain;
      }
    }
    setUnlockedPin(vaultPin.trim());
    setDecryptedMap(nextMap);
    showToast('Belge Kasası kilidi açıldı (AES-GCM).');
  };

  const handleLockVault = () => {
    setUnlockedPin(null);
    setVaultPin('');
    setDecryptedMap({});
    showToast('Belge Kasası kilitlendi.');
  };

  const handleAddVaultDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockedPin || !docTitle.trim() || !docSecret.trim()) return;
    await addVaultDocument({
      title: docTitle.trim(),
      doc_type: docType,
      plainSecret: docSecret.trim(),
      pin: unlockedPin,
    });
    setDocTitle('');
    setDocSecret('');
  };

  const handleRevealDoc = async (docId: string) => {
    if (!unlockedPin) return;
    const doc = vaultDocs.find((d) => d.id === docId);
    if (!doc) return;
    const plain = await decryptSecretText(doc, unlockedPin);
    if (plain === null) {
      showToast('Bu belge farklı bir PIN ile şifrelenmiş.');
      return;
    }
    setDecryptedMap((prev) => ({ ...prev, [docId]: plain }));
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Sağlık ve Belge Kasası</h1>
          <p className="page-subtitle">
            Aile sağlık kartları, günlük ilaç takibi ve tarayıcı içi AES-GCM şifreli belge arşivi.
          </p>
        </div>
      </div>

      <div className="two-col">
        <div className="list-stack" style={{ gap: 20 }}>
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Pill size={18} />
                Günlük İlaç ve Takviye Takibi
              </h2>
            </div>

            <div className="list-stack" style={{ marginBottom: 16 }}>
              {medications.length === 0 ? (
                <div className="empty-state">Kayıtlı ilaç hatırlatıcısı yok.</div>
              ) : (
                medications.map((med) => {
                  const member = members.find((m) => m.id === med.member_id);
                  return (
                    <div key={med.id} className={`row-item ${med.taken_today ? 'checked' : ''}`}>
                      <button
                        type="button"
                        className={`check-btn ${med.taken_today ? 'done' : ''}`}
                        onClick={() => toggleMedicationTaken(med.id)}
                        aria-label="İlaç alındı işaretle"
                      >
                        {med.taken_today && <Check size={14} />}
                      </button>
                      <div className="row-body">
                        <div className="row-title">
                          {med.name}
                          <span className="tag tag-health">{med.schedule_time}</span>
                        </div>
                        <div className="row-meta">
                          <span>{med.dosage}</span>
                          {member && <span>{member.name}</span>}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => deleteMedication(med.id)}
                        aria-label="İlacı sil"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <form className="form-grid" onSubmit={handleAddMed}>
              <div className="form-row">
                <input
                  className="input"
                  placeholder="İlaç / Takviye adı"
                  value={medName}
                  onChange={(e) => setMedName(e.target.value)}
                  required
                />
                <input
                  className="input"
                  placeholder="Doz (Örn: 1 tablet)"
                  value={medDosage}
                  onChange={(e) => setMedDosage(e.target.value)}
                />
              </div>
              <div className="form-row">
                <select
                  className="select"
                  value={medMember}
                  onChange={(e) => setMedMember(e.target.value)}
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="time"
                    className="input"
                    value={medTime}
                    onChange={(e) => setMedTime(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary">
                    <Plus size={16} />
                  </button>
                </div>
              </div>
            </form>
          </section>

          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <HeartPulse size={18} />
                Aile Sağlık Kartları
              </h2>
            </div>
            <div className="list-stack">
              {members.map((m) => {
                const hp = healthProfiles.find((h) => h.member_id === m.id);
                return (
                  <div key={m.id} className="row-item" style={{ alignItems: 'flex-start' }}>
                    <span className="avatar-md" style={{ background: m.color }}>
                      {m.name[0]}
                    </span>
                    <div className="row-body">
                      <div className="row-title">
                        {m.name}
                        {hp?.blood_type && (
                          <span className="tag tag-health">{hp.blood_type}</span>
                        )}
                      </div>
                      <div className="row-meta">
                        <strong>Alerji:</strong> {hp?.allergies || 'Belirtilmedi'}
                      </div>
                      {hp?.notes && (
                        <div className="row-meta" style={{ color: 'var(--ink-muted)' }}>
                          {hp.notes}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              {unlockedPin ? <Unlock size={18} color="var(--sage)" /> : <Lock size={18} />}
              Şifreli Belge Kasası (AES-GCM)
            </h2>
            {unlockedPin && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleLockVault}
              >
                <Lock size={14} /> Kilitle
              </button>
            )}
          </div>

          {activeMember.role === 'child' ? (
            <div className="empty-state">
              Belge Kasası yalnızca ebeveyn profillerine açıktır.
            </div>
          ) : !unlockedPin ? (
            <form className="form-grid" onSubmit={handleUnlockVault}>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                Kimlik, pasaport ve sigorta poliçeleri tarayıcınızda <strong>AES-256-GCM</strong> ile
                şifrelenir. Kasayı açmak veya yeni belge eklemek için bir kasa PIN kodu girin:
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="password"
                  className="input"
                  placeholder="Kasa PIN (en az 4 karakter)"
                  value={vaultPin}
                  onChange={(e) => setVaultPin(e.target.value)}
                  required
                />
                <button type="submit" className="btn btn-primary">
                  <KeyRound size={15} /> Aç
                </button>
              </div>
              {vaultDocs.length > 0 && (
                <div className="row-meta">
                  Kasada {vaultDocs.length} şifreli belge kilitli durumda bekliyor.
                </div>
              )}
            </form>
          ) : (
            <div className="list-stack" style={{ gap: 16 }}>
              <form className="form-grid" onSubmit={handleAddVaultDoc}>
                <div className="form-row">
                  <input
                    className="input"
                    placeholder="Belge başlığı (Örn: Pasaport No)"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    required
                  />
                  <select
                    className="select"
                    value={docType}
                    onChange={(e) => setDocType(e.target.value as VaultDocType)}
                  >
                    {(Object.keys(VAULT_DOC_LABELS) as VaultDocType[]).map((k) => (
                      <option key={k} value={k}>
                        {VAULT_DOC_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  className="textarea"
                  rows={2}
                  placeholder="Şifrelenecek belge numarası, poliçe bilgisi veya not..."
                  value={docSecret}
                  onChange={(e) => setDocSecret(e.target.value)}
                  required
                />
                <button type="submit" className="btn btn-primary">
                  <Lock size={15} /> Şifrele ve Kasaya Kaydet
                </button>
              </form>

              <div className="list-stack">
                {vaultDocs.length === 0 ? (
                  <div className="empty-state">Henüz şifreli belge eklenmedi.</div>
                ) : (
                  vaultDocs.map((doc) => (
                    <div key={doc.id} className="row-item" style={{ alignItems: 'flex-start' }}>
                      <div className="row-body">
                        <div className="row-title">
                          {doc.title}
                          <span className="tag tag-work">{VAULT_DOC_LABELS[doc.doc_type]}</span>
                        </div>
                        <div className="row-meta" style={{ marginTop: 6 }}>
                          {decryptedMap[doc.id] ? (
                            <code
                              style={{
                                background: 'var(--bg-surface)',
                                padding: '4px 8px',
                                borderRadius: 6,
                                border: '1px solid var(--border-subtle)',
                                color: 'var(--ink-primary)',
                              }}
                            >
                              {decryptedMap[doc.id]}
                            </code>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => void handleRevealDoc(doc.id)}
                            >
                              Şifreyi Çöz
                            </button>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => deleteVaultDocument(doc.id)}
                        aria-label="Belgeyi sil"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
