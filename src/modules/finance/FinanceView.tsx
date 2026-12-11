import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  PiggyBank,
  Plus,
  Receipt,
  ShieldAlert,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useFamily } from '../../core/data/FamilyContext';
import { usePhase2 } from '../../core/data/Phase2Context';
import {
  FINANCE_CATEGORY_LABELS,
  MONTHLY_BUDGET_LIMITS,
  type FinanceCategory,
} from '../../core/phase2Types';
import { dateKey } from '../../core/data/seed';
import { formatDateTR } from '../../core/utils/calendarUtils';

function formatTL(val: number): string {
  return `${val.toLocaleString('tr-TR')} ₺`;
}

export function FinanceView() {
  const { members, activeMember } = useFamily();
  const {
    transactions,
    bills,
    savings,
    addTransaction,
    deleteTransaction,
    addBill,
    toggleBillPaid,
    contributeSavings,
  } = usePhase2();

  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [txCategory, setTxCategory] = useState<FinanceCategory>('market');
  const [txPaidBy, setTxPaidBy] = useState(activeMember.id);

  const [billTitle, setBillTitle] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const billDue = dateKey(5);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    const byCategory: Partial<Record<FinanceCategory, number>> = {};
    const byMember = new Map<string, number>();

    for (const tx of transactions) {
      if (tx.type === 'income') {
        income += tx.amount;
      } else {
        expense += tx.amount;
        byCategory[tx.category] = (byCategory[tx.category] || 0) + tx.amount;
        if (tx.paid_by) {
          byMember.set(tx.paid_by, (byMember.get(tx.paid_by) || 0) + tx.amount);
        }
      }
    }
    return { income, expense, balance: income - expense, byCategory, byMember };
  }, [transactions]);

  if (activeMember.role === 'child') {
    return (
      <>
        <div className="page-header">
          <div>
            <h1>Aile Bütçesi ve Finans</h1>
            <p className="page-subtitle">Bu alan ebeveyn yetkisi gerektirir.</p>
          </div>
        </div>
        <div className="card" style={{ textAlign: 'center', padding: 36 }}>
          <ShieldAlert size={36} color="var(--ochre)" style={{ marginBottom: 10 }} />
          <h2 style={{ marginBottom: 8 }}>Ebeveyn Gizlilik Koruması</h2>
          <p style={{ color: 'var(--ink-secondary)', maxWidth: 420, margin: '0 auto' }}>
            Aile gelir-gider ve fatura detayları yalnızca ebeveyn profillerine açıktır.
            Harçlık ve puanlarını <strong>Görevler</strong> ekranından takip edebilirsin.
          </p>
        </div>
      </>
    );
  }

  const unpaidBills = bills.filter((b) => !b.paid);
  const unpaidBillsTotal = unpaidBills.reduce((acc, b) => acc + b.amount, 0);

  const overBudgetCategories = (
    Object.keys(MONTHLY_BUDGET_LIMITS) as FinanceCategory[]
  ).filter((cat) => {
    const limit = MONTHLY_BUDGET_LIMITS[cat] || 0;
    const spent = totals.byCategory[cat] || 0;
    return limit > 0 && spent / limit >= 0.8;
  });

  const handleAddTx = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(txAmount);
    if (!txTitle.trim() || !num || num <= 0) return;
    addTransaction({
      title: txTitle.trim(),
      amount: num,
      type: txType,
      category: txType === 'income' ? 'salary' : txCategory,
      paid_by: txPaidBy,
      tx_date: dateKey(0),
    });
    setTxTitle('');
    setTxAmount('');
  };

  const handleAddBill = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(billAmount);
    if (!billTitle.trim() || !num || num <= 0) return;
    addBill({
      title: billTitle.trim(),
      amount: num,
      due_date: billDue,
    });
    setBillTitle('');
    setBillAmount('');
  };

  const parentMembers = members.filter((m) => m.role === 'parent');

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Aile Bütçesi ve Finans</h1>
          <p className="page-subtitle">
            Ortak gelir-gider, fatura son ödeme tarihleri, harcama paylaşımı ve birikim hedefleri.
          </p>
        </div>
      </div>

      {overBudgetCategories.length > 0 && (
        <div className="alert-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={18} />
            <span>
              <strong>Bütçe limiti uyarısı:</strong>{' '}
              {overBudgetCategories.map((c) => FINANCE_CATEGORY_LABELS[c]).join(', ')}{' '}
              kategorisinde aylık limitin %80'ine ulaşıldı.
            </span>
          </div>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">
            Toplam Gelir <TrendingUp size={16} color="var(--sage)" />
          </span>
          <span className="stat-value" style={{ color: 'var(--sage)' }}>
            {formatTL(totals.income)}
          </span>
          <span className="stat-hint">Bu ay</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">
            Toplam Gider <TrendingDown size={16} color="var(--danger)" />
          </span>
          <span className="stat-value" style={{ color: 'var(--danger)' }}>
            {formatTL(totals.expense)}
          </span>
          <span className="stat-hint">{transactions.filter((t) => t.type === 'expense').length} harcama</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">
            Net Kalan <Wallet size={16} />
          </span>
          <span className="stat-value">{formatTL(totals.balance)}</span>
          <span className="stat-hint">Bütçe dengesi</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">
            Bekleyen Fatura <Receipt size={16} color="var(--ochre)" />
          </span>
          <span className="stat-value">{formatTL(unpaidBillsTotal)}</span>
          <span className="stat-hint">{unpaidBills.length} ödenmemiş fatura</span>
        </div>
      </div>

      <div className="two-col">
        <div className="list-stack" style={{ gap: 20 }}>
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">Gelir / Gider Ekle</h2>
            </div>
            <form className="form-grid" onSubmit={handleAddTx}>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="tx-title">Açıklama</label>
                  <input
                    id="tx-title"
                    className="input"
                    placeholder="Örn: Haftalık pazar, Çocuk ayakkabısı"
                    value={txTitle}
                    onChange={(e) => setTxTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="tx-amount">Tutar (₺)</label>
                  <input
                    id="tx-amount"
                    type="number"
                    min={1}
                    className="input"
                    placeholder="0"
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="tx-type">Tür</label>
                  <select
                    id="tx-type"
                    className="select"
                    value={txType}
                    onChange={(e) => setTxType(e.target.value as 'expense' | 'income')}
                  >
                    <option value="expense">Gider</option>
                    <option value="income">Gelir</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="tx-cat">Kategori</label>
                  <select
                    id="tx-cat"
                    className="select"
                    value={txType === 'income' ? 'salary' : txCategory}
                    onChange={(e) => setTxCategory(e.target.value as FinanceCategory)}
                    disabled={txType === 'income'}
                  >
                    {(Object.keys(FINANCE_CATEGORY_LABELS) as FinanceCategory[]).map((k) => (
                      <option key={k} value={k}>
                        {FINANCE_CATEGORY_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
                <div className="field" style={{ flex: 1 }}>
                  <label htmlFor="tx-paidby">Ödeyen / Ekleyen</label>
                  <select
                    id="tx-paidby"
                    className="select"
                    value={txPaidBy}
                    onChange={(e) => setTxPaidBy(e.target.value)}
                  >
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="btn btn-primary" style={{ height: 42 }}>
                  <Plus size={16} /> Kaydet
                </button>
              </div>
            </form>
          </section>

          <section className="card">
            <div className="card-header">
              <h2 className="card-title">Son Hareketler</h2>
            </div>
            <div className="list-stack">
              {transactions.map((tx) => {
                const payer = members.find((m) => m.id === tx.paid_by);
                return (
                  <div key={tx.id} className="row-item">
                    <div className="row-body">
                      <div className="row-title">
                        {tx.title}
                        <span className="tag tag-work">
                          {FINANCE_CATEGORY_LABELS[tx.category]}
                        </span>
                      </div>
                      <div className="row-meta">
                        <span>{formatDateTR(tx.tx_date)}</span>
                        {payer && <span>{payer.name}</span>}
                      </div>
                    </div>
                    <strong
                      style={{
                        color: tx.type === 'income' ? 'var(--sage)' : 'var(--ink-primary)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatTL(tx.amount)}
                    </strong>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => deleteTransaction(tx.id)}
                      aria-label="Kaydı sil"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <div className="list-stack" style={{ gap: 20 }}>
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">Kategori Bütçe Limitleri</h2>
            </div>
            <div className="list-stack">
              {(Object.keys(MONTHLY_BUDGET_LIMITS) as FinanceCategory[]).map((cat) => {
                const limit = MONTHLY_BUDGET_LIMITS[cat] || 1;
                const spent = totals.byCategory[cat] || 0;
                const pct = Math.min(100, Math.round((spent / limit) * 100));
                const warn = pct >= 80;
                return (
                  <div key={cat} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                      <strong>{FINANCE_CATEGORY_LABELS[cat]}</strong>
                      <span style={{ color: warn ? 'var(--danger)' : 'var(--ink-secondary)' }}>
                        {formatTL(spent)} / {formatTL(limit)} (%{pct})
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${pct}%`,
                          background: warn ? 'var(--danger)' : 'var(--accent-primary)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <h2 className="card-title">Ebeveyn Harcama Paylaşımı</h2>
            </div>
            <div className="list-stack">
              {parentMembers.map((p) => {
                const paid = totals.byMember.get(p.id) || 0;
                const sharePct =
                  totals.expense > 0 ? Math.round((paid / totals.expense) * 100) : 0;
                return (
                  <div key={p.id} className="row-item">
                    <span className="avatar-dot" style={{ background: p.color }}>
                      {p.name[0]}
                    </span>
                    <div className="row-body">
                      <div className="row-title">{p.name}</div>
                      <div className="row-meta">Toplam giderin %{sharePct}'i</div>
                    </div>
                    <strong>{formatTL(paid)}</strong>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Receipt size={18} />
                Fatura Takibi
              </h2>
            </div>
            <div className="list-stack" style={{ marginBottom: 14 }}>
              {bills.map((bill) => (
                <div key={bill.id} className={`row-item ${bill.paid ? 'checked' : ''}`}>
                  <button
                    type="button"
                    className={`check-btn ${bill.paid ? 'done' : ''}`}
                    onClick={() => toggleBillPaid(bill.id)}
                    aria-label="Fatura ödendi işaretle"
                  >
                    {bill.paid && <Check size={14} />}
                  </button>
                  <div className="row-body">
                    <div className="row-title">{bill.title}</div>
                    <div className="row-meta">Son ödeme: {formatDateTR(bill.due_date)}</div>
                  </div>
                  <strong>{formatTL(bill.amount)}</strong>
                </div>
              ))}
            </div>
            <form
              onSubmit={handleAddBill}
              style={{ display: 'grid', gridTemplateColumns: '1fr 90px auto', gap: 8 }}
            >
              <input
                className="input"
                placeholder="Yeni fatura"
                value={billTitle}
                onChange={(e) => setBillTitle(e.target.value)}
              />
              <input
                type="number"
                className="input"
                placeholder="₺"
                value={billAmount}
                onChange={(e) => setBillAmount(e.target.value)}
              />
              <button type="submit" className="btn btn-secondary btn-sm">
                Ekle
              </button>
            </form>
          </section>

          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <PiggyBank size={18} />
                Birikim Hedefleri
              </h2>
            </div>
            <div className="list-stack">
              {savings.map((goal) => {
                const pct = Math.min(
                  100,
                  Math.round((goal.current_amount / goal.target_amount) * 100)
                );
                return (
                  <div key={goal.id} className="row-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>{goal.title}</strong>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => contributeSavings(goal.id, 1000)}
                      >
                        +1.000 ₺
                      </button>
                    </div>
                    <div className="progress-track" style={{ marginTop: 6 }}>
                      <div
                        className="progress-fill"
                        style={{ width: `${pct}%`, background: 'var(--sage)' }}
                      />
                    </div>
                    <div className="row-meta" style={{ justifyContent: 'space-between' }}>
                      <span>{formatTL(goal.current_amount)} birikti</span>
                      <span>Hedef: {formatTL(goal.target_amount)} (%{pct})</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
