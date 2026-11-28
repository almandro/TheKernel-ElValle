import React, { useMemo, useState } from 'react';
import { getStockPct, getStockStatus, useStore } from '../context/StoreContext';
import type { InventoryCategory, InventoryItem, StockStatus } from '../types/elValle';

export const AdminInventory: React.FC = () => {
  const { inventory, adjustInventoryStock, setAdminView, pushToast } = useStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | StockStatus>('todos');
  const [categoryFilter, setCategoryFilter] = useState<'todas' | InventoryCategory>('todas');

  const [adjustTarget, setAdjustTarget] = useState<InventoryItem | null>(null);
  const [adjustDelta, setAdjustDelta] = useState<string>('1000');
  const [adjustReason, setAdjustReason] = useState<string>('Compra directa mercado');
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualInvId, setManualInvId] = useState(inventory[0]?.id ?? 'inv-carne');

  const counts = useMemo(
    () => ({
      total: inventory.length,
      critico: inventory.filter((i) => getStockStatus(i) === 'critico').length,
      bajo: inventory.filter((i) => getStockStatus(i) === 'bajo').length,
      correcto: inventory.filter((i) => getStockStatus(i) === 'correcto').length,
    }),
    [inventory]
  );

  const filtered = useMemo(() => {
    return inventory.filter((item) => {
      const st = getStockStatus(item);
      const matchStatus = statusFilter === 'todos' || st === statusFilter;
      const matchCat = categoryFilter === 'todas' || item.category === categoryFilter;
      const q = search.trim().toLowerCase();
      const matchQ =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q);
      return matchStatus && matchCat && matchQ;
    });
  }, [inventory, statusFilter, categoryFilter, search]);

  const handleApplyAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const val = Number(adjustDelta);
    if (Number.isNaN(val) || val === 0) return;
    adjustInventoryStock(adjustTarget.id, val, adjustReason);
    setAdjustTarget(null);
  };

  const handleApplyManual = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(adjustDelta);
    if (Number.isNaN(val) || val === 0) return;
    adjustInventoryStock(manualInvId, val, adjustReason);
    setShowManualModal(false);
  };

  const handleExportKardex = () => {
    const rows = [
      ['SKU', 'Insumo', 'Categoría', 'Stock', 'Unidad', 'Mínimo', 'Costo Unitario', 'Último Mov.'],
      ...inventory.map((i) => [
        i.sku,
        i.name,
        i.category,
        String(i.stock),
        i.unit,
        String(i.minStock),
        `${i.unitPrice} ${i.costUnitLabel}`,
        `${i.lastMovementAmount} (${i.lastMovementSource})`,
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kardex_el_valle.csv';
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Kárdex Exportado', 'Archivo CSV de inventario descargado.', 'success');
  };

  return (
    <div className="p-4 md:p-6 flex flex-col gap-5 max-w-[1540px] mx-auto w-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-card border-2 border-border-dark rounded-xl p-4 shadow-[4px_4px_0px_#1C1917]">
        <div>
          <h1 className="font-display text-xl font-extrabold uppercase text-text-primary">
            Inventario Inteligente &amp; Kárdex en Vivo
          </h1>
          <p className="font-sans text-xs text-text-secondary">
            Descuento automático por receta al emitir comandas en el POS • 12 insumos controlados
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportKardex}
            className="px-3 py-2 bg-surface-card hover:bg-surface-container border-2 border-border-dark rounded-lg font-display text-xs font-extrabold uppercase shadow-[2px_2px_0px_#1C1917] flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">file_download</span>
            <span>Exportar Kárdex</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAdjustDelta('2000');
              setAdjustReason('Ingreso compra manual');
              setShowManualModal(true);
            }}
            className="px-3.5 py-2 bg-primary-container hover:bg-primary text-white border-2 border-border-dark rounded-lg font-display text-xs font-extrabold uppercase shadow-[3px_3px_0px_#1C1917] flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">add_box</span>
            <span>+ Registrar Ingreso / Ajuste</span>
          </button>
        </div>
      </div>

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface-card border-2 border-border-dark rounded-xl p-4 shadow-[4px_4px_0px_#1C1917] flex items-center justify-between">
          <div>
            <span className="font-display text-xs font-bold uppercase text-text-secondary">
              Total Insumos Controlados
            </span>
            <div className="font-metric-num text-3xl font-extrabold text-text-primary mt-1">
              {counts.total}
            </div>
          </div>
          <div className="w-11 h-11 bg-surface-container border-2 border-border-dark rounded-lg flex items-center justify-center">
            <span className="material-symbols-outlined text-primary text-[24px]">inventory_2</span>
          </div>
        </div>

        <div className="bg-status-danger-bg border-2 border-status-danger-border rounded-xl p-4 shadow-[4px_4px_0px_#1C1917] flex items-center justify-between">
          <div>
            <span className="font-display text-xs font-bold uppercase text-status-danger-text">
              Stock Crítico / Bajo
            </span>
            <div className="font-metric-num text-3xl font-extrabold text-status-danger-text mt-1">
              {counts.critico + counts.bajo}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAdminView('compras')}
            className="px-3 py-1.5 bg-white border-2 border-status-danger-border text-status-danger-text font-display text-xs font-extrabold uppercase rounded-lg cursor-pointer"
          >
            Comprar IA →
          </button>
        </div>

        <div className="bg-status-success-bg border-2 border-status-success-border rounded-xl p-4 shadow-[4px_4px_0px_#1C1917] flex items-center justify-between">
          <div>
            <span className="font-display text-xs font-bold uppercase text-status-success-text">
              Insumos Saludables
            </span>
            <div className="font-metric-num text-3xl font-extrabold text-status-success-text mt-1">
              {counts.correcto}
            </div>
          </div>
          <div className="w-11 h-11 bg-white border-2 border-status-success-border rounded-lg flex items-center justify-center">
            <span className="material-symbols-outlined text-status-success-text text-[24px]">
              check_circle
            </span>
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-surface-card border-2 border-border-dark rounded-xl p-3 shadow-[4px_4px_0px_#1C1917] flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar insumo o SKU (Ej: Carne, INS-CR-002)..."
            className="w-full min-h-10 pl-9 pr-4 bg-surface-canvas border-2 border-border-dark text-sm focus:outline-none"
          />
          <span className="material-symbols-outlined absolute left-2.5 top-2 text-text-secondary text-[20px]">
            search
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['todos', 'critico', 'bajo', 'correcto'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 border-2 border-border-dark font-display text-xs font-bold uppercase cursor-pointer ${
                statusFilter === st
                  ? 'bg-border-dark text-white'
                  : 'bg-surface-container text-text-primary hover:bg-surface-container-high'
              }`}
            >
              {st === 'todos'
                ? `Todos (${counts.total})`
                : st === 'critico'
                ? `Crítico (${counts.critico})`
                : st === 'bajo'
                ? `Bajo (${counts.bajo})`
                : `Correcto (${counts.correcto})`}
            </button>
          ))}

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'todas' | InventoryCategory)}
            className="px-3 py-1.5 bg-surface-canvas border-2 border-border-dark font-display text-xs font-bold uppercase focus:outline-none cursor-pointer"
          >
            <option value="todas">Todas las categorías</option>
            <option value="carnes">Carnes y Huevos</option>
            <option value="verduras">Verduras y Frutas</option>
            <option value="abarrotes">Abarrotes</option>
            <option value="barra">Barra y Bebidas</option>
            <option value="descartables">Descartables</option>
          </select>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-surface-card border-2 border-border-dark rounded-xl shadow-[4px_4px_0px_#1C1917] overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[900px]">
          <thead>
            <tr className="bg-surface-container border-b-2 border-border-dark font-display text-xs uppercase text-text-secondary">
              <th className="p-3">Insumo / SKU</th>
              <th className="p-3">Stock Actual</th>
              <th className="p-3">Nivel</th>
              <th className="p-3">Costo Unit.</th>
              <th className="p-3">Último Movimiento</th>
              <th className="p-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-container-high text-sm">
            {filtered.map((item) => {
              const status = getStockStatus(item);
              const pct = getStockPct(item);
              return (
                <tr key={item.id} className="hover:bg-surface-container-low/60">
                  <td className="p-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 bg-surface-container border-2 border-border-dark rounded-lg flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[18px] text-primary">
                          {item.icon}
                        </span>
                      </div>
                      <div>
                        <div className="font-display text-sm font-extrabold text-text-primary">
                          {item.name}
                        </div>
                        <div className="font-metric-num text-[11px] text-text-secondary">
                          {item.sku} • {item.subtitle}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="font-metric-num text-sm font-extrabold text-text-primary">
                      {item.stock.toLocaleString('es-BO')} {item.unit}
                    </div>
                    <div className="font-sans text-[11px] text-text-secondary">
                      Mín: {item.minStock.toLocaleString('es-BO')} {item.unit}
                    </div>
                  </td>
                  <td className="p-3 w-44">
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-display font-extrabold uppercase border ${
                          status === 'critico'
                            ? 'bg-status-danger-bg text-status-danger-text border-status-danger-border'
                            : status === 'bajo'
                            ? 'bg-status-warning-bg text-status-warning-text border-status-warning-border'
                            : 'bg-status-success-bg text-status-success-text border-status-success-border'
                        }`}
                      >
                        {status}
                      </span>
                      <span className="font-metric-num text-xs font-bold">{pct}%</span>
                    </div>
                    <div className="w-full h-2 bg-surface-container border border-border-dark overflow-hidden">
                      <div
                        className={`h-full ${
                          status === 'critico'
                            ? 'bg-status-danger-text'
                            : status === 'bajo'
                            ? 'bg-status-warning-border'
                            : 'bg-status-success-text'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </td>
                  <td className="p-3 font-metric-num text-xs font-bold text-text-primary">
                    {item.unitPrice.toFixed(2)} {item.costUnitLabel}
                  </td>
                  <td className="p-3">
                    <div className="font-metric-num text-xs font-bold text-text-primary">
                      {item.lastMovementAmount}
                    </div>
                    <div className="font-sans text-[11px] text-text-secondary">
                      {item.lastMovementSource} • {item.lastMovementTime}
                    </div>
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {status !== 'correcto' && (
                        <button
                          type="button"
                          onClick={() => setAdminView('compras')}
                          className="px-2.5 py-1 bg-tertiary text-white border border-border-dark font-display text-[11px] font-bold uppercase cursor-pointer"
                        >
                          Comprar IA
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setAdjustTarget(item);
                          setAdjustDelta(item.unit === 'unid' ? '24' : '2000');
                          setAdjustReason('Ajuste manual Kárdex');
                        }}
                        className="px-2.5 py-1 bg-surface-card hover:bg-surface-container border-2 border-border-dark font-display text-[11px] font-extrabold uppercase cursor-pointer"
                      >
                        Ajustar
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Adjust Single Item Modal */}
      {adjustTarget && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-border-dark/60">
          <form
            onSubmit={handleApplyAdjust}
            className="w-full max-w-md bg-surface-card border-2 border-border-dark shadow-[8px_8px_0px_#1C1917] p-5 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between border-b-2 border-border-dark pb-2">
              <h3 className="font-display text-base font-extrabold uppercase">
                Ajustar Stock: {adjustTarget.name}
              </h3>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="w-7 h-7 border border-border-dark flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
            <p className="font-sans text-xs text-text-secondary">
              Stock actual: <strong>{adjustTarget.stock} {adjustTarget.unit}</strong>. Usa números
              positivos para ingresos o negativos para mermas.
            </p>
            <div>
              <label className="block font-display text-xs font-bold uppercase mb-1">
                Variación ({adjustTarget.unit})
              </label>
              <input
                type="number"
                value={adjustDelta}
                onChange={(e) => setAdjustDelta(e.target.value)}
                className="w-full px-3 py-2 bg-surface-canvas border-2 border-border-dark font-metric-num text-sm font-bold"
              />
            </div>
            <div>
              <label className="block font-display text-xs font-bold uppercase mb-1">
                Motivo del Movimiento
              </label>
              <input
                type="text"
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                className="w-full px-3 py-2 bg-surface-canvas border-2 border-border-dark text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="px-4 py-2 border-2 border-border-dark bg-surface-container font-display text-xs font-bold uppercase cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 border-2 border-border-dark bg-primary-container text-white font-display text-xs font-extrabold uppercase shadow-[2px_2px_0px_#1C1917] cursor-pointer"
              >
                Guardar Movimiento
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Register Manual Entry Modal */}
      {showManualModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-border-dark/60">
          <form
            onSubmit={handleApplyManual}
            className="w-full max-w-md bg-surface-card border-2 border-border-dark shadow-[8px_8px_0px_#1C1917] p-5 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between border-b-2 border-border-dark pb-2">
              <h3 className="font-display text-base font-extrabold uppercase">
                Registrar Ingreso / Ajuste Manual
              </h3>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="w-7 h-7 border border-border-dark flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
            <div>
              <label className="block font-display text-xs font-bold uppercase mb-1">Insumo</label>
              <select
                value={manualInvId}
                onChange={(e) => setManualInvId(e.target.value)}
                className="w-full px-3 py-2 bg-surface-canvas border-2 border-border-dark text-sm font-bold"
              >
                {inventory.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({i.stock} {i.unit})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-display text-xs font-bold uppercase mb-1">
                Cantidad (+ ingreso / - merma)
              </label>
              <input
                type="number"
                value={adjustDelta}
                onChange={(e) => setAdjustDelta(e.target.value)}
                className="w-full px-3 py-2 bg-surface-canvas border-2 border-border-dark font-metric-num text-sm font-bold"
              />
            </div>
            <div>
              <label className="block font-display text-xs font-bold uppercase mb-1">Motivo</label>
              <input
                type="text"
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                className="w-full px-3 py-2 bg-surface-canvas border-2 border-border-dark text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="px-4 py-2 border-2 border-border-dark bg-surface-container font-display text-xs font-bold uppercase cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 border-2 border-border-dark bg-primary-container text-white font-display text-xs font-extrabold uppercase shadow-[2px_2px_0px_#1C1917] cursor-pointer"
              >
                Registrar en Kárdex
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
