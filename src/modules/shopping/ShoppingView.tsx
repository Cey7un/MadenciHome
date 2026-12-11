import React, { useMemo, useState } from 'react';
import { Check, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useFamily } from '../../core/data/FamilyContext';
import {
  SHOPPING_CATEGORY_LABELS,
  type ShoppingCategory,
} from '../../core/types';

const QUICK_STAPLES: Array<{ name: string; quantity: string; category: ShoppingCategory }> = [
  { name: 'Süt', quantity: '1 litre', category: 'dairy' },
  { name: 'Ekmek', quantity: '1 adet', category: 'pantry' },
  { name: 'Yumurta', quantity: '15\'li', category: 'dairy' },
  { name: 'Domates', quantity: '1 kg', category: 'produce' },
  { name: 'Yoğurt', quantity: '1 kg', category: 'dairy' },
  { name: 'Çamaşır Deterjanı', quantity: '1 adet', category: 'cleaning' },
];

export function ShoppingView() {
  const {
    shopping,
    members,
    addShoppingItem,
    toggleShoppingItem,
    deleteShoppingItem,
    clearCheckedShopping,
  } = useFamily();

  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1 adet');
  const [category, setCategory] = useState<ShoppingCategory>('produce');

  const checkedCount = shopping.filter((s) => s.checked).length;

  const grouped = useMemo(() => {
    const map = new Map<ShoppingCategory, typeof shopping>();
    for (const item of shopping) {
      const list = map.get(item.category) || [];
      list.push(item);
      map.set(item.category, list);
    }
    return map;
  }, [shopping]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await addShoppingItem({
      name: name.trim(),
      quantity: quantity.trim() || '1 adet',
      category,
    });
    setName('');
    setQuantity('1 adet');
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Ortak Alışveriş Listesi</h1>
          <p className="page-subtitle">
            Evde biten ürünleri anında ekleyin, markette tek dokunuşla işaretleyin.
          </p>
        </div>
        {checkedCount > 0 && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void clearCheckedShopping()}
          >
            <Trash2 size={15} />
            Alınanları Temizle ({checkedCount})
          </button>
        )}
      </div>

      <section className="card">
        <form
          onSubmit={handleAdd}
          style={{
            display: 'grid',
            gridTemplateColumns: '1.6fr 0.8fr 1fr auto',
            gap: 10,
            alignItems: 'end',
          }}
          className="shopping-add-form"
        >
          <div className="field">
            <label htmlFor="quick-shop-name">Ürün</label>
            <input
              id="quick-shop-name"
              className="input"
              placeholder="Ne alınacak?"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="quick-shop-qty">Miktar</label>
            <input
              id="quick-shop-qty"
              className="input"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="quick-shop-cat">Kategori</label>
            <select
              id="quick-shop-cat"
              className="select"
              value={category}
              onChange={(e) => setCategory(e.target.value as ShoppingCategory)}
            >
              {(Object.keys(SHOPPING_CATEGORY_LABELS) as ShoppingCategory[]).map((k) => (
                <option key={k} value={k}>
                  {SHOPPING_CATEGORY_LABELS[k]}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn-primary" style={{ height: 42 }}>
            <Plus size={16} />
            Ekle
          </button>
        </form>

        <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Sparkles size={13} /> Hızlı ekle:
          </span>
          {QUICK_STAPLES.map((staple) => (
            <button
              key={staple.name}
              type="button"
              className="pill-btn"
              onClick={() => void addShoppingItem(staple)}
            >
              + {staple.name}
            </button>
          ))}
        </div>
      </section>

      {shopping.length === 0 ? (
        <div className="card">
          <div className="empty-state">Alışveriş listeniz şu an boş.</div>
        </div>
      ) : (
        <div className="list-stack" style={{ gap: 16 }}>
          {(Object.keys(SHOPPING_CATEGORY_LABELS) as ShoppingCategory[]).map((cat) => {
            const items = grouped.get(cat);
            if (!items || items.length === 0) return null;
            return (
              <section key={cat} className="card">
                <div className="card-header">
                  <h2 className="card-title">{SHOPPING_CATEGORY_LABELS[cat]}</h2>
                  <span className="nav-badge">{items.length}</span>
                </div>
                <div className="list-stack">
                  {items.map((item) => {
                    const adder = members.find((m) => m.id === item.added_by);
                    return (
                      <div
                        key={item.id}
                        className={`row-item ${item.checked ? 'checked' : ''}`}
                      >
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
                          <div className="row-meta">
                            <span>{item.quantity}</span>
                            {adder && <span>Ekleyen: {adder.name}</span>}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => void deleteShoppingItem(item.id)}
                          aria-label="Ürünü sil"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
