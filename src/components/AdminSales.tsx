import React, { useMemo } from 'react';
import { useStore } from '../context/StoreContext';

export const AdminSales: React.FC = () => {
  const { orders, menu } = useStore();

  const summary = useMemo(() => {
    const liveRevenue = orders.reduce((s, o) => s + o.total, 0);
    const cashRevenue = orders
      .filter((o) => o.paymentMethod === 'efectivo')
      .reduce((s, o) => s + o.total, 0);
    const qrRevenue = orders
      .filter((o) => o.paymentMethod === 'qr')
      .reduce((s, o) => s + o.total, 0);
    const menuCatalogTotal = menu.reduce((s, m) => s + m.unitsSoldToday * m.price, 0);

    return { liveRevenue, cashRevenue, qrRevenue, menuCatalogTotal };
  }, [orders, menu]);

  return (
    <div className="p-4 md:p-6 flex flex-col gap-5 max-w-[1540px] mx-auto w-full">
      <div className="bg-surface-card border-2 border-border-dark rounded-xl p-4 shadow-[4px_4px_0px_#1C1917] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-extrabold uppercase text-text-primary">
            Libro de Ventas &amp; Comandas del Turno
          </h1>
          <p className="font-sans text-xs text-text-secondary">
            Conciliación en vivo entre Efectivo, QR Simple y consumo por canal (Salón vs Para Llevar)
          </p>
        </div>
        <div className="px-3 py-1.5 bg-status-success-bg border-2 border-status-success-border text-status-success-text font-metric-num text-sm font-extrabold">
          Acumulado Turno: Bs {summary.menuCatalogTotal.toFixed(2)}
        </div>
      </div>

      {/* Payment Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface-card border-2 border-border-dark rounded-xl p-4 shadow-[4px_4px_0px_#1C1917]">
          <span className="font-display text-xs font-bold uppercase text-text-secondary">
            Comandas Registradas en Cola
          </span>
          <div className="font-metric-num text-2xl font-extrabold text-primary mt-1">
            Bs {summary.liveRevenue.toFixed(2)}
          </div>
          <span className="font-sans text-xs text-text-secondary">
            {orders.length} tickets recientes en sistema
          </span>
        </div>

        <div className="bg-surface-card border-2 border-border-dark rounded-xl p-4 shadow-[4px_4px_0px_#1C1917]">
          <span className="font-display text-xs font-bold uppercase text-text-secondary">
            Cobros en Efectivo
          </span>
          <div className="font-metric-num text-2xl font-extrabold text-text-primary mt-1">
            Bs {summary.cashRevenue.toFixed(2)}
          </div>
          <span className="font-sans text-xs text-text-secondary">Caja física principal</span>
        </div>

        <div className="bg-ai-surface border-2 border-tertiary rounded-xl p-4 shadow-[4px_4px_0px_#1C1917]">
          <span className="font-display text-xs font-bold uppercase text-tertiary">
            Cobros QR Simple Bolivia
          </span>
          <div className="font-metric-num text-2xl font-extrabold text-tertiary mt-1">
            Bs {summary.qrRevenue.toFixed(2)}
          </div>
          <span className="font-sans text-xs text-text-secondary">Transferencia instantánea 0%</span>
        </div>
      </div>

      {/* Orders Ledger Table */}
      <div className="bg-surface-card border-2 border-border-dark rounded-xl shadow-[4px_4px_0px_#1C1917] overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[780px]">
          <thead>
            <tr className="bg-surface-container border-b-2 border-border-dark font-display text-xs uppercase text-text-secondary">
              <th className="p-3">Comanda</th>
              <th className="p-3">Canal / Mesa</th>
              <th className="p-3">Hora</th>
              <th className="p-3">Detalle</th>
              <th className="p-3">Pago</th>
              <th className="p-3">Estado KDS</th>
              <th className="p-3 text-right">Total (Bs)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-container-high text-sm">
            {orders.map((ord) => (
              <tr key={ord.id} className="hover:bg-surface-container-low/60">
                <td className="p-3 font-metric-num font-extrabold">#{ord.id}</td>
                <td className="p-3">
                  <span
                    className={`px-2 py-0.5 border border-border-dark font-display text-[11px] font-bold uppercase ${
                      ord.mode === 'mesa'
                        ? 'bg-tag-dinein-bg text-tag-dinein-text'
                        : 'bg-tag-takeaway-bg text-tag-takeaway-text'
                    }`}
                  >
                    {ord.mode === 'mesa' ? `Mesa ${ord.tableNumber}` : 'Para Llevar'}
                  </span>
                </td>
                <td className="p-3 font-metric-num text-xs">{ord.createdAt}</td>
                <td className="p-3 text-xs font-sans">
                  {ord.items.map((it) => `${it.quantity}× ${it.name}`).join(', ')}
                </td>
                <td className="p-3 font-display text-xs font-bold uppercase">
                  {ord.paymentMethod === 'qr' ? 'QR Simple' : 'Efectivo'}
                </td>
                <td className="p-3 font-display text-xs">
                  {ord.kitchenStatus !== 'none' && (
                    <span className="mr-1 px-1.5 py-0.5 bg-surface-container border border-border-dark">
                      Cocina: {ord.kitchenStatus}
                    </span>
                  )}
                  {ord.barStatus !== 'none' && (
                    <span className="px-1.5 py-0.5 bg-ai-surface border border-tertiary text-tertiary">
                      Barra: {ord.barStatus}
                    </span>
                  )}
                </td>
                <td className="p-3 text-right font-metric-num font-extrabold text-primary">
                  Bs {ord.total.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
