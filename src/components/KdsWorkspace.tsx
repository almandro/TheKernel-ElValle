import React, { useMemo, useState } from 'react';
import { getStockStatus, useStore } from '../context/StoreContext';
import type { Order, StationType, TicketStage } from '../types/elValle';

export const KdsWorkspace: React.FC = () => {
  const {
    kdsView,
    setKdsView,
    orders,
    inventory,
    advanceStationStage,
    setActiveModule,
    setAdminView,
    pushToast,
  } = useStore();

  const [showBarraDrawer, setShowBarraDrawer] = useState(false);

  const beefItem = inventory.find((i) => i.id === 'inv-carne');
  const orangeItem = inventory.find((i) => i.id === 'inv-naranja');

  const getStationItems = (order: Order, station: StationType) =>
    order.items.filter((i) => i.station === station);

  const kitchenOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.kitchenStatus !== 'none' &&
          o.kitchenStatus !== 'entregado' &&
          getStationItems(o, 'cocina').length > 0
      ),
    [orders]
  );

  const barOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.barStatus !== 'none' &&
          o.barStatus !== 'entregado' &&
          getStationItems(o, 'barra').length > 0
      ),
    [orders]
  );

  const dispatchedOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          (o.kitchenStatus === 'entregado' || o.kitchenStatus === 'none') &&
          (o.barStatus === 'entregado' || o.barStatus === 'none')
      ),
    [orders]
  );

  const handleAdvance = (
    orderId: number,
    station: StationType,
    nextStage: TicketStage,
    label: string
  ) => {
    advanceStationStage(orderId, station, nextStage);
    pushToast(
      `Comanda #${orderId} (${station === 'cocina' ? 'Cocina' : 'Barra'})`,
      `Estado actualizado a: ${label}`,
      nextStage === 'entregado' ? 'success' : 'info'
    );
  };

  const renderKanbanBoard = (station: StationType) => {
    const isKitchen = station === 'cocina';
    const stationOrders = isKitchen ? kitchenOrders : barOrders;

    const colPendiente = stationOrders.filter((o) =>
      isKitchen ? o.kitchenStatus === 'pendiente' : o.barStatus === 'pendiente'
    );
    const colPrep = stationOrders.filter((o) =>
      isKitchen ? o.kitchenStatus === 'preparacion' : o.barStatus === 'preparacion'
    );
    const colListo = stationOrders.filter((o) =>
      isKitchen ? o.kitchenStatus === 'listo' : o.barStatus === 'listo'
    );

    const totalPendingUnits = stationOrders.reduce((sum, ord) => {
      const status = isKitchen ? ord.kitchenStatus : ord.barStatus;
      if (status === 'listo') return sum;
      return (
        sum +
        getStationItems(ord, station).reduce((itemSum, item) => itemSum + item.quantity, 0)
      );
    }, 0);

    const alertStock = isKitchen ? beefItem : orangeItem;
    const alertStatus = alertStock ? getStockStatus(alertStock) : 'correcto';

    const renderCard = (order: Order, stage: TicketStage) => {
      const items = getStationItems(order, station);
      const isDineIn = order.mode === 'mesa';

      return (
        <article
          key={`${station}-${order.id}`}
          className={`flex flex-col bg-surface-card border-2 border-border-dark rounded-xl shadow-[4px_4px_0px_#1C1917] overflow-hidden ${
            stage === 'preparacion'
              ? isKitchen
                ? 'ring-2 ring-primary'
                : 'ring-2 ring-tertiary'
              : stage === 'listo'
              ? 'ring-2 ring-status-success-border'
              : ''
          }`}
        >
          {/* Card Header */}
          <div
            className={`p-2.5 flex items-center justify-between border-b-2 border-border-dark ${
              stage === 'preparacion' && !isDineIn
                ? 'bg-tag-takeaway-bg'
                : stage === 'listo'
                ? 'bg-status-success-bg'
                : 'bg-surface-container'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <span className="font-display text-base font-extrabold text-text-primary">
                #{order.id}
              </span>
              <span
                className={`font-display text-xs px-2 py-0.5 rounded-lg border border-border-dark uppercase font-extrabold flex items-center gap-1 ${
                  isDineIn
                    ? 'bg-tag-dinein-bg text-tag-dinein-text'
                    : 'bg-primary text-on-primary'
                }`}
              >
                {!isDineIn && (
                  <span className="material-symbols-outlined text-[14px]">takeout_dining</span>
                )}
                {isDineIn ? `Mesa ${order.tableNumber}` : 'Para Llevar'}
              </span>
            </div>

            <div className="flex items-center gap-1 bg-surface-card px-2 py-1 rounded-lg border border-border-dark">
              <span className="material-symbols-outlined text-[15px] text-status-warning-text">
                schedule
              </span>
              <span className="font-metric-num text-xs font-bold text-text-primary">
                {order.createdAt}
              </span>
              <span className="text-text-secondary font-bold text-xs">•</span>
              <span className="font-metric-num text-xs font-bold text-status-danger-text">
                {order.elapsedMinutes}m
              </span>
            </div>
          </div>

          {/* Card Body */}
          <div className="p-3.5 flex flex-col gap-3">
            {!isDineIn && (
              <div className="bg-surface-container-high border-2 border-border-dark px-2.5 py-1 rounded-lg flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[17px]">
                  inventory_2
                </span>
                <span className="font-display text-[11px] uppercase font-extrabold text-text-primary">
                  {isKitchen
                    ? 'Empaque Desechable Térmico Requerido'
                    : 'Vasos Sellados con Tapa + Bombilla'}
                </span>
              </div>
            )}

            <div className="flex flex-col gap-2.5">
              {items.map((item, idx) => (
                <div
                  key={`${order.id}-${item.menuItemId}-${idx}`}
                  className="flex flex-col gap-1.5 border-b border-surface-container-high last:border-b-0 pb-2 last:pb-0"
                >
                  <span className="font-display text-lg font-extrabold text-text-primary leading-tight">
                    {item.quantity} × {item.name}
                  </span>
                  <span className="font-sans text-xs text-text-secondary">
                    {item.description}
                  </span>
                  {item.note && (
                    <div className="bg-status-warning-bg border-2 border-status-warning-border rounded-lg p-2 flex items-start gap-1.5">
                      <span className="material-symbols-outlined text-status-warning-text text-[18px] shrink-0 mt-0.5">
                        priority_high
                      </span>
                      <span className="font-display text-xs font-bold text-text-primary">
                        {item.note}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Action Button */}
            {stage === 'pendiente' && (
              <button
                type="button"
                onClick={() =>
                  handleAdvance(order.id, station, 'preparacion', 'En Preparación')
                }
                className="w-full min-h-11 py-2.5 px-3 bg-border-dark hover:bg-stone-800 text-surface-canvas font-display text-xs font-extrabold rounded-xl border-2 border-border-dark shadow-[3px_3px_0px_#c2410c] active:translate-x-0.5 active:translate-y-0.5 flex items-center justify-center gap-1.5 transition-all cursor-pointer uppercase"
              >
                <span className="material-symbols-outlined text-[20px] text-secondary-container">
                  play_arrow
                </span>
                <span>Iniciar Preparación ▶</span>
              </button>
            )}

            {stage === 'preparacion' && (
              <button
                type="button"
                onClick={() => handleAdvance(order.id, station, 'listo', 'Listo')}
                className={`w-full min-h-11 py-2.5 px-3 text-white font-display text-xs font-extrabold rounded-xl border-2 border-border-dark shadow-[3px_3px_0px_#1C1917] active:translate-x-0.5 active:translate-y-0.5 flex items-center justify-center gap-1.5 transition-all cursor-pointer uppercase ${
                  isKitchen
                    ? 'bg-primary-container hover:bg-primary'
                    : 'bg-tertiary hover:bg-tertiary-container'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]">task_alt</span>
                <span>Marcar como Listo ✔</span>
              </button>
            )}

            {stage === 'listo' && (
              <button
                type="button"
                onClick={() => handleAdvance(order.id, station, 'entregado', 'Entregado')}
                className="w-full min-h-11 py-2.5 px-3 bg-status-success-bg hover:bg-green-200 text-status-success-text font-display text-xs font-extrabold rounded-xl border-2 border-status-success-border shadow-[3px_3px_0px_#1C1917] active:translate-x-0.5 active:translate-y-0.5 flex items-center justify-center gap-1.5 transition-all cursor-pointer uppercase"
              >
                <span className="material-symbols-outlined text-[20px]">room_service</span>
                <span>Entregado al Mesero</span>
              </button>
            )}
          </div>
        </article>
      );
    };

    return (
      <div className="flex flex-col w-full p-4 md:p-6 gap-5 select-none max-w-[1600px] mx-auto">
        {/* Station Banner & Telemetry */}
        <header className="flex flex-col gap-4 bg-surface-card border-2 border-border-dark p-4 rounded-xl shadow-[4px_4px_0px_#1C1917]">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-border-dark">
            <div className="flex flex-wrap items-center gap-2">
              <div
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border-2 border-border-dark shadow-[2px_2px_0px_#1C1917] ${
                  isKitchen
                    ? 'bg-primary-container text-on-primary'
                    : 'bg-tertiary text-on-tertiary'
                }`}
              >
                <span className="material-symbols-outlined text-[22px]">
                  {isKitchen ? 'soup_kitchen' : 'local_bar'}
                </span>
                <span className="font-display text-base md:text-lg font-extrabold uppercase tracking-tight">
                  {isKitchen ? 'Estación Cocina — Comandas' : 'Estación Barra — Comandas'}
                </span>
              </div>

              <span
                className={`font-display text-xs px-2.5 py-1 rounded-lg border-2 border-border-dark shadow-[2px_2px_0px_#1C1917] uppercase font-extrabold flex items-center gap-1 ${
                  isKitchen
                    ? 'bg-primary text-on-primary'
                    : 'bg-ai-surface text-tertiary'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]">
                  {isKitchen ? 'restaurant_menu' : 'liquor'}
                </span>
                {isKitchen ? 'Solo Platos' : 'Solo Bebidas'}
              </span>

              <span className="bg-surface-container-high text-text-secondary font-display text-xs font-bold px-2.5 py-1 rounded-lg border border-border-dark flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">filter_alt</span>
                {isKitchen
                  ? 'Bebidas redirigidas automáticamente a Barra'
                  : 'Platos calientes filtrados a Cocina'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setKdsView(isKitchen ? 'barra' : 'cocina')}
              className="min-h-11 px-4 py-2 bg-surface-container-low hover:bg-secondary-fixed text-text-primary border-2 border-border-dark rounded-xl shadow-[3px_3px_0px_#1C1917] active:translate-x-0.5 active:translate-y-0.5 flex items-center gap-2 font-display text-xs font-extrabold uppercase cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px] text-secondary">
                {isKitchen ? 'local_bar' : 'skillet'}
              </span>
              <span>{isKitchen ? 'Ver Barra (Bebidas)' : 'Ver Cocina (Platos)'}</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </button>
          </div>

          {/* 4 Telemetry Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3 bg-surface-container-low border-2 border-border-dark rounded-xl flex items-center justify-between shadow-[2px_2px_0px_#1C1917]">
              <div className="flex flex-col">
                <span className="font-display text-[11px] uppercase text-text-secondary font-bold">
                  {isKitchen ? 'Platos Pendientes' : 'Bebidas Pendientes'}
                </span>
                <span
                  className={`font-metric-num text-2xl font-extrabold ${
                    isKitchen ? 'text-primary' : 'text-tertiary'
                  }`}
                >
                  {totalPendingUnits}{' '}
                  <span className="text-xs font-sans text-text-secondary">uds.</span>
                </span>
              </div>
              <div className="w-10 h-10 rounded-lg bg-primary-fixed border-2 border-border-dark flex items-center justify-center">
                <span className="material-symbols-outlined text-primary text-[22px]">
                  {isKitchen ? 'skillet' : 'local_drink'}
                </span>
              </div>
            </div>

            <div className="p-3 bg-surface-container-low border-2 border-border-dark rounded-xl flex items-center justify-between shadow-[2px_2px_0px_#1C1917]">
              <div className="flex flex-col">
                <span className="font-display text-[11px] uppercase text-text-secondary font-bold">
                  T. Promedio Despacho
                </span>
                <span className="font-metric-num text-2xl font-extrabold text-text-primary">
                  {isKitchen ? '7.8' : '2.4'}{' '}
                  <span className="text-xs font-sans text-text-secondary">min</span>
                </span>
              </div>
              <div className="w-10 h-10 rounded-lg bg-surface-container border-2 border-border-dark flex items-center justify-center">
                <span className="material-symbols-outlined text-secondary text-[22px]">
                  timer
                </span>
              </div>
            </div>

            <div className="p-3 bg-surface-container-low border-2 border-border-dark rounded-xl flex items-center justify-between shadow-[2px_2px_0px_#1C1917]">
              <div className="flex flex-col">
                <span className="font-display text-[11px] uppercase text-text-secondary font-bold">
                  Comandas Activas
                </span>
                <span className="font-metric-num text-2xl font-extrabold text-text-primary">
                  {stationOrders.length}{' '}
                  <span className="text-xs font-sans text-text-secondary">mesas/env</span>
                </span>
              </div>
              <div className="w-10 h-10 rounded-lg bg-secondary-fixed border-2 border-border-dark flex items-center justify-center">
                <span className="material-symbols-outlined text-secondary text-[22px]">
                  receipt_long
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveModule('admin');
                setAdminView('compras');
              }}
              className={`p-3 border-2 rounded-xl flex items-center justify-between shadow-[2px_2px_0px_#1C1917] text-left cursor-pointer ${
                alertStatus === 'correcto'
                  ? 'bg-status-success-bg border-status-success-border'
                  : 'bg-status-danger-bg border-status-danger-border'
              }`}
            >
              <div className="flex flex-col">
                <div className="flex items-center gap-1">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      alertStatus === 'correcto'
                        ? 'bg-status-success-text'
                        : 'bg-status-danger-text animate-ping'
                    }`}
                  />
                  <span
                    className={`font-display text-[11px] uppercase font-extrabold ${
                      alertStatus === 'correcto'
                        ? 'text-status-success-text'
                        : 'text-status-danger-text'
                    }`}
                  >
                    {isKitchen ? 'Alerta Carne' : 'Alerta Naranja'}
                  </span>
                </div>
                <span
                  className={`font-display text-sm font-extrabold ${
                    alertStatus === 'correcto'
                      ? 'text-status-success-text'
                      : 'text-status-danger-text'
                  }`}
                >
                  {alertStatus === 'correcto' ? 'Stock Óptimo' : 'Stock Crítico'} (
                  {alertStock?.stock ?? 0} {alertStock?.unit})
                </span>
                <span className="font-sans text-[10px] text-text-secondary">
                  {alertStock?.estimatedPortionsLeft || 'Abastecimiento al día'}
                </span>
              </div>
              <div className="w-9 h-9 rounded-lg bg-white border-2 border-border-dark flex items-center justify-center shrink-0">
                <span
                  className={`material-symbols-outlined text-[20px] ${
                    alertStatus === 'correcto'
                      ? 'text-status-success-text'
                      : 'text-status-danger-text'
                  }`}
                >
                  {alertStatus === 'correcto' ? 'check_circle' : 'warning'}
                </span>
              </div>
            </button>
          </div>
        </header>

        {/* 3-Column Kanban */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* Column 1: Pendiente */}
          <section className="flex flex-col gap-3 bg-status-warning-bg/40 p-3.5 rounded-xl border-2 border-border-dark shadow-[4px_4px_0px_#1C1917]">
            <div className="flex items-center justify-between bg-surface-card p-2.5 rounded-lg border-2 border-border-dark shadow-[2px_2px_0px_#1C1917]">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-status-warning-border" />
                <h2 className="font-display text-base font-extrabold uppercase text-text-primary">
                  Pendiente
                </h2>
              </div>
              <span className="bg-status-warning-bg border-2 border-status-warning-border text-status-warning-text px-2 py-0.5 rounded-lg font-metric-num text-xs font-bold">
                {colPendiente.length} comandas
              </span>
            </div>
            {colPendiente.length === 0 ? (
              <div className="p-6 text-center font-sans text-xs text-text-secondary bg-surface-card/70 border border-dashed border-border-dark rounded-xl">
                Sin comandas pendientes en esta estación
              </div>
            ) : (
              colPendiente.map((o) => renderCard(o, 'pendiente'))
            )}
          </section>

          {/* Column 2: En Preparación */}
          <section className="flex flex-col gap-3 bg-tag-takeaway-bg/40 p-3.5 rounded-xl border-2 border-border-dark shadow-[4px_4px_0px_#1C1917]">
            <div className="flex items-center justify-between bg-surface-card p-2.5 rounded-lg border-2 border-border-dark shadow-[2px_2px_0px_#1C1917]">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-primary-container animate-pulse" />
                <h2 className="font-display text-base font-extrabold uppercase text-text-primary">
                  En Preparación
                </h2>
              </div>
              <span className="bg-tag-takeaway-bg border-2 border-tag-takeaway-text text-tag-takeaway-text px-2 py-0.5 rounded-lg font-metric-num text-xs font-bold">
                {colPrep.length} comandas
              </span>
            </div>
            {colPrep.length === 0 ? (
              <div className="p-6 text-center font-sans text-xs text-text-secondary bg-surface-card/70 border border-dashed border-border-dark rounded-xl">
                Ninguna comanda en preparación activa
              </div>
            ) : (
              colPrep.map((o) => renderCard(o, 'preparacion'))
            )}
          </section>

          {/* Column 3: Listo */}
          <section className="flex flex-col gap-3 bg-status-success-bg/40 p-3.5 rounded-xl border-2 border-border-dark shadow-[4px_4px_0px_#1C1917]">
            <div className="flex items-center justify-between bg-surface-card p-2.5 rounded-lg border-2 border-border-dark shadow-[2px_2px_0px_#1C1917]">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-status-success-border" />
                <h2 className="font-display text-base font-extrabold uppercase text-text-primary">
                  Listo para Servir
                </h2>
              </div>
              <span className="bg-status-success-bg border-2 border-status-success-border text-status-success-text px-2 py-0.5 rounded-lg font-metric-num text-xs font-bold">
                {colListo.length} comandas
              </span>
            </div>
            {colListo.length === 0 ? (
              <div className="p-6 text-center font-sans text-xs text-text-secondary bg-surface-card/70 border border-dashed border-border-dark rounded-xl">
                Sin comandas esperando recojo del mesero
              </div>
            ) : (
              colListo.map((o) => renderCard(o, 'listo'))
            )}
          </section>
        </div>
      </div>
    );
  };

  if (kdsView === 'cocina') return renderKanbanBoard('cocina');
  if (kdsView === 'barra') return renderKanbanBoard('barra');

  if (kdsView === 'despachados') {
    return (
      <div className="flex flex-col w-full p-4 md:p-6 gap-5 max-w-[1440px] mx-auto">
        <div className="bg-surface-card border-2 border-border-dark p-4 shadow-[4px_4px_0px_#1C1917] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-extrabold uppercase text-text-primary">
              Historial de Pedidos Despachados
            </h1>
            <p className="font-sans text-xs text-text-secondary">
              Comandas completadas en Cocina y Barra entregadas al cliente.
            </p>
          </div>
          <span className="px-3 py-1 bg-status-success-bg border-2 border-status-success-border text-status-success-text font-metric-num text-sm font-bold">
            {dispatchedOrders.length} despachadas
          </span>
        </div>

        {dispatchedOrders.length === 0 ? (
          <div className="bg-surface-card border-2 border-border-dark p-10 text-center shadow-[4px_4px_0px_#1C1917]">
            <span className="material-symbols-outlined text-4xl text-text-secondary">
              fact_check
            </span>
            <p className="font-display text-sm font-bold mt-2">
              Aún no se han marcado comandas como Entregadas al Mesero en esta sesión.
            </p>
            <button
              type="button"
              onClick={() => setKdsView('cocina')}
              className="mt-4 px-4 py-2 bg-primary-container text-white border-2 border-border-dark font-display text-xs font-bold uppercase shadow-[2px_2px_0px_#1C1917] cursor-pointer"
            >
              Ir a Cocina / KDS
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {dispatchedOrders.map((ord) => (
              <div
                key={ord.id}
                className="bg-surface-card border-2 border-border-dark p-4 shadow-[4px_4px_0px_#1C1917] flex flex-col gap-2"
              >
                <div className="flex items-center justify-between border-b-2 border-border-dark pb-2">
                  <span className="font-display text-base font-extrabold">
                    #{ord.id} • {ord.mode === 'mesa' ? `Mesa ${ord.tableNumber}` : 'Para Llevar'}
                  </span>
                  <span className="px-2 py-0.5 bg-status-success-bg text-status-success-text border border-status-success-border font-display text-[10px] font-bold uppercase">
                    Entregado {ord.completedAt || ord.createdAt}
                  </span>
                </div>
                <ul className="space-y-1 text-xs">
                  {ord.items.map((it, idx) => (
                    <li key={idx} className="flex justify-between font-sans">
                      <span>
                        <strong>{it.quantity}×</strong> {it.name}
                      </span>
                      <span className="font-metric-num font-bold">
                        Bs {(it.quantity * it.unitPrice).toFixed(2)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="pt-2 border-t border-surface-container flex justify-between font-display text-sm font-extrabold">
                  <span>Total Ticket</span>
                  <span className="font-metric-num text-primary">Bs {ord.total.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Cola de Pedidos (Global Overview matching Kitchen_Display_System__KDS____Cocina___Barra.html)
  return (
    <div className="flex flex-col w-full p-4 md:p-6 gap-5 max-w-[1600px] mx-auto">
      <section className="flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setKdsView('cocina')}
              className="min-h-12 px-5 py-2 bg-primary-container text-on-primary-container border-2 border-border-dark shadow-[4px_4px_0px_#1C1917] flex items-center gap-2.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[24px]">local_fire_department</span>
              <div className="text-left">
                <div className="font-display text-sm font-extrabold uppercase">
                  Estación Cocina
                </div>
                <div className="font-display text-[11px] uppercase text-primary-fixed">
                  Platos Calientes
                </div>
              </div>
              <span className="ml-2 px-2 py-0.5 bg-surface-card text-border-dark font-metric-num text-xs font-bold border-2 border-border-dark">
                {kitchenOrders.length} Activos
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowBarraDrawer((v) => !v)}
              className="min-h-12 px-5 py-2 bg-surface-container-high hover:bg-ai-surface text-text-primary border-2 border-border-dark shadow-[4px_4px_0px_#1C1917] flex items-center gap-2.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[24px] text-tertiary">local_bar</span>
              <div className="text-left">
                <div className="font-display text-sm font-extrabold uppercase">
                  Estación Barra (Vista Rápida)
                </div>
                <div className="font-display text-[11px] uppercase text-text-secondary">
                  Bebidas &amp; Jarras
                </div>
              </div>
              <span className="ml-2 px-2 py-0.5 bg-surface-card text-tertiary font-metric-num text-xs font-bold border-2 border-border-dark">
                {barOrders.length} Activos
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2.5 px-4 py-2 bg-surface-card border-2 border-border-dark shadow-[4px_4px_0px_#1C1917]">
            <div className="w-8 h-8 bg-secondary-container flex items-center justify-center border-2 border-border-dark">
              <span className="material-symbols-outlined text-[18px]">verified</span>
            </div>
            <div>
              <div className="font-display text-xs font-extrabold uppercase">
                Filtro Estricto KDS
              </div>
              <div className="font-sans text-xs text-text-secondary">
                Vista consolidada de cola. Haz clic en cada estación para el tablero Kanban.
              </div>
            </div>
          </div>
        </div>

        {/* Barra Quick Preview Drawer */}
        {showBarraDrawer && (
          <div className="bg-ai-surface border-2 border-tertiary p-4 shadow-[4px_4px_0px_#1C1917]">
            <div className="flex items-center justify-between mb-3">
              <span className="font-display text-sm font-extrabold uppercase text-tertiary">
                Vista Rápida — Cola de Barra ({barOrders.length})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setKdsView('barra')}
                  className="px-3 py-1 bg-tertiary text-white border-2 border-border-dark font-display text-xs font-bold uppercase cursor-pointer"
                >
                  Abrir Tablero Barra
                </button>
                <button
                  type="button"
                  onClick={() => setShowBarraDrawer(false)}
                  className="px-2 py-1 bg-white border-2 border-border-dark font-display text-xs font-bold cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {barOrders.map((o) => (
                <div
                  key={o.id}
                  className="bg-white border-2 border-border-dark p-3 shadow-[2px_2px_0px_#1C1917]"
                >
                  <div className="flex justify-between font-display text-xs font-extrabold mb-1.5">
                    <span>
                      #{o.id} • {o.mode === 'mesa' ? `Mesa ${o.tableNumber}` : 'Para Llevar'}
                    </span>
                    <span className="uppercase text-tertiary">{o.barStatus}</span>
                  </div>
                  {getStationItems(o, 'barra').map((it, idx) => (
                    <div key={idx} className="font-sans text-xs">
                      <strong>{it.quantity}×</strong> {it.name}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Consolidated Tickets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {kitchenOrders.map((ord) => {
          const isDineIn = ord.mode === 'mesa';
          const items = getStationItems(ord, 'cocina');
          return (
            <article
              key={ord.id}
              className="bg-surface-card border-2 border-border-dark shadow-[4px_4px_0px_#1C1917] flex flex-col justify-between"
            >
              <div>
                <div
                  className={`p-2.5 border-b-2 border-border-dark flex items-center justify-between ${
                    isDineIn
                      ? 'bg-tag-dinein-bg text-tag-dinein-text'
                      : 'bg-tag-takeaway-bg text-tag-takeaway-text'
                  }`}
                >
                  <span className="font-display text-sm font-extrabold uppercase">
                    #{ord.id} • {isDineIn ? `Mesa ${ord.tableNumber}` : 'Para Llevar'}
                  </span>
                  <span className="px-2 py-0.5 bg-white border border-border-dark font-metric-num text-xs font-bold text-text-primary">
                    {ord.createdAt}
                  </span>
                </div>

                <div className="p-3.5 space-y-2">
                  {items.map((it, i) => (
                    <div key={i} className="border-b border-surface-container pb-2 last:border-b-0">
                      <div className="font-display text-base font-extrabold text-text-primary">
                        {it.quantity} × {it.name}
                      </div>
                      {it.note && (
                        <div className="text-xs font-bold text-status-warning-text mt-0.5">
                          Nota: {it.note}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 border-t-2 border-border-dark bg-surface-container-low flex items-center justify-between gap-2">
                <span className="font-display text-[11px] font-extrabold uppercase text-text-secondary">
                  Estado: {ord.kitchenStatus}
                </span>
                {ord.kitchenStatus === 'pendiente' && (
                  <button
                    type="button"
                    onClick={() =>
                      handleAdvance(ord.id, 'cocina', 'preparacion', 'En Preparación')
                    }
                    className="px-3 py-1.5 bg-border-dark text-white font-display text-xs font-bold uppercase cursor-pointer"
                  >
                    Iniciar ▶
                  </button>
                )}
                {ord.kitchenStatus === 'preparacion' && (
                  <button
                    type="button"
                    onClick={() => handleAdvance(ord.id, 'cocina', 'listo', 'Listo')}
                    className="px-3 py-1.5 bg-primary-container text-white font-display text-xs font-bold uppercase cursor-pointer"
                  >
                    Listo ✔
                  </button>
                )}
                {ord.kitchenStatus === 'listo' && (
                  <button
                    type="button"
                    onClick={() => handleAdvance(ord.id, 'cocina', 'entregado', 'Entregado')}
                    className="px-3 py-1.5 bg-status-success-bg text-status-success-text border border-status-success-border font-display text-xs font-bold uppercase cursor-pointer"
                  >
                    Entregar
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
