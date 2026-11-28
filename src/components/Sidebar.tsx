import React from 'react';
import { getStockStatus, useStore } from '../context/StoreContext';
import type { AdminSubView, KdsSubView } from '../types/elValle';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const {
    activeModule,
    kdsView,
    setKdsView,
    adminView,
    setAdminView,
    orders,
    inventory,
    suggestions,
    setIsCopilotOpen,
    syncStatus,
    sharedSyncStatus,
    resetDemoData,
  } = useStore();

  if (activeModule === 'pos') return null;

  const criticalCount = inventory.filter((i) => getStockStatus(i) !== 'correcto').length;
  const pendingSuggestionsCount = suggestions.filter((s) => s.status === 'pendiente').length;
  const activeKitchenCount = orders.filter(
    (o) => o.kitchenStatus !== 'none' && o.kitchenStatus !== 'entregado'
  ).length;
  const activeBarCount = orders.filter(
    (o) => o.barStatus !== 'none' && o.barStatus !== 'entregado'
  ).length;

  const kdsItems: { id: KdsSubView; label: string; icon: string; badge?: number }[] = [
    { id: 'cocina', label: 'Cocina / KDS', icon: 'skillet', badge: activeKitchenCount },
    { id: 'barra', label: 'Barra & Bebidas', icon: 'local_bar', badge: activeBarCount },
    { id: 'cola', label: 'Cola de Pedidos', icon: 'format_list_numbered' },
    { id: 'despachados', label: 'Despachados', icon: 'fact_check' },
  ];

  const adminItems: {
    id: AdminSubView;
    label: string;
    icon: string;
    badge?: string;
    badgeTone?: 'danger' | 'ai';
  }[] = [
    { id: 'dashboard', label: 'Panel principal', icon: 'bar_chart' },
    {
      id: 'inventario',
      label: 'Inventario',
      icon: 'inventory_2',
      badge: criticalCount > 0 ? String(criticalCount) : undefined,
      badgeTone: 'danger',
    },
    { id: 'costos', label: 'Costos y ganancias', icon: 'payments' },
    { id: 'proveedores', label: 'Proveedores y precios', icon: 'local_shipping' },
    {
      id: 'compras',
      label: 'Compras intel. (IA)',
      icon: 'smart_toy',
      badge: pendingSuggestionsCount > 0 ? 'IA' : 'OK',
      badgeTone: 'ai',
    },
    { id: 'ventas', label: 'Ventas', icon: 'trending_up' },
  ];

  const handleSelectKds = (view: KdsSubView) => {
    setKdsView(view);
    onCloseMobile();
  };

  const handleSelectAdmin = (view: AdminSubView) => {
    setAdminView(view);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full p-4 overflow-y-auto">
      <div className="flex flex-col gap-4">
        <div className="px-2.5 py-1.5 bg-surface-container-low border-2 border-border-dark flex items-center justify-between">
          <span className="font-display text-[11px] font-bold uppercase text-text-secondary">
            {activeModule === 'kds' ? 'Estación Actual' : 'Módulo Gerencial'}
          </span>
          <span className="font-display text-[11px] font-extrabold text-primary uppercase">
            {activeModule === 'kds' ? 'KDS Principal' : 'Gerencia & Finanzas'}
          </span>
        </div>

        <nav className="flex flex-col gap-2">
          {activeModule === 'kds'
            ? kdsItems.map((item) => {
                const active = kdsView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectKds(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border-2 border-border-dark font-display text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-primary-container text-on-primary shadow-[3px_3px_0px_#1C1917]'
                        : 'bg-surface-card text-text-secondary hover:bg-surface-container-high hover:text-text-primary'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && (
                      <span
                        className={`font-metric-num text-xs px-1.5 py-0.5 border border-border-dark rounded ${
                          active
                            ? 'bg-white text-text-primary'
                            : 'bg-surface-container text-text-primary'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })
            : adminItems.map((item) => {
                const active = adminView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectAdmin(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border-2 border-border-dark font-display text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-primary-container text-on-primary shadow-[3px_3px_0px_#1C1917]'
                        : 'bg-surface-card text-text-secondary hover:bg-surface-container-high hover:text-text-primary'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`material-symbols-outlined text-[20px] shrink-0 ${
                          !active && item.badgeTone === 'ai' ? 'text-tertiary' : ''
                        }`}
                      >
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge && (
                      <span
                        className={`font-display text-[10px] font-extrabold px-1.5 py-0.5 border rounded shrink-0 ${
                          item.badgeTone === 'danger'
                            ? 'bg-status-danger-bg text-status-danger-text border-status-danger-border'
                            : 'bg-tertiary-fixed text-on-tertiary-fixed-variant border-tertiary'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
        </nav>
      </div>

      {/* Bottom Widgets */}
      <div className="flex flex-col gap-2.5 pt-4 mt-4 border-t-2 border-surface-container-high">
        {activeModule === 'kds' ? (
          <div className="p-2.5 bg-surface-container-low border-2 border-border-dark rounded-xl flex items-center gap-2.5 shadow-[2px_2px_0px_#1C1917]">
            <span className="material-symbols-outlined text-secondary text-[22px]">timer</span>
            <div className="flex flex-col">
              <span className="font-display text-[10px] font-bold text-text-secondary uppercase">
                T. Promedio Hoy
              </span>
              <span className="font-metric-num text-base font-bold text-text-primary">
                8m 40s
              </span>
            </div>
          </div>
        ) : (
          <div className="p-2.5 bg-surface-container-low border-2 border-border-dark rounded-xl flex items-center gap-2.5 shadow-[2px_2px_0px_#1C1917]">
            <span
              className={`material-symbols-outlined text-[22px] ${
                syncStatus === 'offline' ? 'text-status-danger-text' : 'text-status-success-text'
              }`}
            >
              {syncStatus === 'offline' ? 'cloud_off' : 'cloud_done'}
            </span>
            <div className="flex flex-col">
              <span className="font-display text-[10px] font-bold text-text-secondary uppercase">
                {syncStatus === 'offline' ? 'Modo Local Offline' : 'Modo Local Activo'}
              </span>
              <span className="font-sans text-xs font-bold text-text-primary">
                {syncStatus === 'offline'
                  ? 'Cola local en espera'
                  : sharedSyncStatus === 'conectado'
                  ? 'Sincronizado con otros equipos'
                  : sharedSyncStatus === 'conectando'
                  ? 'Conectando…'
                  : 'Sin servidor: solo este equipo'}
              </span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setIsCopilotOpen(true);
            onCloseMobile();
          }}
          className="w-full p-2.5 bg-ai-surface hover:bg-tertiary-fixed border-2 border-border-dark rounded-xl shadow-[2px_2px_0px_#1C1917] active:translate-x-0.5 active:translate-y-0.5 flex items-center justify-between transition-all cursor-pointer"
        >
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-tertiary text-[18px]">
              auto_awesome
            </span>
            <span className="font-display text-xs font-extrabold text-tertiary">
              Copiloto IA El Valle
            </span>
          </div>
          <span className="font-display text-[10px] bg-status-success-bg text-status-success-text border border-status-success-border px-1.5 py-0.5 rounded font-bold uppercase">
            Activo
          </span>
        </button>

        {activeModule === 'admin' && (
          <button
            type="button"
            onClick={resetDemoData}
            className="w-full px-3 py-2 bg-surface-canvas hover:bg-surface-container border-2 border-border-dark rounded-xl font-display text-xs font-bold text-text-secondary hover:text-text-primary flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">restart_alt</span>
            <span>Restaurar Demo</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block fixed left-0 top-16 bottom-0 w-64 bg-surface-card border-r-2 border-border-dark z-40 select-none">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-border-dark/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative w-72 max-w-[85vw] bg-surface-card border-r-2 border-border-dark h-full z-10 shadow-[6px_0px_0px_#1C1917]">
            <div className="flex items-center justify-between px-4 py-3 border-b-2 border-border-dark bg-surface-container-low">
              <span className="font-display text-sm font-extrabold uppercase">Navegación</span>
              <button
                type="button"
                onClick={onCloseMobile}
                className="w-8 h-8 border-2 border-border-dark bg-surface-card flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            <div className="h-[calc(100%-56px)]">{sidebarContent}</div>
          </aside>
        </div>
      )}
    </>
  );
};
