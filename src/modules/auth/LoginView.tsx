import React, { useState } from 'react';
import { Eye, EyeOff, Home, KeyRound, Lock, LogIn, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../core/auth/AuthContext';

export function LoginView() {
  const { signIn, isPasswordRecovery, updatePassword, cancelPasswordRecovery } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setSubmitting(true);
    setError(null);
    const res = await signIn(email, password);
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Yeni şifre en az 6 karakter olmalıdır.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Şifreler birbiriyle eşleşmiyor.');
      return;
    }
    setSubmitting(true);
    const res = await updatePassword(password);
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
    } else {
      setSuccess('Şifreniz güncellendi, yönlendiriliyorsunuz...');
    }
  };

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-mark" style={{ width: 48, height: 48, borderRadius: 14 }}>
            <Home size={26} />
          </div>
          <div>
            <h1 className="auth-title">MadenciHome</h1>
            <p className="auth-subtitle">
              {isPasswordRecovery
                ? 'Hesabınız için yeni şifre belirleyin'
                : 'Özel Aile Alanı — Yalnızca Yetkili Üyeler'}
            </p>
          </div>
        </div>

        {error && (
          <div className="auth-alert auth-alert-error" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div className="auth-alert auth-alert-success" role="status">
            {success}
          </div>
        )}

        {isPasswordRecovery ? (
          <form className="form-grid" onSubmit={handleUpdatePassword}>
            <div className="field">
              <label htmlFor="new-password">Yeni Şifre</label>
              <input
                id="new-password"
                type={showPassword ? 'text' : 'password'}
                className="input"
                placeholder="En az 6 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="confirm-password">Yeni Şifre (Tekrar)</label>
              <input
                id="confirm-password"
                type={showPassword ? 'text' : 'password'}
                className="input"
                placeholder="Şifreyi tekrar girin"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
              style={{ width: '100%', justifyContent: 'center' }}
            >
              <KeyRound size={17} />
              {submitting ? 'Kaydediliyor...' : 'Şifreyi Kaydet'}
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={cancelPasswordRecovery}
              style={{ width: '100%', justifyContent: 'center' }}
            >
              Vazgeç
            </button>
          </form>
        ) : (
          <form className="form-grid" onSubmit={handleLogin}>
            <div className="field">
              <label htmlFor="auth-email">E-posta Adresi</label>
              <input
                id="auth-email"
                type="email"
                className="input"
                placeholder="ornek@eposta.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                autoFocus
                required
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Şifre</label>
              <div className="password-input-wrap">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
              style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}
            >
              <LogIn size={17} />
              {submitting ? 'Giriş yapılıyor...' : 'Giriş Yap'}
            </button>
          </form>
        )}

        <div className="auth-footer-note">
          <Lock size={14} />
          <span>
            Dışarıdan yeni kayıt kapalıdır. Yalnızca aile yöneticisi tarafından tanımlanan
            e-posta hesapları giriş yapabilir.
          </span>
        </div>

        <div className="auth-security-badge">
          <ShieldCheck size={14} />
          <span>Supabase Auth & RLS ile korumalı aile alanı</span>
        </div>
      </div>
    </div>
  );
}
