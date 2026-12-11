# MadenciHome — Ücretsiz & Uyku Moduna Geçmeyen Kurulum Rehberi

## 1. Supabase Projesini Uyandırma ve Tabloları Kurma
1. [Supabase Dashboard](https://supabase.com/dashboard/project/tyvnzxygbjjzadrkslge) sayfasına girin ve proje `INACTIVE` durumdaysa **Restore project** butonuna tıklayın (~1-2 dakika sürer).
2. Proje aktif olunca sol menüden **SQL Editor** ekranını açın.
3. `supabase/migrations/001_phase1_core.sql` dosyasının içeriğini yapıştırıp **Run** butonuna basın.
4. Uygulamadaki **Aile → Supabase & Anlık Bildirimler → Kontrol Et** butonuna bastığınızda **Supabase Canlı Senkronizasyon Aktif** olarak bağlanacaktır.

## 2. Ücretsiz Web / PWA Yayını (Cloudflare Pages)
1. Bu projeyi GitHub'a yükleyin ve Cloudflare Pages'a bağlayın.
2. Build komutu: `npm run build`, çıkış klasörü: `dist`.
3. Ortam değişkenleri (Environment Variables):
   - `VITE_SUPABASE_URL`: `https://tyvnzxygbjjzadrkslge.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`: Supabase → Project Settings → API Keys → Publishable key
4. Telefonda Safari / Chrome ile açıp **"Ana Ekrana Ekle"** yaptığınızda uygulama gibi çalışır.

## 3. Uyku Modunu Önleme & Anlık Hatırlatıcılar (Cloudflare Worker Cron)
Supabase Free Tier 7 gün sorgu almazsa duraklatılır. `worker/` klasöründeki ücretsiz Cloudflare Worker her 15 dakikada bir `system_heartbeat` tablosunu güncelleyerek sunucuyu **7/24 uyanık tutar** ve yaklaşan takvim hatırlatıcılarını kontrol eder:

```bash
cd worker
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler deploy
```
