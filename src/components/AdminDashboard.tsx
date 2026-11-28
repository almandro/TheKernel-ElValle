import React, { useMemo } from 'react';
import { getStockPct, getStockStatus, useStore } from '../context/StoreContext';

export const AdminDashboard: React.FC = () => {
  const {
    menu,
    inventory,
    orders,
    getDishFinancials,
    setAdminView,
    setIsCopilotOpen,
    pushToast,
  } = useStore();

  const salesToday = useMemo(() => {
    const baseSales = menu.reduce((sum, m) => sum + m.unitsSoldToday * m.price, 0);
    return Math.round(baseSales);
  }, [menu]);

  const totalOrdersCount = 33 + orders.length;
  const dineInCount = 21 + orders.filter((o) => o.mode === 'mesa').length;
  const takeawayCount = totalOrdersCount - dineInCount;

  const avgMargin = useMemo(() => {
    const margins = menu.map((m) => getDishFinancials(m).grossMarginPct);
    if (margins.length === 0) return 0;
    return Math.round((margins.reduce((a, b) => a + b, 0) / margins.length) * 10) / 10;
  }, [menu, getDishFinancials]);

  const criticalItems = useMemo(
    () => inventory.filter((i) => getStockStatus(i) !== 'correcto'),
    [inventory]
  );

  const maxUnitsSold = Math.max(...menu.map((m) => m.unitsSoldToday), 1);

  const handleExportCsv = () => {
    const rows = [
      ['Plato', 'Precio (Bs)', 'Costo (Bs)', 'Margen (%)', 'Unidades Vendidas', 'Ingreso (Bs)'],
      ...menu.map((m) => {
        const fin = getDishFinancials(m);
        return [
          m.name,
          m.price.toFixed(2),
          fin.currentCost.toFixed(2),
          fin.grossMarginPct.toFixed(1),
          String(m.unitsSoldToday),
          (m.unitsSoldToday * m.price).toFixed(2),
        ];
      }),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cierre_el_valle_2026.csv';
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Cierre Exportado', 'Archivo CSV descargado con el resumen del turno.', 'success');
  };

  return (
    <div className="p-4 md:p-6 flex flex-col gap-5 max-w-[1540px] mx-auto w-full">
      {/* Subheader Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-card border-2 border-border-dark rounded-xl p-4 shadow-[4px_4px_0px_#1C1917]">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-secondary-container border-2 border-border-dark rounded-lg flex items-center justify-center shadow-[2px_2px_0px_#1C1917] shrink-0">
            <span className="material-symbols-outlined text-on-secondary-container text-[24px]">
              analytics
            </span>
          </div>
          <div>
            <h1 className="font-display text-lg md:text-xl font-extrabold text-text-primary tracking-tight uppercase">
              Panel de Control Gerencial
            </h1>
            <p className="font-sans text-xs text-text-secondary">
              Sucursal Principal: Calle Bolívar #482 • Cochabamba | Turno Almuerzo en curso
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsCopilotOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-tertiary hover:bg-tertiary-container text-white border-2 border-border-dark rounded-lg font-display text-xs font-extrabold uppercase shadow-[2px_2px_0px_#1C1917] cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
            <span>Copiloto IA Diagnóstico</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3 py-2 bg-surface-card hover:bg-surface-container border-2 border-border-dark rounded-lg font-display text-xs font-extrabold uppercase shadow-[2px_2px_0px_#1C1917] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]">file_download</span>
            <span>Exportar Cierre</span>
          </button>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-surface-card border-2 border-border-dark rounded-xl p-4 shadow-[4px_4px_0px_#1C1917] flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="font-display text-xs font-bold uppercase text-text-secondary">
                Ventas del día
              </span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="font-metric-num text-3xl font-extrabold text-text-primary">
                  {salesToday.toLocaleString('es-BO')}
                </span>
                <span className="font-display text-base font-bold text-text-secondary">Bs</span>
              </div>
            </div>
            <div className="w-11 h-11 bg-surface-container-low border-2 border-border-dark rounded-lg flex items-center justify-center shadow-[2px_2px_0px_#1C1917]">
              <span className="material-symbols-outlined text-primary text-[24px]">
                point_of_sale
              </span>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t-2 border-surface-container-high flex items-center justify-between">
            <span className="flex items-center gap-1 bg-status-success-bg border border-status-success-border text-status-success-text px-2 py-0.5 rounded-md font-display text-[11px] font-bold">
              <span className="material-symbols-outlined text-[14px]">arrow_upward</span>
              +18% vs ayer
            </span>
            <span className="font-sans text-[11px] text-text-secondary">Proy: 2.100 Bs</span>
          </div>
        </div>

        <div className="bg-surface-card border-2 border-border-dark rounded-xl p-4 shadow-[4px_4px_0px_#1C1917] flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="font-display text-xs font-bold uppercase text-text-secondary">
                Pedidos Procesados
              </span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="font-metric-num text-3xl font-extrabold text-text-primary">
                  {totalOrdersCount}
                </span>
                <span className="font-display text-sm font-bold text-text-secondary">
                  comandas
                </span>
              </div>
            </div>
            <div className="w-11 h-11 bg-surface-container-low border-2 border-border-dark rounded-lg flex items-center justify-center shadow-[2px_2px_0px_#1C1917]">
              <span className="material-symbols-outlined text-secondary text-[24px]">
                receipt_long
              </span>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t-2 border-surface-container-high flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-text-secondary">
              <span>{dineInCount} salón</span>
              <span>•</span>
              <span>{takeawayCount} llevar</span>
            </div>
            <span className="font-metric-num font-bold text-text-primary">
              {(salesToday / Math.max(1, totalOrdersCount)).toFixed(1)} Bs/ticket
            </span>
          </div>
        </div>

        <div className="bg-surface-card border-2 border-border-dark rounded-xl p-4 shadow-[4px_4px_0px_#1C1917] flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="font-display text-xs font-bold uppercase text-text-secondary">
                Margen Promedio
              </span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="font-metric-num text-3xl font-extrabold text-text-primary">
                  {avgMargin.toFixed(1)}
                </span>
                <span className="font-display text-base font-bold text-text-secondary">%</span>
              </div>
            </div>
            <div className="w-11 h-11 bg-surface-container-low border-2 border-border-dark rounded-lg flex items-center justify-center shadow-[2px_2px_0px_#1C1917]">
              <span className="material-symbols-outlined text-tertiary text-[24px]">
                pie_chart
              </span>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t-2 border-surface-container-high flex flex-col gap-1.5">
            <div className="w-full bg-surface-container-high border border-border-dark h-2 rounded-full overflow-hidden">
              <div
                className="bg-primary-container h-full rounded-full transition-all"
                style={{ width: `${Math.min(100, avgMargin)}%` }}
              />
            </div>
            <div className="flex justify-between font-display text-[10px] font-bold text-text-secondary">
              <span className="text-status-danger-text">Meta: 60%</span>
              <span>Impacto alza carne de res</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setAdminView('inventario')}
          className={`border-2 rounded-xl p-4 shadow-[4px_4px_0px_#1C1917] flex flex-col justify-between text-left cursor-pointer ${
            criticalItems.length > 0
              ? 'bg-status-danger-bg border-status-danger-border'
              : 'bg-status-success-bg border-status-success-border'
          }`}
        >
          <div className="flex items-start justify-between w-full">
            <div>
              <span
                className={`font-display text-xs font-bold uppercase ${
                  criticalItems.length > 0 ? 'text-status-danger-text' : 'text-status-success-text'
                }`}
              >
                Alertas Activas
              </span>
              <div className="flex items-baseline gap-1 mt-1">
                <span
                  className={`font-metric-num text-3xl font-extrabold ${
                    criticalItems.length > 0
                      ? 'text-status-danger-text'
                      : 'text-status-success-text'
                  }`}
                >
                  {criticalItems.length}
                </span>
                <span
                  className={`font-display text-sm font-bold ${
                    criticalItems.length > 0
                      ? 'text-status-danger-text'
                      : 'text-status-success-text'
                  }`}
                >
                  {criticalItems.length === 1 ? 'alerta' : 'insumos en riesgo'}
                </span>
              </div>
            </div>
            <div className="w-11 h-11 bg-surface-card border-2 border-border-dark rounded-lg flex items-center justify-center shadow-[2px_2px_0px_#1C1917]">
              <span
                className={`material-symbols-outlined text-[24px] ${
                  criticalItems.length > 0
                    ? 'text-status-danger-text animate-bounce'
                    : 'text-status-success-text'
                }`}
              >
                {criticalItems.length > 0 ? 'warning' : 'verified'}
              </span>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-border-dark/20 flex items-center justify-between w-full">
            <span className="font-display text-[11px] font-extrabold uppercase text-text-primary">
              {criticalItems.length > 0 ? 'Stock al límite' : 'Operación segura'}
            </span>
            <span className="bg-surface-card border border-border-dark px-2 py-0.5 rounded font-display text-[10px] font-bold">
              Ver Inventario →
            </span>
          </div>
        </button>
      </div>

      {/* Critical Stock Alert Panel */}
      {criticalItems.length > 0 && (
        <div className="bg-surface-card border-2 border-status-danger-border rounded-xl p-4 shadow-[4px_4px_0px_#1C1917] flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-border-dark pb-2.5">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-status-danger-text text-[22px]">
                crisis_alert
              </span>
              <h2 className="font-display text-base font-extrabold uppercase text-status-danger-text">
                Alertas de Stock Crítico — Inventario en Riesgo
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setAdminView('compras')}
              className="px-3 py-1 bg-tertiary text-white border-2 border-border-dark font-display text-xs font-extrabold uppercase shadow-[2px_2px_0px_#1C1917] cursor-pointer"
            >
              Resolver con Compras IA →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {criticalItems.slice(0, 4).map((item) => {
              const st = getStockStatus(item);
              const pct = getStockPct(item);
              return (
                <div
                  key={item.id}
                  className={`bg-surface-container-low border-2 rounded-xl p-3.5 shadow-[3px_3px_0px_#1C1917] flex flex-col justify-between ${
                    st === 'critico' ? 'border-status-danger-border' : 'border-status-warning-border'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-10 h-10 border-2 rounded-lg flex items-center justify-center ${
                          st === 'critico'
                            ? 'bg-status-danger-bg border-status-danger-border text-status-danger-text'
                            : 'bg-status-warning-bg border-status-warning-border text-status-warning-text'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                      </div>
                      <div>
                        <div className="font-display text-sm font-extrabold text-text-primary">
                          {item.name}
                        </div>
                        <div className="font-sans text-xs text-text-secondary">{item.subtitle}</div>
                      </div>
                    </div>
                    <span
                      className={`font-display text-[11px] px-2 py-0.5 rounded border uppercase font-extrabold ${
                        st === 'critico'
                          ? 'bg-status-danger-bg text-status-danger-text border-status-danger-border'
                          : 'bg-status-warning-bg text-status-warning-text border-status-warning-border'
                      }`}
                    >
                      {st === 'critico' ? 'Crítico' : 'Bajo'}
                    </span>
                  </div>

                  <div className="my-2.5 p-2 bg-surface-card border border-border-dark rounded-lg flex items-center justify-between text-xs">
                    <div>
                      <span className="block font-display text-[10px] text-text-secondary uppercase">
                        Stock actual
                      </span>
                      <span className="font-metric-num text-sm font-extrabold text-status-danger-text">
                        {item.stock} {item.unit}
                      </span>
                    </div>
                    <div>
                      <span className="block font-display text-[10px] text-text-secondary uppercase">
                        Mínimo
                      </span>
                      <span className="font-metric-num text-sm font-bold text-text-primary">
                        {item.minStock} {item.unit}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block font-display text-[10px] text-text-secondary uppercase">
                        Estado
                      </span>
                      <span className="font-display text-xs font-bold text-status-danger-text">
                        {item.estimatedPortionsLeft || 'Reabastecer hoy'}
                      </span>
                    </div>
                  </div>

                  <div className="w-full bg-surface-container-high border border-border-dark h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        st === 'critico' ? 'bg-status-danger-text' : 'bg-status-warning-border'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Middle Charts Row: Units Sold Today & Margin per Dish */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Units Sold Horizontal Bar Chart */}
        <div className="bg-surface-card border-2 border-border-dark rounded-xl p-4 shadow-[4px_4px_0px_#1C1917] flex flex-col gap-3">
          <div className="flex items-center justify-between border-b-2 border-border-dark pb-2.5">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[22px]">bar_chart</span>
              <h2 className="font-display text-base font-extrabold uppercase text-text-primary">
                Unidades Vendidas Hoy
              </h2>
            </div>
            <span className="font-metric-num text-xs font-bold bg-surface-container px-2 py-0.5 border border-border-dark">
              {menu.reduce((s, m) => s + m.unitsSoldToday, 0)} uds total
            </span>
          </div>

          <div className="flex flex-col gap-3">
            {menu.map((dish) => {
              const pct = Math.round((dish.unitsSoldToday / maxUnitsSold) * 100);
              return (
                <div key={dish.id} className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-display font-bold text-text-primary">
                      {dish.shortName}
                    </span>
                    <span className="font-metric-num font-bold text-primary">
                      {dish.unitsSoldToday} uds • Bs {(dish.unitsSoldToday * dish.price).toFixed(0)}
                    </span>
                  </div>
                  <div className="w-full h-3.5 bg-surface-container border border-border-dark overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        dish.station === 'cocina' ? 'bg-primary-container' : 'bg-tertiary'
                      }`}
                      style={{ width: `${Math.max(6, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Margin per Dish */}
        <div className="bg-surface-card border-2 border-border-dark rounded-xl p-4 shadow-[4px_4px_0px_#1C1917] flex flex-col gap-3">
          <div className="flex items-center justify-between border-b-2 border-border-dark pb-2.5">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-tertiary text-[22px]">payments</span>
              <h2 className="font-display text-base font-extrabold uppercase text-text-primary">
                Ganancia y Margen por Plato
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setAdminView('costos')}
              className="font-display text-xs font-bold text-primary hover:underline cursor-pointer"
            >
              Ver Escandallos →
            </button>
          </div>

          <div className="flex flex-col gap-2.5">
            {menu.map((dish) => {
              const fin = getDishFinancials(dish);
              const profitBs = dish.price - fin.currentCost;
              return (
                <div
                  key={dish.id}
                  className="p-2.5 bg-surface-container-low border-2 border-border-dark flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-display text-xs font-extrabold text-text-primary truncate">
                      {dish.name}
                    </div>
                    <div className="font-metric-num text-[11px] text-text-secondary">
                      Venta Bs {dish.price.toFixed(2)} • Costo Bs {fin.currentCost.toFixed(2)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-metric-num text-xs font-bold text-text-primary">
                      +Bs {profitBs.toFixed(2)}
                    </span>
                    <span
                      className={`font-metric-num text-xs font-extrabold px-2 py-0.5 border ${
                        fin.status === 'critico'
                          ? 'bg-status-danger-bg text-status-danger-text border-status-danger-border'
                          : fin.status === 'advertencia'
                          ? 'bg-status-warning-bg text-status-warning-text border-status-warning-border'
                          : 'bg-status-success-bg text-status-success-text border-status-success-border'
                      }`}
                    >
                      {fin.grossMarginPct.toFixed(1)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom AI Recommendation Banner */}
      <div className="bg-ai-surface border-2 border-tertiary rounded-xl p-4 shadow-[4px_4px_0px_#1C1917] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 bg-tertiary text-white border-2 border-border-dark rounded-lg flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">auto_awesome</span>
          </div>
          <div>
            <div className="font-display text-sm font-extrabold uppercase text-tertiary">
              Copiloto IA El Valle — Alerta de Rentabilidad Detectada
            </div>
            <p className="font-sans text-xs md:text-sm text-text-primary mt-0.5">
              El alza de la pulpa de res (+16.7% a 56.00 Bs/kg) comprime el margen del Silpancho
              Clásico. Abre el diagnóstico IA para reequilibrar el gramaje y activar el Combo con
              Garapiña sin perder clientes.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsCopilotOpen(true)}
          className="px-4 py-2.5 bg-tertiary hover:bg-tertiary-container text-white border-2 border-border-dark font-display text-xs font-extrabold uppercase shadow-[3px_3px_0px_#1C1917] cursor-pointer whitespace-nowrap shrink-0"
        >
          Abrir Copiloto IA →
        </button>
      </div>
    </div>
  );
};
