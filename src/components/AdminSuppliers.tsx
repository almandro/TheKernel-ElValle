import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';

export const AdminSuppliers: React.FC = () => {
  const {
    suppliers,
    inventory,
    beefPriceHistory,
    updateIngredientPrice,
    addSupplier,
    setAdminView,
  } = useStore();

  const [selectedInvId, setSelectedInvId] = useState('inv-carne');
  const [newPriceInput, setNewPriceInput] = useState('56.00');
  const [showNewModal, setShowNewModal] = useState(false);

  const [supName, setSupName] = useState('');
  const [supCat, setSupCat] = useState('Carnes & Frescos • Mercado CBBA');
  const [supContact, setSupContact] = useState('');

  const selectedInv = inventory.find((i) => i.id === selectedInvId);

  const handlePriceUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(newPriceInput);
    if (!Number.isNaN(val) && val > 0) {
      updateIngredientPrice(selectedInvId, val, 'Actualización directa proveedor');
    }
  };

  const handleCreateSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim()) return;
    addSupplier({
      name: supName.trim(),
      badge: 'Nuevo',
      badgeColor: 'dinein',
      categoryLabel: supCat,
      contact: supContact || 'Contacto CBBA registrado',
      metricLabel: 'Evaluación Inicial',
      metricValue: '9.5 / 10',
      updatedAtLabel: 'Registrado hoy',
      icon: 'storefront',
      products: [],
    });
    setSupName('');
    setSupContact('');
    setShowNewModal(false);
  };

  // SVG Chart geometry for 6-week beef price history
  const chartW = 520;
  const chartH = 160;
  const minP = 42;
  const maxP = Math.max(60, ...beefPriceHistory.map((p) => p.price + 2));
  const points = beefPriceHistory.map((pt, idx) => {
    const x = 35 + (idx * (chartW - 70)) / Math.max(1, beefPriceHistory.length - 1);
    const y = chartH - 25 - ((pt.price - minP) / (maxP - minP)) * (chartH - 45);
    return { ...pt, x, y };
  });
  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="p-4 md:p-6 flex flex-col gap-5 max-w-[1540px] mx-auto w-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-card border-2 border-border-dark rounded-xl p-4 shadow-[4px_4px_0px_#1C1917]">
        <div>
          <h1 className="font-display text-xl font-extrabold uppercase text-text-primary">
            Directorio de Proveedores &amp; Precios Históricos
          </h1>
          <p className="font-sans text-xs text-text-secondary">
            Monitoreo de variaciones en mercados locales de Cochabamba (La Cancha, Matadero Central,
            Mayoristas)
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewModal(true)}
          className="px-3.5 py-2 bg-primary-container hover:bg-primary text-white border-2 border-border-dark rounded-lg font-display text-xs font-extrabold uppercase shadow-[3px_3px_0px_#1C1917] flex items-center gap-1.5 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">add_business</span>
          <span>+ Registrar Nuevo Proveedor</span>
        </button>
      </div>

      {/* Suppliers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {suppliers.map((sup) => (
          <div
            key={sup.id}
            className={`bg-surface-card border-2 rounded-xl p-4 shadow-[4px_4px_0px_#1C1917] flex flex-col justify-between gap-3 ${
              sup.isHighlighted ? 'border-status-danger-border' : 'border-border-dark'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 bg-surface-container border-2 border-border-dark rounded-lg flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-primary text-[22px]">
                      {sup.icon}
                    </span>
                  </div>
                  <div>
                    <h2 className="font-display text-base font-extrabold text-text-primary">
                      {sup.name}
                    </h2>
                    <div className="font-sans text-xs text-text-secondary">{sup.categoryLabel}</div>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 border font-display text-[10px] font-extrabold uppercase ${
                    sup.badgeColor === 'success'
                      ? 'bg-status-success-bg text-status-success-text border-status-success-border'
                      : sup.badgeColor === 'warning'
                      ? 'bg-status-warning-bg text-status-warning-text border-status-warning-border'
                      : 'bg-tag-dinein-bg text-tag-dinein-text border-tag-dinein-text'
                  }`}
                >
                  {sup.badge}
                </span>
              </div>

              {sup.highlightNote && (
                <div className="mt-2.5 px-2.5 py-1 bg-status-danger-bg border border-status-danger-border text-status-danger-text font-display text-xs font-extrabold uppercase flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px]">warning</span>
                  <span>{sup.highlightNote}</span>
                </div>
              )}

              {sup.products.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  {sup.products.map((prod) => (
                    <div
                      key={prod.inventoryId}
                      className="p-2 bg-surface-container-low border border-border-dark flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-display font-bold text-text-primary">{prod.name}</div>
                        <div className="font-sans text-[11px] text-text-secondary">{prod.note}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-metric-num font-extrabold text-primary">
                          {prod.currentPrice.toFixed(2)} {prod.unitLabel}
                        </div>
                        {prod.currentPrice > prod.previousPrice && (
                          <div className="font-metric-num text-[10px] text-status-danger-text line-through">
                            Antes {prod.previousPrice.toFixed(2)}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2.5 border-t border-surface-container-high flex items-center justify-between text-xs text-text-secondary">
              <span>{sup.contact}</span>
              <span className="font-metric-num font-bold text-text-primary">
                {sup.metricLabel}: {sup.metricValue}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Split: Update Price Form + 6-Week Evolution SVG Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Form (5 cols) */}
        <form
          onSubmit={handlePriceUpdateSubmit}
          className="lg:col-span-5 bg-surface-card border-2 border-border-dark rounded-xl p-4 shadow-[4px_4px_0px_#1C1917] flex flex-col justify-between gap-3"
        >
          <div>
            <h3 className="font-display text-base font-extrabold uppercase text-text-primary border-b-2 border-border-dark pb-2">
              Actualizar Precio de Insumo
            </h3>
            <p className="font-sans text-xs text-text-secondary mt-2">
              Al actualizar un precio aquí, todos los escandallos y márgenes de Costos y Ganancias
              se recalculan automáticamente.
            </p>

            <div className="mt-3 space-y-3">
              <div>
                <label className="block font-display text-xs font-bold uppercase mb-1">
                  Insumo
                </label>
                <select
                  value={selectedInvId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedInvId(id);
                    const found = inventory.find((i) => i.id === id);
                    if (found) setNewPriceInput(found.unitPrice.toFixed(2));
                  }}
                  className="w-full px-3 py-2 bg-surface-canvas border-2 border-border-dark font-sans text-sm font-bold"
                >
                  {inventory.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name} (Actual: {i.unitPrice.toFixed(2)} {i.costUnitLabel})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-display text-xs font-bold uppercase mb-1">
                  Nuevo Precio ({selectedInv?.costUnitLabel ?? 'Bs'})
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={newPriceInput}
                  onChange={(e) => setNewPriceInput(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-canvas border-2 border-border-dark font-metric-num text-base font-extrabold"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="submit"
              className="flex-1 py-2.5 px-3 bg-primary-container hover:bg-primary text-white border-2 border-border-dark font-display text-xs font-extrabold uppercase shadow-[2px_2px_0px_#1C1917] cursor-pointer"
            >
              Guardar y Recalcular Escandallos
            </button>
            <button
              type="button"
              onClick={() => setAdminView('costos')}
              className="py-2.5 px-3 bg-surface-container border-2 border-border-dark font-display text-xs font-bold uppercase cursor-pointer"
            >
              Ver Impacto
            </button>
          </div>
        </form>

        {/* 6-Week SVG Chart (7 cols) */}
        <div className="lg:col-span-7 bg-surface-card border-2 border-border-dark rounded-xl p-4 shadow-[4px_4px_0px_#1C1917] flex flex-col justify-between">
          <div className="flex items-center justify-between border-b-2 border-border-dark pb-2 mb-2">
            <div>
              <h3 className="font-display text-base font-extrabold uppercase text-text-primary">
                Evolución de Precio — Carne de Res (6 Semanas)
              </h3>
              <p className="font-sans text-xs text-text-secondary">
                Histórico semanal Bs/kg (Carnes del Valle vs Alza reciente)
              </p>
            </div>
            <span className="px-2 py-0.5 bg-status-danger-bg border border-status-danger-border text-status-danger-text font-metric-num text-xs font-extrabold">
              Último: {beefPriceHistory[beefPriceHistory.length - 1]?.price.toFixed(2)} Bs/kg
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-44 min-w-[400px]">
              {/* Grid horizontal lines */}
              {[45, 50, 55, 60].map((val) => {
                const y = chartH - 25 - ((val - minP) / (maxP - minP)) * (chartH - 45);
                return (
                  <g key={val}>
                    <line
                      x1="30"
                      y1={y}
                      x2={chartW - 20}
                      y2={y}
                      stroke="#E5E0DC"
                      strokeDasharray="4 4"
                    />
                    <text x="4" y={y + 4} fontSize="10" fill="#57534E" fontFamily="monospace">
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Line */}
              <polyline
                fill="none"
                stroke="#C2410C"
                strokeWidth="3.5"
                points={polylinePoints}
              />

              {/* Points */}
              {points.map((pt) => (
                <g key={pt.week}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="5.5"
                    fill="#FFFFFF"
                    stroke="#1C1917"
                    strokeWidth="2.5"
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 10}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="bold"
                    fill="#1C1917"
                    fontFamily="monospace"
                  >
                    {pt.price.toFixed(1)}
                  </text>
                  <text
                    x={pt.x}
                    y={chartH - 6}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#57534E"
                    fontFamily="sans-serif"
                  >
                    {pt.date}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>
      </div>

      {/* New Supplier Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-border-dark/60">
          <form
            onSubmit={handleCreateSupplier}
            className="w-full max-w-md bg-surface-card border-2 border-border-dark shadow-[8px_8px_0px_#1C1917] p-5 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between border-b-2 border-border-dark pb-2">
              <h3 className="font-display text-base font-extrabold uppercase">
                Registrar Nuevo Proveedor
              </h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="w-7 h-7 border border-border-dark flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
            <div>
              <label className="block font-display text-xs font-bold uppercase mb-1">
                Nombre del Proveedor
              </label>
              <input
                type="text"
                required
                value={supName}
                onChange={(e) => setSupName(e.target.value)}
                placeholder="Ej: Frigorífico Tupiza"
                className="w-full px-3 py-2 bg-surface-canvas border-2 border-border-dark text-sm"
              />
            </div>
            <div>
              <label className="block font-display text-xs font-bold uppercase mb-1">
                Rubro / Ubicación
              </label>
              <input
                type="text"
                value={supCat}
                onChange={(e) => setSupCat(e.target.value)}
                className="w-full px-3 py-2 bg-surface-canvas border-2 border-border-dark text-sm"
              />
            </div>
            <div>
              <label className="block font-display text-xs font-bold uppercase mb-1">
                Teléfono / Caseta
              </label>
              <input
                type="text"
                value={supContact}
                onChange={(e) => setSupContact(e.target.value)}
                placeholder="Ej: Cel. 76543210 • Mercado Central"
                className="w-full px-3 py-2 bg-surface-canvas border-2 border-border-dark text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2 border-2 border-border-dark bg-surface-container font-display text-xs font-bold uppercase cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 border-2 border-border-dark bg-primary-container text-white font-display text-xs font-extrabold uppercase shadow-[2px_2px_0px_#1C1917] cursor-pointer"
              >
                Guardar Proveedor
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
