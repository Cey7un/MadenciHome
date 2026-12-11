import React, { useState } from 'react';
import { Package, Plus, ShoppingCart, Trash2, UtensilsCrossed } from 'lucide-react';
import { useFamily } from '../../core/data/FamilyContext';
import { usePhase2 } from '../../core/data/Phase2Context';
import {
  PANTRY_STATUS_LABELS,
  WEEKDAYS_FULL_TR,
  type MealType,
  type PantryStatus,
} from '../../core/phase2Types';

export function MealsView() {
  const { addShoppingItem } = useFamily();
  const {
    meals,
    pantry,
    upsertMeal,
    addPantryItem,
    cyclePantryStatus,
    deletePantryItem,
    sendMissingMealIngredientsToShopping,
  } = usePhase2();

  const [dayIndex, setDayIndex] = useState(0);
  const [mealType, setMealType] = useState<MealType>('dinner');
  const [mealTitle, setMealTitle] = useState('');
  const [mealIngredients, setMealIngredients] = useState('');

  const [pantryName, setPantryName] = useState('');
  const [pantryQty, setPantryQty] = useState('1 adet');
  const [pantryStatus, setPantryStatus] = useState<PantryStatus>('ok');

  const handleSaveMeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealTitle.trim()) return;
    const ingList = mealIngredients
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    upsertMeal({
      day_index: dayIndex,
      meal_type: mealType,
      title: mealTitle.trim(),
      ingredients: ingList,
    });
    setMealTitle('');
    setMealIngredients('');
  };

  const handleAddPantry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pantryName.trim()) return;
    addPantryItem({
      name: pantryName.trim(),
      quantity: pantryQty.trim() || '1 adet',
      status: pantryStatus,
    });
    setPantryName('');
    setPantryQty('1 adet');
  };

  const lowOrOutCount = pantry.filter((p) => p.status !== 'ok').length;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Yemek Planı ve Kiler</h1>
          <p className="page-subtitle">
            Haftalık menüyü planlayın, kiler stoğunu izleyin ve eksik malzemeleri tek tıkla alışveriş listesine aktarın.
          </p>
        </div>
      </div>

      <div className="two-col">
        <div className="list-stack" style={{ gap: 20 }}>
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <UtensilsCrossed size={18} />
                Haftalık Menü
              </h2>
            </div>

            <div className="list-stack">
              {WEEKDAYS_FULL_TR.map((dayName, idx) => {
                const dayMeals = meals.filter((m) => m.day_index === idx);
                return (
                  <div key={dayName} className="row-item" style={{ alignItems: 'flex-start' }}>
                    <div
                      style={{
                        minWidth: 86,
                        fontWeight: 700,
                        fontSize: '0.86rem',
                        color: 'var(--accent-primary)',
                        paddingTop: 2,
                      }}
                    >
                      {dayName}
                    </div>
                    <div className="row-body">
                      {dayMeals.length === 0 ? (
                        <span style={{ color: 'var(--ink-muted)', fontSize: '0.86rem' }}>
                          Henüz planlanmadı
                        </span>
                      ) : (
                        <div className="list-stack" style={{ gap: 8 }}>
                          {dayMeals.map((m) => (
                            <div
                              key={m.id}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 10,
                                flexWrap: 'wrap',
                              }}
                            >
                              <div>
                                <div className="row-title">
                                  {m.title}
                                  <span className="tag tag-work">
                                    {m.meal_type === 'breakfast' ? 'Kahvaltı' : 'Akşam'}
                                  </span>
                                </div>
                                {m.ingredients.length > 0 && (
                                  <div className="row-meta">
                                    Malzemeler: {m.ingredients.join(', ')}
                                  </div>
                                )}
                              </div>
                              {m.ingredients.length > 0 && (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => void sendMissingMealIngredientsToShopping(m.id)}
                                  title="Kilerde olmayan malzemeleri alışveriş listesine ekle"
                                >
                                  <ShoppingCart size={13} />
                                  Eksikleri Aktar
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <h2 className="card-title">Öğün Ekle / Güncelle</h2>
            </div>
            <form className="form-grid" onSubmit={handleSaveMeal}>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="meal-day">Gün</label>
                  <select
                    id="meal-day"
                    className="select"
                    value={dayIndex}
                    onChange={(e) => setDayIndex(Number(e.target.value))}
                  >
                    {WEEKDAYS_FULL_TR.map((d, i) => (
                      <option key={d} value={i}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="meal-type">Öğün</label>
                  <select
                    id="meal-type"
                    className="select"
                    value={mealType}
                    onChange={(e) => setMealType(e.target.value as MealType)}
                  >
                    <option value="dinner">Akşam Yemeği</option>
                    <option value="breakfast">Kahvaltı</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label htmlFor="meal-title">Yemek Adı</label>
                <input
                  id="meal-title"
                  className="input"
                  placeholder="Örn: Karnıyarık & Cacık"
                  value={mealTitle}
                  onChange={(e) => setMealTitle(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="meal-ing">Malzemeler (virgülle ayırın)</label>
                <input
                  id="meal-ing"
                  className="input"
                  placeholder="Örn: Patlıcan, Kıyma, Domates, Biber"
                  value={mealIngredients}
                  onChange={(e) => setMealIngredients(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary">
                Menüye Kaydet
              </button>
            </form>
          </section>
        </div>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Package size={18} />
              Kiler ve Stok Durumu
            </h2>
            {lowOrOutCount > 0 && (
              <span className="tag tag-conflict">{lowOrOutCount} azalan / biten</span>
            )}
          </div>

          <form className="form-grid" onSubmit={handleAddPantry} style={{ marginBottom: 16 }}>
            <div className="form-row">
              <input
                className="input"
                placeholder="Ürün adı (Örn: Zeytinyağı)"
                value={pantryName}
                onChange={(e) => setPantryName(e.target.value)}
                required
              />
              <input
                className="input"
                placeholder="Miktar"
                value={pantryQty}
                onChange={(e) => setPantryQty(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <select
                className="select"
                value={pantryStatus}
                onChange={(e) => setPantryStatus(e.target.value as PantryStatus)}
              >
                <option value="ok">Yeterli</option>
                <option value="low">Azalıyor</option>
                <option value="out">Bitti</option>
              </select>
              <button type="submit" className="btn btn-primary">
                <Plus size={16} /> Ekle
              </button>
            </div>
          </form>

          <div className="list-stack">
            {pantry.map((item) => {
              const statusTagClass =
                item.status === 'ok'
                  ? 'tag-role'
                  : item.status === 'low'
                  ? 'tag-conflict'
                  : 'tag-health';
              return (
                <div key={item.id} className="row-item">
                  <div className="row-body">
                    <div className="row-title">{item.name}</div>
                    <div className="row-meta">{item.quantity}</div>
                  </div>
                  <button
                    type="button"
                    className={`tag ${statusTagClass}`}
                    style={{ border: 'none', cursor: 'pointer' }}
                    onClick={() => cyclePantryStatus(item.id)}
                    title="Durumu değiştirmek için tıklayın"
                  >
                    {PANTRY_STATUS_LABELS[item.status]}
                  </button>
                  {item.status !== 'ok' && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        void addShoppingItem({
                          name: item.name,
                          quantity: '1 adet',
                          category: 'pantry',
                        })
                      }
                      title="Alışveriş listesine ekle"
                    >
                      <ShoppingCart size={13} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => deletePantryItem(item.id)}
                    aria-label="Kilerden sil"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
