/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AdminCosts } from './components/AdminCosts';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminInventory } from './components/AdminInventory';
import { AdminSales } from './components/AdminSales';
import { AdminSmartPurchasing } from './components/AdminSmartPurchasing';
import { AdminSuppliers } from './components/AdminSuppliers';
import { AiCopilotDrawer } from './components/AiCopilotDrawer';
import { Header } from './components/Header';
import { KdsWorkspace } from './components/KdsWorkspace';
import { PosTerminal } from './components/PosTerminal';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { StoreProvider, useStore } from './context/StoreContext';

const AppShell: React.FC = () => {
  const { activeModule, adminView } = useStore();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const hasSidebar = activeModule !== 'pos';

  const renderAdminView = () => {
    switch (adminView) {
      case 'dashboard':
        return <AdminDashboard />;
      case 'inventario':
        return <AdminInventory />;
      case 'costos':
        return <AdminCosts />;
      case 'proveedores':
        return <AdminSuppliers />;
      case 'compras':
        return <AdminSmartPurchasing />;
      case 'ventas':
        return <AdminSales />;
      default:
        return <AdminDashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-surface-canvas text-text-primary">
      <Header onToggleMobileSidebar={() => setMobileSidebarOpen((v) => !v)} />

      <Sidebar
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <main className={`pt-16 min-h-screen ${hasSidebar ? 'lg:pl-64' : ''}`}>
        {activeModule === 'pos' && <PosTerminal />}
        {activeModule === 'kds' && <KdsWorkspace />}
        {activeModule === 'admin' && renderAdminView()}
      </main>

      <AiCopilotDrawer />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
