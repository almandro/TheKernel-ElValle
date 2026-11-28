import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import type { SmartPurchaseSuggestion } from '../types/elValle';

export const AdminSmartPurchasing: React.FC = () => {
  const {
    suggestions,
    approvePurchaseSuggestion,
    approveAllSuggestions,
    rejectSuggestion,
    pushToast,
  } = useStore();

  const [showParamsModal, setShowParamsModal] = useState(false);
  const [coverageHours, setCoverageHours] = useState('48');
  const [wasteTolerance, setWasteTolerance] = useState('5');

  const [editTarget, setEditTarget] = useState<SmartPurchaseSuggestion | null>(null);
  const [editQty, setEditQty] = useState('4');
  const [editSupplier, setEditSupplier] = useState('');

  const pendingCount = suggestions.filter((s) => s.status === 'pendiente').length;
  const totalSavings = suggestions.reduce((s, x) => s + x.ai.savingsBs, 0);

  const handleOpenEdit = (sug: SmartPurchaseSuggestion) => {
    setEditTarget(sug);
    setEditQty(String(sug.ai.quantityNumber));
    setEditSupplier(sug.ai.supplierName);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    const qty = Number(editQty);
    if (Number.isNaN(qty) || qty <= 0) return;
    approvePurchaseSuggestion(editTarget.id, qty, editSupplier);
    setEditTarget(null);
  };

  return (
    <div className="p-4 md:p-6 flex flex-col gap-5 max-w-[1540px] mx-auto w-full">
      {/* AI Financial Savings Banner */}
      <div className="bg-ai-surface border-2 border-tertiary rounded-xl p-4 shadow-[4px_4px_0px_#1C1917] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 bg-tertiary text-white border-2 border-border-dark rounded-lg flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">smart_toy</span>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-lg md:text-xl font-extrabold uppercase text-tertiary">
                Compras Inteligentes (IA Predictiva)
              </h1>
              <span className="px-2 py-0.5 bg-status-success-bg border border-status-success-border text-status-success-text font-metric-num text-xs font-extrabold">
                Ahorro Proyectado Hoy: Bs {totalSavings.toFixed(2)}
              </span>
            </div>
            <p className="font-sans text-xs text-text-primary mt-0.5">
              Compara reglas tradicionales estáticas vs órdenes optimizadas según rotación horaria
              en Cochabamba, merma por temperatura y proveedores alternativos.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowParamsModal(true)}
            className="px-3 py-2 bg-white hover:bg-surface-container border-2 border-border-dark font-display text-xs font-bold uppercase shadow-[2px_2px_0px_#1C1917] cursor-pointer"
          >
            Configurar Parámetros IA
          </button>
          <button
            type="button"
            disabled={pendingCount === 0}
            onClick={approveAllSuggestions}
            className="px-3.5 py-2 bg-tertiary hover:bg-tertiary-container disabled:opacity-40 text-white border-2 border-border-dark font-display text-xs font-extrabold uppercase shadow-[3px_3px_0px_#1C1917] cursor-pointer"
          >
            Aprobar Todas ({pendingCount})
          </button>
        </div>
      </div>

      {/* Smart Purchase Cards */}
      <div className="flex flex-col gap-6">
        {suggestions.map((sug) => {
          const isApproved = sug.status === 'aprobada';
          const isRejected = sug.status === 'rechazada';
          return (
            <section
              key={sug.id}
              className="bg-surface-card border-2 border-border-dark rounded-xl p-4 md:p-5 shadow-[4px_4px_0px_#1C1917] flex flex-col gap-4"
            >
              {/* Item Title & Status */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-border-dark pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-primary-fixed border-2 border-border-dark rounded-lg flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-primary text-[24px]">
                      {sug.icon}
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-lg font-extrabold uppercase text-text-primary">
                        {sug.title}
                      </h2>
                      <span className="font-metric-num text-xs bg-surface-container px-1.5 py-0.5 border border-border-dark">
                        {sug.sku}
                      </span>
                    </div>
                    <p className="font-sans text-xs text-text-secondary">
                      {sug.subtitle} • {sug.dailyUsageText}
                    </p>
                  </div>
                </div>

                <span
                  className={`px-3 py-1 border-2 font-display text-xs font-extrabold uppercase ${
                    isApproved
                      ? 'bg-status-success-bg text-status-success-text border-status-success-border'
                      : isRejected
                      ? 'bg-surface-container text-text-secondary border-border-dark'
                      : 'bg-status-danger-bg text-status-danger-text border-status-danger-border'
                  }`}
                >
                  {isApproved
                    ? 'Orden Emitida & Kárdex Reabastecido'
                    : isRejected
                    ? 'Sugerencia Rechazada'
                    : 'Pendiente de Aprobación'}
                </span>
              </div>

              {/* Risk & Velocity Strip */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 bg-status-danger-bg border border-status-danger-border text-status-danger-text font-display font-bold flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">warning</span>
                  <span>{sug.criticalBanner}</span>
                </div>
                <div className="p-2.5 bg-surface-container-low border border-border-dark text-text-primary font-display font-bold flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-primary">speed</span>
                  <span>{sug.velocityBanner}</span>
                </div>
              </div>

              {/* Side-by-side: Traditional vs AI */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Traditional Card */}
                <div className="p-4 bg-surface-container-low border-2 border-border-dark flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-display text-xs font-extrabold uppercase text-text-secondary">
                        Regla Tradicional (Estática)
                      </span>
                      <span className="px-2 py-0.5 bg-surface-container border border-border-dark font-display text-[10px] font-bold">
                        {sug.traditional.subtitle}
                      </span>
                    </div>
                    <p className="font-sans text-xs text-text-secondary mb-3">
                      {sug.traditional.strategy}
                    </p>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-text-secondary">Cantidad fija:</span>
                        <span className="font-metric-num font-bold">
                          {sug.traditional.quantityLabel}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-text-secondary">Proveedor habitual:</span>
                        <span className="font-bold">{sug.traditional.supplierLabel}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-text-secondary">Riesgo operativo:</span>
                        <span className="font-bold text-status-danger-text">
                          {sug.traditional.frequencyLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="pt-2.5 border-t-2 border-border-dark flex items-center justify-between">
                    <span className="font-display text-xs font-bold uppercase text-text-secondary">
                      Desembolso Estático
                    </span>
                    <span className="font-metric-num text-xl font-extrabold text-text-primary">
                      Bs {sug.traditional.totalCost.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* AI Recommendation Card */}
                <div className="p-4 bg-ai-surface border-2 border-tertiary shadow-[3px_3px_0px_#1C1917] flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-display text-xs font-extrabold uppercase text-tertiary flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
                        Recomendación IA El Valle
                      </span>
                      <span className="px-2 py-0.5 bg-tertiary text-white font-display text-[10px] font-extrabold uppercase">
                        {sug.ai.efficiencyTag}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-text-secondary">Cantidad óptima:</span>
                        <span className="font-metric-num font-extrabold text-tertiary">
                          {sug.ai.quantityNumber} {sug.ai.quantityUnit}{' '}
                          <span className="font-sans font-normal text-text-secondary">
                            {sug.ai.quantityNote}
                          </span>
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-text-secondary">Proveedor sugerido:</span>
                        <span className="font-bold text-text-primary">
                          {sug.ai.supplierName} ({sug.ai.supplierUnitPriceLabel})
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-text-secondary">Ventana de entrega:</span>
                        <span className="font-bold text-status-success-text">
                          {sug.ai.deliveryWindow}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t-2 border-tertiary/30 flex items-center justify-between">
                    <div>
                      <span className="block font-display text-[10px] font-bold uppercase text-tertiary">
                        Ahorro Neto Inmediato
                      </span>
                      <span className="font-metric-num text-xs font-extrabold text-status-success-text">
                        −Bs {sug.ai.savingsBs.toFixed(2)} ({sug.ai.savingsPct.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block font-display text-[10px] font-bold uppercase text-text-secondary">
                        Total Orden IA
                      </span>
                      <span className="font-metric-num text-2xl font-extrabold text-tertiary">
                        Bs {sug.ai.totalCost.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Reasoning Factors */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {sug.reasons.map((r, i) => (
                  <div
                    key={i}
                    className="p-2.5 bg-surface-canvas border border-border-dark text-xs"
                  >
                    <div className="font-display font-extrabold text-text-primary uppercase mb-0.5">
                      {r.title}
                    </div>
                    <p className="font-sans text-text-secondary leading-snug">{r.body}</p>
                  </div>
                ))}
              </div>

              {/* Action Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-surface-container-high">
                <p className="font-sans text-xs font-bold text-status-success-text">
                  {sug.benefitSummary}
                </p>
                {!isApproved && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => rejectSuggestion(sug.id)}
                      className="px-3 py-2 bg-surface-container hover:bg-surface-container-high border-2 border-border-dark font-display text-xs font-bold uppercase cursor-pointer"
                    >
                      Mantener Regla Tradicional
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(sug)}
                      className="px-3 py-2 bg-white hover:bg-surface-container border-2 border-border-dark font-display text-xs font-bold uppercase cursor-pointer"
                    >
                      Editar Cantidad / Proveedor
                    </button>
                    <button
                      type="button"
                      onClick={() => approvePurchaseSuggestion(sug.id)}
                      className="px-4 py-2 bg-tertiary hover:bg-tertiary-container text-white border-2 border-border-dark font-display text-xs font-extrabold uppercase shadow-[3px_3px_0px_#1C1917] cursor-pointer"
                    >
                      ✔ Aprobar Compra IA y Reabastecer
                    </button>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Configure AI Params Modal */}
      {showParamsModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-border-dark/60">
          <div className="w-full max-w-md bg-surface-card border-2 border-border-dark shadow-[8px_8px_0px_#1C1917] p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between border-b-2 border-border-dark pb-2">
              <h3 className="font-display text-base font-extrabold uppercase">
                Parámetros del Motor de Compras IA
              </h3>
              <button
                type="button"
                onClick={() => setShowParamsModal(false)}
                className="w-7 h-7 border border-border-dark flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
            <div>
              <label className="block font-display text-xs font-bold uppercase mb-1">
                Horizonte de Cobertura (horas)
              </label>
              <input
                type="number"
                value={coverageHours}
                onChange={(e) => setCoverageHours(e.target.value)}
                className="w-full px-3 py-2 bg-surface-canvas border-2 border-border-dark font-metric-num text-sm font-bold"
              />
            </div>
            <div>
              <label className="block font-display text-xs font-bold uppercase mb-1">
                Tolerancia Máxima de Merma (%)
              </label>
              <input
                type="number"
                value={wasteTolerance}
                onChange={(e) => setWasteTolerance(e.target.value)}
                className="w-full px-3 py-2 bg-surface-canvas border-2 border-border-dark font-metric-num text-sm font-bold"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowParamsModal(false);
                  pushToast(
                    'Parámetros Actualizados',
                    `Cobertura calibrada a ${coverageHours}h y merma máx ${wasteTolerance}%.`,
                    'info'
                  );
                }}
                className="px-4 py-2 bg-tertiary text-white border-2 border-border-dark font-display text-xs font-extrabold uppercase shadow-[2px_2px_0px_#1C1917] cursor-pointer"
              >
                Aplicar Parámetros
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Quantity / Supplier Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-border-dark/60">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md bg-surface-card border-2 border-border-dark shadow-[8px_8px_0px_#1C1917] p-5 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between border-b-2 border-border-dark pb-2">
              <h3 className="font-display text-base font-extrabold uppercase">
                Personalizar Orden: {editTarget.title}
              </h3>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="w-7 h-7 border border-border-dark flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
            <div>
              <label className="block font-display text-xs font-bold uppercase mb-1">
                Cantidad ({editTarget.ai.quantityUnit})
              </label>
              <input
                type="number"
                step="0.5"
                value={editQty}
                onChange={(e) => setEditQty(e.target.value)}
                className="w-full px-3 py-2 bg-surface-canvas border-2 border-border-dark font-metric-num text-sm font-bold"
              />
            </div>
            <div>
              <label className="block font-display text-xs font-bold uppercase mb-1">
                Proveedor Seleccionado
              </label>
              <input
                type="text"
                value={editSupplier}
                onChange={(e) => setEditSupplier(e.target.value)}
                className="w-full px-3 py-2 bg-surface-canvas border-2 border-border-dark text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="px-4 py-2 border-2 border-border-dark bg-surface-container font-display text-xs font-bold uppercase cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 border-2 border-border-dark bg-tertiary text-white font-display text-xs font-extrabold uppercase shadow-[2px_2px_0px_#1C1917] cursor-pointer"
              >
                Confirmar y Reabastecer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
