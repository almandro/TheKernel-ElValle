import React from 'react';
import { LOGO_URL } from '../data/initialData';
import { useStore } from '../context/StoreContext';
import type { MainModule } from '../types/elValle';
import { ResilientImage } from './ResilientImage';

interface HeaderProps {
  onToggleMobileSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleMobileSidebar }) => {
  const {
    activeModule,
    setActiveModule,
    syncStatus,
    setSyncStatus,
    offlineQueue,
    setIsCopilotOpen,
  } = useStore();

  const cycleSyncStatus = () => {
    if (syncStatus === 'online') {
      setSyncStatus('offline');
    } else if (syncStatus === 'offline') {
      setSyncStatus('online');
    } else {
      setSyncStatus('online');
    }
  };

  const navItems: { id: MainModule; label: string; icon: string }[] = [
    { id: 'pos', label: 'Mesero / Caja', icon: 'point_of_sale' },
    { id: 'kds', label: 'Cocina / Barra', icon: 'skillet' },
    { id: 'admin', label: 'Administrador', icon: 'analytics' },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 h-16 bg-surface-canvas border-b-2 border-border-dark z-50 px-3 md:px-4 flex items-center justify-between gap-2 select-none">
      {/* Left: Brand & Mobile Sidebar Toggle */}
      <div className="flex items-center gap-2 md:gap-3 min-w-0">
        {activeModule !== 'pos' && onToggleMobileSidebar && (
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            className="lg:hidden w-10 h-10 shrink-0 bg-surface-card border-2 border-border-dark shadow-[2px_2px_0px_#1C1917] flex items-center justify-center active:translate-x-0.5 active:translate-y-0.5"
            aria-label="Abrir menú lateral"
          >
            <span className="material-symbols-outlined text-[22px]">menu</span>
          </button>
        )}

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 border-2 border-border-dark bg-surface-card overflow-hidden shadow-[2px_2px_0px_#1C1917] shrink-0">
            <ResilientImage
              src={LOGO_URL}
              alt="Silpanchería El Valle Logo"
              className="w-full h-full object-contain"
              fallbackIcon="skillet"
            />
          </div>
          <div className="flex flex-col">
            <span className="font-display text-base md:text-lg font-extrabold text-text-primary tracking-tight leading-none uppercase whitespace-nowrap">
              El Valle
            </span>
            <span className="font-display text-[11px] font-bold text-text-secondary leading-tight whitespace-nowrap">
              Cochabamba 2026
            </span>
          </div>
        </div>

        <span className="hidden xl:inline-flex items-center px-2 py-0.5 border-2 border-border-dark bg-secondary-container text-on-secondary-container font-display text-[11px] uppercase font-extrabold tracking-wider shadow-[2px_2px_0px_#1C1917] whitespace-nowrap shrink-0">
          HACKATHON CBBA 2026
        </span>
      </div>

      {/* Center: 3 Main Role Modules */}
      <nav className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
        {navItems.map((item) => {
          const isActive = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveModule(item.id)}
              className={`min-h-10 md:min-h-11 px-2.5 md:px-4 py-1.5 border-2 border-border-dark font-display text-xs md:text-sm font-bold transition-all active:translate-x-0.5 active:translate-y-0.5 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-primary-container text-on-primary-container shadow-[3px_3px_0px_#1C1917]'
                  : 'bg-surface-card text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface shadow-[2px_2px_0px_#1C1917]'
              }`}
            >
              <span className="material-symbols-outlined text-[18px] hidden sm:inline-block">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right: Peak Hour, Sync Status Toggle, Copilot Quick Button */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 bg-surface-card border-2 border-border-dark shadow-[2px_2px_0px_#1C1917]">
          <span className="material-symbols-outlined text-primary text-[18px]">schedule</span>
          <span className="font-display text-[11px] font-bold text-text-primary uppercase tracking-wider whitespace-nowrap">
            Hora Pico:{' '}
            <span className="font-metric-num text-sm font-extrabold text-primary">13:42</span>
          </span>
        </div>

        {/* 3-state Sync Toggle */}
        <button
          type="button"
          onClick={cycleSyncStatus}
          title="Click para simular caída de red / reconexión offline"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 border-2 shadow-[2px_2px_0px_#1C1917] active:translate-x-0.5 active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            syncStatus === 'online'
              ? 'bg-status-success-bg border-status-success-border text-status-success-text'
              : syncStatus === 'offline'
              ? 'bg-status-danger-bg border-status-danger-border text-status-danger-text'
              : 'bg-status-warning-bg border-status-warning-border text-status-warning-text'
          }`}
        >
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              syncStatus === 'online'
                ? 'bg-status-success-text animate-pulse'
                : syncStatus === 'offline'
                ? 'bg-status-danger-text'
                : 'bg-status-warning-text animate-ping'
            }`}
          />
          <span className="font-display text-[11px] font-extrabold uppercase tracking-tight">
            {syncStatus === 'online'
              ? 'En línea'
              : syncStatus === 'offline'
              ? 'Sin conexión'
              : 'Sincronizando…'}
          </span>
          {offlineQueue.length > 0 && (
            <span className="ml-1 px-1.5 py-0.5 bg-border-dark text-white font-metric-num text-[10px] font-bold">
              {offlineQueue.length} pend.
            </span>
          )}
        </button>

        {/* Copilot IA Quick Trigger */}
        <button
          type="button"
          onClick={() => setIsCopilotOpen(true)}
          title="Abrir Copiloto IA El Valle"
          className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 bg-tertiary text-on-tertiary border-2 border-border-dark shadow-[2px_2px_0px_#1C1917] active:translate-x-0.5 active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
          <span className="font-display text-xs font-bold uppercase hidden md:inline">
            Copiloto IA
          </span>
        </button>
      </div>
    </header>
  );
};
