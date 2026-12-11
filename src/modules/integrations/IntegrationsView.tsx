import React, { useState } from 'react';
import {
  Calendar,
  Copy,
  Download,
  ExternalLink,
  Home,
  Send,
  ShoppingBag,
  Webhook,
} from 'lucide-react';
import { useFamily } from '../../core/data/FamilyContext';
import {
  buildGoogleCalendarUrl,
  buildWhatsAppShareUrl,
  downloadICS,
  formatShoppingListText,
} from '../../core/integrations/exporters';
import { formatDateTR, formatTimeTR } from '../../core/utils/calendarUtils';

const WEBHOOK_KEY = 'madencihome_iot_webhook_v1';

interface WebhookLog {
  id: string;
  scene: string;
  time: string;
  status: string;
}

export function IntegrationsView() {
  const { family, events, shopping, tasks, showToast } = useFamily();
  const [webhookUrl, setWebhookUrl] = useState(
    () => localStorage.getItem(WEBHOOK_KEY) || ''
  );
  const [logs, setLogs] = useState<WebhookLog[]>([]);
  const [lastPayload, setLastPayload] = useState<string>('');

  const openShopping = shopping.filter((s) => !s.checked);
  const formattedShopping = formatShoppingListText(family.name, shopping);

  const handleDownloadICS = () => {
    downloadICS(family.name, events);
    showToast(`MadenciHome-Takvim.ics (${events.length} etkinlik) indirildi.`);
  };

  const handleCopyShopping = async () => {
    try {
      await navigator.clipboard.writeText(formattedShopping);
      showToast('Alışveriş listesi panoya kopyalandı.');
    } catch {
      showToast('Kopyalama desteklenmedi; metni seçip kopyalayabilirsiniz.');
    }
  };

  const handleSaveWebhook = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem(WEBHOOK_KEY, webhookUrl.trim());
    showToast('Akıllı Ev Webhook adresi kaydedildi.');
  };

  const triggerIotScene = async (sceneKey: string, sceneLabel: string) => {
    const payload = {
      source: 'MadenciHome',
      family: family.name,
      scene: sceneKey,
      timestamp: new Date().toISOString(),
      summary: {
        eventsCount: events.length,
        pendingTasks: tasks.filter((t) => !t.completed).length,
        openShoppingItems: openShopping.map((i) => `${i.name} (${i.quantity})`),
      },
    };
    const json = JSON.stringify(payload, null, 2);
    setLastPayload(json);

    let statusText = 'Yerel test simülasyonu başarılı';
    if (webhookUrl.trim()) {
      try {
        const res = await fetch(webhookUrl.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: json,
        });
        statusText = res.ok ? `Gönderildi (HTTP ${res.status})` : `Yanıt: HTTP ${res.status}`;
      } catch {
        statusText = 'İstek gönderildi (CORS / yerel ağ kontrolü gerekebilir)';
      }
    }

    setLogs((prev) => [
      {
        id: String(Date.now()),
        scene: sceneLabel,
        time: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
        status: statusText,
      },
      ...prev.slice(0, 4),
    ]);
    showToast(`"${sceneLabel}" senaryosu tetiklendi.`);
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Ekosistem ve Dış Entegrasyonlar</h1>
          <p className="page-subtitle">
            Google/Apple Takvim aktarımı, Akıllı Ev (Home Assistant) otomasyonları ve WhatsApp/Market paylaşımı.
          </p>
        </div>
      </div>

      <div className="two-col">
        <div className="list-stack" style={{ gap: 20 }}>
          {/* Google & Apple Takvim */}
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Calendar size={18} color="var(--sky)" />
                Google & Apple Takvim Senkronizasyonu
              </h2>
              <button
                id="download-ics-btn"
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleDownloadICS}
              >
                <Download size={14} />
                .ICS İndir ({events.length})
              </button>
            </div>
            <p style={{ margin: '0 0 14px', fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
              İndirdiğiniz <code>MadenciHome-Takvim.ics</code> dosyasını iPhone/Mac (Apple Takvim),
              Google Takvim veya Outlook'a tek tıkla aktarabilirsiniz. Hatırlatıcılar dahildir.
            </p>
            <div className="list-stack">
              {events.slice(0, 4).map((evt) => (
                <div key={evt.id} className="row-item">
                  <div className="row-body">
                    <div className="row-title">{evt.title}</div>
                    <div className="row-meta">
                      {formatDateTR(evt.start_at)} · {formatTimeTR(evt.start_at)}
                    </div>
                  </div>
                  <a
                    href={buildGoogleCalendarUrl(evt)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm"
                    style={{ textDecoration: 'none' }}
                  >
                    <ExternalLink size={13} />
                    Google'a Ekle
                  </a>
                </div>
              ))}
            </div>
          </section>

          {/* Online Market & WhatsApp Paylaşımı */}
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <ShoppingBag size={18} color="var(--accent-primary)" />
                Online Market ve WhatsApp Aktarımı
              </h2>
            </div>
            <pre
              style={{
                margin: '0 0 14px',
                padding: 12,
                borderRadius: 12,
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.82rem',
                whiteSpace: 'pre-wrap',
                fontFamily: 'inherit',
                maxHeight: 200,
                overflowY: 'auto',
              }}
            >
              {formattedShopping}
            </pre>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                id="copy-shopping-btn"
                type="button"
                className="btn btn-primary"
                onClick={() => void handleCopyShopping()}
              >
                <Copy size={15} />
                Listeyi Kopyala
              </button>
              <a
                href={buildWhatsAppShareUrl(formattedShopping)}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary"
                style={{ textDecoration: 'none' }}
              >
                <ExternalLink size={15} />
                WhatsApp ile Paylaş
              </a>
            </div>
          </section>
        </div>

        {/* Akıllı Ev (Home Assistant / IoT Webhook) */}
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Home size={18} color="var(--sage)" />
              Akıllı Ev (Home Assistant / IoT Webhook)
            </h2>
          </div>

          <p style={{ margin: '0 0 14px', fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
            Home Assistant, IFTTT veya Make.com webhook adresinizi bağlayarak ev otomasyonlarını
            MadenciHome üzerinden tek tıkla tetikleyin.
          </p>

          <form onSubmit={handleSaveWebhook} style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
            <input
              className="input"
              placeholder="https://homeassistant.local/api/webhook/madencihome"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary">
              Kaydet
            </button>
          </form>

          <div className="list-stack" style={{ marginBottom: 16 }}>
            <div className="row-item">
              <Webhook size={18} color="var(--ochre)" />
              <div className="row-body">
                <div className="row-title">Sabah Brifingi Başlat</div>
                <div className="row-meta">Günün etkinlik ve görev özetini akıllı hoparlöre gönderir</div>
              </div>
              <button
                id="iot-morning-btn"
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => void triggerIotScene('morning_briefing', 'Sabah Brifingi Başlat')}
              >
                <Send size={13} /> Tetikle
              </button>
            </div>

            <div className="row-item">
              <Webhook size={18} color="var(--accent-primary)" />
              <div className="row-body">
                <div className="row-title">Alışverişe Çıkıyorum</div>
                <div className="row-meta">Aktif {openShopping.length} ürünü ve ev çıkış modunu tetikler</div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void triggerIotScene('shopping_trip', 'Alışverişe Çıkıyorum')}
              >
                <Send size={13} /> Tetikle
              </button>
            </div>

            <div className="row-item">
              <Webhook size={18} color="var(--sky)" />
              <div className="row-body">
                <div className="row-title">İyi Geceler Modu</div>
                <div className="row-meta">Işıkları kapatıp yarının ilk etkinliğini hazırlar</div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void triggerIotScene('good_night', 'İyi Geceler Modu')}
              >
                <Send size={13} /> Tetikle
              </button>
            </div>
          </div>

          {logs.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-muted)', marginBottom: 6 }}>
                Son Tetiklemeler
              </div>
              <div className="list-stack">
                {logs.map((l) => (
                  <div key={l.id} className="row-meta">
                    • <strong>{l.time}</strong> — {l.scene}: {l.status}
                  </div>
                ))}
              </div>
            </div>
          )}

          {lastPayload && (
            <details>
              <summary style={{ cursor: 'pointer', fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                Son gönderilen Webhook JSON yükünü gör
              </summary>
              <pre
                style={{
                  marginTop: 8,
                  padding: 10,
                  borderRadius: 10,
                  background: 'var(--bg-canvas)',
                  fontSize: '0.75rem',
                  overflowX: 'auto',
                }}
              >
                {lastPayload}
              </pre>
            </details>
          )}
        </section>
      </div>
    </>
  );
}
