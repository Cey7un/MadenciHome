import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckSquare,
  HeartPulse,
  Home,
  LayoutDashboard,
  LogOut,
  Plug,
  Plus,
  ShoppingCart,
  Sparkles,
  Users,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { AuthProvider, useAuth } from './core/auth/AuthContext';
import { FamilyProvider, useFamily } from './core/data/FamilyContext';
import { Phase2Provider, usePhase2 } from './core/data/Phase2Context';
import type { NavTab } from './core/types';
import { LoginView } from './modules/auth/LoginView';
import { DashboardView } from './modules/dashboard/DashboardView';
import { CalendarView } from './modules/calendar/CalendarView';
import { TasksView } from './modules/tasks/TasksView';
import { ShoppingView } from './modules/shopping/ShoppingView';
import { FinanceView } from './modules/finance/FinanceView';
import { MealsView } from './modules/meals/MealsView';
import { HealthView } from './modules/health/HealthView';
import { AssistantView } from './modules/assistant/AssistantView';
import { IntegrationsView } from './modules/integrations/IntegrationsView';
import { FamilyView } from './modules/family/FamilyView';
import { QuickAddModal, type QuickAddTab } from './components/QuickAddModal';
import { registerServiceWorker } from './core/notifications/pushManager';

function AppShell() {
  const { user, signOut } = useAuth();
  const {
    family,
    members,
    tasks,
    shopping,
    activeMember,
    syncStatus,
    toastMessage,
    setActiveMemberId,
  } = useFamily();
  const { bills, medications } = usePhase2();

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [quickAddTab, setQuickAddTab] = useState<QuickAddTab | null>(null);

  useEffect(() => {
    void registerServiceWorker();
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeTab]);

  const pendingTaskCount = tasks.filter((t) => !t.completed).length;
  const openShoppingCount = shopping.filter((s) => !s.checked).length;
  const unpaidBillCount = bills.filter((b) => !b.paid).length;
  const pendingMedCount = medications.filter((m) => !m.taken_today).length;

  const navItems: Array<{
    id: NavTab;
    label: string;
    mobileLabel: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Bugün', mobileLabel: 'Bugün', icon: LayoutDashboard },
    { id: 'calendar', label: 'Takvim', mobileLabel: 'Takvim', icon: Calendar },
    { id: 'tasks', label: 'Görevler & Ödül', mobileLabel: 'Görev', icon: CheckSquare, badge: pendingTaskCount },
    { id: 'shopping', label: 'Alışveriş', mobileLabel: 'Market', icon: ShoppingCart, badge: openShoppingCount },
    { id: 'finance', label: 'Aile Finansı', mobileLabel: 'Finans', icon: Wallet, badge: unpaidBillCount },
    { id: 'meals', label: 'Yemek & Kiler', mobileLabel: 'Yemek', icon: UtensilsCrossed },
    { id: 'health', label: 'Sağlık & Kasa', mobileLabel: 'Sağlık', icon: HeartPulse, badge: pendingMedCount },
    { id: 'assistant', label: 'AI Asistan', mobileLabel: 'Asistan', icon: Sparkles },
    { id: 'integrations', label: 'Entegrasyonlar', mobileLabel: 'Bağlantı', icon: Plug },
    { id: 'family', label: 'Aile & Roller', mobileLabel: 'Aile', icon: Users },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Ana menü">
        <div className="brand">
          <div className="brand-mark">
            <Home size={22} />
          </div>
          <div>
            <div className="brand-title">MadenciHome</div>
            <div className="brand-subtitle">{family.name}</div>
          </div>
        </div>

        <nav className="nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                id={`nav-${item.id}`}
                type="button"
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="nav-badge">{item.badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sync-pill" title={syncStatus.message}>
            <span className={`sync-dot ${syncStatus.connected ? 'live' : 'local'}`} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {syncStatus.connected ? 'Supabase Canlı' : 'Yerel Mod'}
            </span>
          </div>
          {user && (
            <div className="sidebar-user">
              <span className="sidebar-user-email" title={user.email ?? ''}>
                {user.email}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => void signOut()}
                title="Çıkış Yap"
                aria-label="Çıkış Yap"
                style={{ padding: '4px 6px' }}
              >
                <LogOut size={15} />
              </button>
            </div>
          )}
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <div className="mobile-brand">
              <span
                className="brand-mark"
                style={{ width: 32, height: 32, borderRadius: 9 }}
              >
                <Home size={16} />
              </span>
              <span>MadenciHome</span>
            </div>
          </div>

          <div className="topbar-actions">
            <div className="member-switcher" aria-label="Aktif aile üyesi">
              {members.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`member-chip ${activeMember.id === m.id ? 'active' : ''}`}
                  onClick={() => setActiveMemberId(m.id)}
                >
                  <span className="avatar-dot" style={{ background: m.color }}>
                    {m.name[0]}
                  </span>
                  <span>{m.name}</span>
                </button>
              ))}
            </div>

            <button
              id="topbar-quick-add"
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setQuickAddTab('event')}
              aria-label="Hızlı ekle"
            >
              <Plus size={16} />
            </button>

            {user && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => void signOut()}
                title="Çıkış Yap"
                aria-label="Çıkış Yap"
              >
                <LogOut size={16} />
              </button>
            )}
          </div>
        </header>

        <main className="page-content">
          {activeTab === 'dashboard' && (
            <DashboardView
              onNavigate={setActiveTab}
              onQuickAdd={(t) => setQuickAddTab(t)}
            />
          )}
          {activeTab === 'calendar' && (
            <CalendarView onQuickAdd={() => setQuickAddTab('event')} />
          )}
          {activeTab === 'tasks' && (
            <TasksView onQuickAdd={() => setQuickAddTab('task')} />
          )}
          {activeTab === 'shopping' && <ShoppingView />}
          {activeTab === 'finance' && <FinanceView />}
          {activeTab === 'meals' && <MealsView />}
          {activeTab === 'health' && <HealthView />}
          {activeTab === 'assistant' && <AssistantView />}
          {activeTab === 'integrations' && <IntegrationsView />}
          {activeTab === 'family' && <FamilyView />}
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Mobil alt menü" style={{ overflowX: 'auto' }}>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`bottom-nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
              style={{ minWidth: 56 }}
            >
              <Icon size={19} />
              <span>{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {quickAddTab && (
        <QuickAddModal
          initialTab={quickAddTab}
          onClose={() => setQuickAddTab(null)}
        />
      )}

      {toastMessage && (
        <div className="toast" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}
    </div>
  );
}

function AuthGate() {
  const { session, loading, isPasswordRecovery, authRequired } = useAuth();

  if (authRequired) {
    if (loading) {
      return (
        <div className="auth-loading">
          <div className="brand-mark" style={{ width: 48, height: 48, borderRadius: 14 }}>
            <Home size={26} />
          </div>
          <span>Oturum kontrol ediliyor...</span>
        </div>
      );
    }

    if (!session || isPasswordRecovery) {
      return <LoginView />;
    }
  }

  return (
    <FamilyProvider>
      <Phase2Provider>
        <AppShell />
      </Phase2Provider>
    </FamilyProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
}
