import React, { useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';

export const AdminCosts: React.FC = () => {
  const {
    menu,
    inventory,
    getDishFinancials,
    updateIngredientPrice,
    updateDishPrice,
    updateRecipeAmount,
    setAdminView,
    setIsCopilotOpen,
  } = useStore();

  const [selectedDishId, setSelectedDishId] = useState<string>(menu[0]?.id ?? 'silpancho-clasico');
  const [editablePrices, setEditablePrices] = useState<Record<string, string>>({});

  const keyIngredients = useMemo(
    () =>
      ['inv-carne', 'inv-huevo', 'inv-papa', 'inv-naranja']
        .map((id) => inventory.find((i) => i.id === id))
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [inventory]
  );

  const selectedDish = useMemo(
    () => menu.find((m) => m.id === selectedDishId) ?? menu[0],
    [menu, selectedDishId]
  );

  const selectedFinancials = selectedDish ? getDishFinancials(selectedDish) : null;

  const kpis = useMemo(() => {
    const fins = menu.map((m) => ({ dish: m, fin: getDishFinancials(m) }));
    const avgMargin =
      fins.length > 0
        ? fins.reduce((s, x) => s + x.fin.grossMarginPct, 0) / fins.length
        : 0;
    const criticalDishes = fins.filter((x) => x.fin.status === 'critico').length;
    const bestDish = fins.reduce(
      (best, cur) =>
        cur.fin.grossMarginPct > best.fin.grossMarginPct ? cur : best,
      fins[0]
    );
    const totalProfitToday = fins.reduce(
      (s, x) => s + (x.dish.price - x.fin.currentCost) * x.dish.unitsSoldToday,
      0
    );
    return { avgMargin, criticalDishes, bestDish, totalProfitToday };
  }, [menu, getDishFinancials]);

  const handleApplyIngredientPrices = () => {
    keyIngredients.forEach((ing) => {
      const draft = editablePrices[ing.id];
      if (draft !== undefined) {
        const val = Number(draft);
        if (!Number.isNaN(val) && val > 0 && val !== ing.unitPrice) {
          updateIngredientPrice(ing.id, val);
        }
      }
    });
  };

  const suggestedPrice = selectedFinancials
    ? Math.ceil(selectedFinancials.currentCost / 0.4)
    : 28;

  return (
    <div className="p-4 md:p-6 flex flex-col gap-5 max-w-[1540px] mx-auto w-full">
      {/* Alert Banner */}
      <div className="bg-status-danger-bg border-2 border-status-danger-border rounded-xl p-4 shadow-[4px_4px_0px_#1C1917] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-status-danger-text text-white border-2 border-border-dark rounded-lg flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">trending_down</span>
          </div>
          <div>
            <h1 className="font-display text-base md:text-lg font-extrabold uppercase text-status-danger-text">
              Costos, Escandallos y Ganancias en Tiempo Real
            </h1>
            <p className="font-sans text-xs text-text-primary">
              Edita el costo de cualquier insumo o gramaje de receta para recalcular los márgenes
              al instante.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsCopilotOpen(true)}
          className="px-3.5 py-2 bg-tertiary text-white border-2 border-border-dark font-display text-xs font-extrabold uppercase shadow-[3px_3px_0px_#1C1917] cursor-pointer flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
          <span>Consultar Copiloto IA</span>
        </button>
      </div>

      {/* 4 Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-surface-card border-2 border-border-dark rounded-xl p-4 shadow-[4px_4px_0px_#1C1917]">
          <span className="font-display text-xs font-bold uppercase text-text-secondary">
            Margen Bruto Promedio
          </span>
          <div className="font-metric-num text-3xl font-extrabold text-text-primary mt-1">
            {kpis.avgMargin.toFixed(1)}%
          </div>
          <span className="font-sans text-xs text-status-danger-text font-bold">
            Objetivo recomendado: 60.0%
          </span>
        </div>

        <div className="bg-surface-card border-2 border-border-dark rounded-xl p-4 shadow-[4px_4px_0px_#1C1917]">
          <span className="font-display text-xs font-bold uppercase text-text-secondary">
            Utilidad Bruta Hoy
          </span>
          <div className="font-metric-num text-3xl font-extrabold text-status-success-text mt-1">
            Bs {kpis.totalProfitToday.toFixed(0)}
          </div>
          <span className="font-sans text-xs text-text-secondary">
            Descontando insumos + overhead
          </span>
        </div>

        <div className="bg-surface-card border-2 border-border-dark rounded-xl p-4 shadow-[4px_4px_0px_#1C1917]">
          <span className="font-display text-xs font-bold uppercase text-text-secondary">
            Platos en Riesgo (&lt;46%)
          </span>
          <div className="font-metric-num text-3xl font-extrabold text-status-danger-text mt-1">
            {kpis.criticalDishes}
          </div>
          <span className="font-sans text-xs text-text-secondary">
            Requieren ajuste de receta o proveedor
          </span>
        </div>

        <div className="bg-surface-card border-2 border-border-dark rounded-xl p-4 shadow-[4px_4px_0px_#1C1917]">
          <span className="font-display text-xs font-bold uppercase text-text-secondary">
            Plato Más Rentable
          </span>
          <div className="font-display text-base font-extrabold text-primary mt-1 truncate">
            {kpis.bestDish?.dish.shortName}
          </div>
          <span className="font-metric-num text-xs font-bold text-status-success-text">
            {kpis.bestDish?.fin.grossMarginPct.toFixed(1)}% margen
          </span>
        </div>
      </div>

      {/* Live Ingredient Cost Simulator Strip */}
      <div className="bg-surface-card border-2 border-border-dark rounded-xl p-4 shadow-[4px_4px_0px_#1C1917]">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b-2 border-border-dark">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[22px]">tune</span>
            <h2 className="font-display text-sm font-extrabold uppercase">
              Control en Vivo de Insumos Clave
            </h2>
          </div>
          <button
            type="button"
            onClick={handleApplyIngredientPrices}
            className="px-3 py-1.5 bg-primary-container hover:bg-primary text-white border-2 border-border-dark font-display text-xs font-extrabold uppercase shadow-[2px_2px_0px_#1C1917] cursor-pointer"
          >
            Recalcular Costos
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {keyIngredients.map((ing) => {
            const val = editablePrices[ing.id] ?? String(ing.unitPrice);
            const hasSpike = ing.unitPrice > ing.previousUnitPrice;
            return (
              <div
                key={ing.id}
                className={`p-3 border-2 border-border-dark flex flex-col gap-2 ${
                  hasSpike ? 'bg-status-danger-bg/60' : 'bg-surface-canvas'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-display text-xs font-extrabold text-text-primary truncate">
                    {ing.name}
                  </span>
                  {hasSpike && (
                    <span className="px-1.5 py-0.5 bg-status-danger-text text-white font-metric-num text-[10px] font-bold">
                      +{Math.round(((ing.unitPrice - ing.previousUnitPrice) / ing.previousUnitPrice) * 100)}%
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-sans text-[11px] text-text-secondary">
                    Antes: {ing.previousUnitPrice.toFixed(2)}
                  </span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="0.5"
                      value={val}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        setEditablePrices((p) => ({ ...p, [ing.id]: nextVal }));
                        const num = Number(nextVal);
                        if (!Number.isNaN(num) && num > 0) {
                          updateIngredientPrice(ing.id, num);
                        }
                      }}
                      className="w-20 px-2 py-1 text-right font-metric-num text-sm font-extrabold bg-white border-2 border-border-dark"
                    />
                    <span className="font-display text-[11px] font-bold">{ing.costUnitLabel}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Split: Pricing Matrix Table + Interactive Escandallo Side Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Matrix Table (7 cols) */}
        <div className="xl:col-span-7 bg-surface-card border-2 border-border-dark rounded-xl shadow-[4px_4px_0px_#1C1917] overflow-x-auto">
          <div className="p-3.5 border-b-2 border-border-dark bg-surface-container flex items-center justify-between">
            <h2 className="font-display text-sm font-extrabold uppercase text-text-primary">
              Matriz de Precios y Escandallos
            </h2>
            <span className="font-sans text-xs text-text-secondary">
              Haz clic en un plato para editar su receta
            </span>
          </div>
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-surface-container-low border-b-2 border-border-dark font-display text-[11px] uppercase text-text-secondary">
                <th className="p-3">Plato / Bebida</th>
                <th className="p-3">Precio Venta</th>
                <th className="p-3">Costo Real</th>
                <th className="p-3">Ganancia</th>
                <th className="p-3">Margen</th>
                <th className="p-3">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high text-sm">
              {menu.map((dish) => {
                const fin = getDishFinancials(dish);
                const isSelected = selectedDish?.id === dish.id;
                return (
                  <tr
                    key={dish.id}
                    onClick={() => setSelectedDishId(dish.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-primary-fixed/40'
                        : 'hover:bg-surface-container-low'
                    }`}
                  >
                    <td className="p-3">
                      <div className="font-display text-xs font-extrabold text-text-primary">
                        {dish.name}
                      </div>
                      <div className="font-sans text-[11px] text-text-secondary">
                        {dish.unitsSoldToday} uds hoy
                      </div>
                    </td>
                    <td className="p-3 font-metric-num text-xs font-bold">
                      Bs {dish.price.toFixed(2)}
                    </td>
                    <td className="p-3 font-metric-num text-xs font-bold text-text-secondary">
                      Bs {fin.currentCost.toFixed(2)}
                    </td>
                    <td className="p-3 font-metric-num text-xs font-extrabold text-text-primary">
                      Bs {(dish.price - fin.currentCost).toFixed(2)}
                    </td>
                    <td className="p-3 font-metric-num text-xs font-extrabold">
                      {fin.grossMarginPct.toFixed(1)}%
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-display font-extrabold uppercase border ${
                          fin.status === 'critico'
                            ? 'bg-status-danger-bg text-status-danger-text border-status-danger-border'
                            : fin.status === 'advertencia'
                            ? 'bg-status-warning-bg text-status-warning-text border-status-warning-border'
                            : 'bg-status-success-bg text-status-success-text border-status-success-border'
                        }`}
                      >
                        {fin.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Interactive Recipe Escandallo Panel (5 cols) */}
        {selectedDish && selectedFinancials && (
          <div className="xl:col-span-5 bg-surface-card border-2 border-border-dark rounded-xl shadow-[4px_4px_0px_#1C1917] p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between border-b-2 border-border-dark pb-2.5">
              <div>
                <span className="font-display text-[10px] font-extrabold uppercase text-primary">
                  Escandallo Detallado ({selectedDish.code})
                </span>
                <h3 className="font-display text-base font-extrabold text-text-primary">
                  {selectedDish.name}
                </h3>
              </div>
              <div className="text-right">
                <span className="block font-display text-[10px] uppercase text-text-secondary">
                  Margen Actual
                </span>
                <span
                  className={`font-metric-num text-xl font-extrabold ${
                    selectedFinancials.status === 'critico'
                      ? 'text-status-danger-text'
                      : 'text-status-success-text'
                  }`}
                >
                  {selectedFinancials.grossMarginPct.toFixed(1)}%
                </span>
              </div>
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {selectedDish.recipe.map((ing) => {
                const inv = inventory.find((i) => i.id === ing.inventoryId);
                const cost = inv
                  ? (inv.unitPrice / inv.priceDivisorToBaseUnit) * ing.amount
                  : 0;
                return (
                  <div
                    key={ing.inventoryId}
                    className="p-2 bg-surface-container-low border border-border-dark flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-display font-bold text-text-primary truncate">
                        {ing.label}
                      </div>
                      <div className="font-metric-num text-[11px] text-text-secondary">
                        Costo porción: Bs {cost.toFixed(2)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <input
                        type="number"
                        min={0}
                        step={inv?.unit === 'unid' ? 1 : 10}
                        value={ing.amount}
                        onChange={(e) =>
                          updateRecipeAmount(
                            selectedDish.id,
                            ing.inventoryId,
                            Number(e.target.value)
                          )
                        }
                        className="w-16 px-1.5 py-1 text-right font-metric-num font-bold bg-white border border-border-dark"
                      />
                      <span className="font-sans text-[11px] w-8">{inv?.unit ?? 'g'}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-3 bg-surface-container border-2 border-border-dark flex items-center justify-between text-xs">
              <div>
                <div className="font-display font-bold uppercase text-text-secondary">
                  Costo Total Receta (+Overhead)
                </div>
                <div className="font-metric-num text-lg font-extrabold text-text-primary">
                  Bs {selectedFinancials.currentCost.toFixed(2)}
                </div>
              </div>
              <div className="text-right">
                <div className="font-display font-bold uppercase text-text-secondary">
                  Precio Sugerido (60% margen)
                </div>
                <div className="font-metric-num text-lg font-extrabold text-tertiary">
                  Bs {suggestedPrice.toFixed(2)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => updateDishPrice(selectedDish.id, suggestedPrice)}
                className="flex-1 py-2.5 px-3 bg-primary-container hover:bg-primary text-white border-2 border-border-dark font-display text-xs font-extrabold uppercase shadow-[2px_2px_0px_#1C1917] cursor-pointer"
              >
                Aplicar Precio Sugerido (Bs {suggestedPrice}) al POS
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Alternative Supplier Banner */}
      <div className="bg-status-success-bg border-2 border-status-success-border rounded-xl p-4 shadow-[4px_4px_0px_#1C1917] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-status-success-text text-[26px]">
            local_shipping
          </span>
          <div>
            <div className="font-display text-sm font-extrabold uppercase text-status-success-text">
              Ahorro Detectado en Proveedores: Distribuidora El Chaqueño
            </div>
            <p className="font-sans text-xs text-text-primary">
              Pulpa de res a 50.50 Bs/kg vs 56.00 Bs/kg actual (-5.50 Bs/kg). Cambia de proveedor en
              Compras Inteligentes para recuperar +4.8% de margen inmediatamente.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setAdminView('proveedores')}
          className="px-3.5 py-2 bg-white border-2 border-border-dark font-display text-xs font-extrabold uppercase shadow-[2px_2px_0px_#1C1917] cursor-pointer"
        >
          Comparar Proveedores →
        </button>
      </div>
    </div>
  );
};
