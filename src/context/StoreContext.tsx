import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useSharedSync, type SharedSyncStatus } from './sharedSync';
import {
  IMG_SILPANCHO,
  INITIAL_BEEF_PRICE_HISTORY,
  INITIAL_INVENTORY,
  INITIAL_MENU,
  INITIAL_ORDERS,
  INITIAL_SUGGESTIONS,
  INITIAL_SUPPLIERS,
} from '../data/initialData';
import type {
  AdminSubView,
  CartItem,
  GeminiAnalysisResult,
  InventoryItem,
  KdsSubView,
  MainModule,
  MenuItem,
  Order,
  OrderItem,
  OrderMode,
  PriceHistoryPoint,
  SmartPurchaseSuggestion,
  StationType,
  StockStatus,
  Supplier,
  SyncStatus,
  TicketStage,
  ToastMessage,
} from '../types/elValle';

export interface DishFinancials {
  currentCost: number;
  previousCost: number;
  grossMarginPct: number;
  previousMarginPct: number;
  marginDeltaPct: number;
  status: 'critico' | 'advertencia' | 'saludable';
}

export interface PersistedState {
  menu: MenuItem[];
  inventory: InventoryItem[];
  orders: Order[];
  offlineQueue: Order[];
  suppliers: Supplier[];
  beefPriceHistory: PriceHistoryPoint[];
  suggestions: SmartPurchaseSuggestion[];
  nextOrderId: number;
  aiStrategyApplied: boolean;
}

const STORAGE_KEY = 'el_valle_pos_state_v1';

function getCurrentTimeHHMM(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getStockStatus(item: InventoryItem): StockStatus {
  if (item.stock <= item.minStock * 0.45) return 'critico';
  if (item.stock < item.minStock) return 'bajo';
  return 'correcto';
}

export function getStockPct(item: InventoryItem): number {
  if (item.maxCapacity <= 0) return 100;
  return Math.min(100, Math.max(4, Math.round((item.stock / item.maxCapacity) * 100)));
}

interface StoreContextValue {
  activeModule: MainModule;
  setActiveModule: (m: MainModule) => void;
  kdsView: KdsSubView;
  setKdsView: (v: KdsSubView) => void;
  adminView: AdminSubView;
  setAdminView: (v: AdminSubView) => void;
  isCopilotOpen: boolean;
  setIsCopilotOpen: (open: boolean) => void;

  syncStatus: SyncStatus;
  sharedSyncStatus: SharedSyncStatus;
  setSyncStatus: (s: SyncStatus) => void;
  offlineQueue: Order[];

  menu: MenuItem[];
  inventory: InventoryItem[];
  orders: Order[];
  suppliers: Supplier[];
  beefPriceHistory: PriceHistoryPoint[];
  suggestions: SmartPurchaseSuggestion[];
  aiStrategyApplied: boolean;

  // POS Cart state
  orderMode: OrderMode;
  setOrderMode: (mode: OrderMode) => void;
  selectedTable: number;
  setSelectedTable: (table: number) => void;
  cart: CartItem[];
  includeTakeawayPackaging: boolean;
  setIncludeTakeawayPackaging: (v: boolean) => void;
  nextOrderId: number;
  addToCart: (menuItemId: string) => void;
  decrementCartItem: (menuItemId: string) => void;
  removeCartItem: (menuItemId: string) => void;
  updateCartItemNote: (menuItemId: string, note: string) => void;
  clearCart: () => void;
  submitOrder: (paymentMethod: 'efectivo' | 'qr') => Order | null;

  // KDS Actions
  advanceStationStage: (orderId: number, station: StationType, nextStage: TicketStage) => void;

  // Admin & Costing Actions
  getDishFinancials: (dish: MenuItem) => DishFinancials;
  updateIngredientPrice: (inventoryId: string, newUnitPrice: number, reason?: string) => void;
  updateDishPrice: (menuItemId: string, newPrice: number) => void;
  updateRecipeAmount: (menuItemId: string, inventoryId: string, newAmount: number) => void;
  adjustInventoryStock: (inventoryId: string, delta: number, reason: string) => void;
  addSupplier: (supplier: Omit<Supplier, 'id'>) => void;
  approvePurchaseSuggestion: (
    suggestionId: string,
    customQty?: number,
    customSupplier?: string
  ) => void;
  approveAllSuggestions: () => void;
  rejectSuggestion: (suggestionId: string) => void;
  applyAiCopilotStrategy: () => void;
  resetDemoData: () => void;

  // Gemini Live Copilot
  geminiAnalysis: GeminiAnalysisResult | null;
  geminiLoading: boolean;
  geminiError: string | null;
  runGeminiAnalysis: (question?: string) => Promise<void>;

  // Toasts
  toasts: ToastMessage[];
  pushToast: (title: string, message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: number) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && Array.isArray(parsed.menu) && Array.isArray(parsed.inventory)) {
        return parsed;
      }
    }
  } catch {
    // Ignore parse errors
  }
  return {
    menu: INITIAL_MENU,
    inventory: INITIAL_INVENTORY,
    orders: INITIAL_ORDERS,
    offlineQueue: [],
    suppliers: INITIAL_SUPPLIERS,
    beefPriceHistory: INITIAL_BEEF_PRICE_HISTORY,
    suggestions: INITIAL_SUGGESTIONS,
    nextOrderId: 105,
    aiStrategyApplied: false,
  };
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initial] = useState<PersistedState>(() => loadInitialState());

  const [activeModule, setActiveModule] = useState<MainModule>('pos');
  const [kdsView, setKdsView] = useState<KdsSubView>('cocina');
  const [adminView, setAdminView] = useState<AdminSubView>('dashboard');
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);

  const [syncStatus, setSyncStatusRaw] = useState<SyncStatus>('online');
  const [menu, setMenu] = useState<MenuItem[]>(initial.menu);
  const [inventory, setInventory] = useState<InventoryItem[]>(initial.inventory);
  const [orders, setOrders] = useState<Order[]>(initial.orders);
  const [offlineQueue, setOfflineQueue] = useState<Order[]>(initial.offlineQueue);
  const [suppliers, setSuppliers] = useState<Supplier[]>(initial.suppliers);
  const [beefPriceHistory, setBeefPriceHistory] = useState<PriceHistoryPoint[]>(
    initial.beefPriceHistory
  );
  const [suggestions, setSuggestions] = useState<SmartPurchaseSuggestion[]>(initial.suggestions);
  const [nextOrderId, setNextOrderId] = useState<number>(initial.nextOrderId);
  const [aiStrategyApplied, setAiStrategyApplied] = useState<boolean>(initial.aiStrategyApplied);

  // POS active ticket
  const [orderMode, setOrderMode] = useState<OrderMode>('mesa');
  const [selectedTable, setSelectedTable] = useState<number>(3);
  const [includeTakeawayPackaging, setIncludeTakeawayPackaging] = useState<boolean>(false);
  const [cart, setCart] = useState<CartItem[]>([
    {
      menuItemId: 'silpancho-clasico',
      quantity: 2,
      note: 'Huevo bien cocido, llajwa aparte',
    },
    {
      menuItemId: 'trancapecho',
      quantity: 1,
      note: 'Sin cebolla cruda en sarsa',
    },
    {
      menuItemId: 'jugo-naranja',
      quantity: 2,
      note: '',
    },
    {
      menuItemId: 'soda-personal',
      quantity: 1,
      note: '',
    },
  ]);

  // Gemini Live Copilot state
  const [geminiAnalysis, setGeminiAnalysis] = useState<GeminiAnalysisResult | null>(null);
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [geminiError, setGeminiError] = useState<string | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = (
    title: string,
    message: string,
    tone: ToastMessage['tone'] = 'success'
  ) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, title, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  useEffect(() => {
    const state: PersistedState = {
      menu,
      inventory,
      orders,
      offlineQueue,
      suppliers,
      beefPriceHistory,
      suggestions,
      nextOrderId,
      aiStrategyApplied,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [
    menu,
    inventory,
    orders,
    offlineQueue,
    suppliers,
    beefPriceHistory,
    suggestions,
    nextOrderId,
    aiStrategyApplied,
  ]);

  // Sincronización entre pestañas y dispositivos (ver sharedSync.ts).
  const sharedState = useMemo<PersistedState>(
    () => ({
      menu,
      inventory,
      orders,
      offlineQueue,
      suppliers,
      beefPriceHistory,
      suggestions,
      nextOrderId,
      aiStrategyApplied,
    }),
    [menu, inventory, orders, offlineQueue, suppliers, beefPriceHistory, suggestions, nextOrderId, aiStrategyApplied]
  );

  const applyRemoteState = (remote: PersistedState) => {
    const knownIds = new Set(orders.map((o) => o.id));
    const nuevos = remote.orders.filter((o) => !knownIds.has(o.id));
    setMenu(remote.menu);
    setInventory(remote.inventory);
    setOrders(remote.orders);
    setOfflineQueue(remote.offlineQueue ?? []);
    setSuppliers(remote.suppliers);
    setBeefPriceHistory(remote.beefPriceHistory);
    setSuggestions(remote.suggestions);
    setNextOrderId(remote.nextOrderId);
    setAiStrategyApplied(remote.aiStrategyApplied);
    if (nuevos.length > 0 && nuevos.length <= 5) {
      pushToast(
        nuevos.length === 1 ? `Nuevo pedido #${nuevos[0].id}` : `${nuevos.length} pedidos nuevos`,
        'Recibido desde otro dispositivo.',
        'info'
      );
    }
  };

  const { status: sharedSyncStatus, forceNextPush } = useSharedSync({
    state: sharedState,
    applyRemote: applyRemoteState,
    paused: syncStatus === 'offline',
    storageKey: STORAGE_KEY,
  });

  // Helper to apply inventory deductions & sales increments for committed orders
  const commitOrdersToStore = (newOrders: Order[]) => {
    const timeStr = getCurrentTimeHHMM();
    const deductions: Record<string, { amount: number; orderId: number }> = {};
    const soldDeltas: Record<string, number> = {};

    for (const ord of newOrders) {
      if (ord.mode === 'llevar') {
        const current = deductions['inv-envases']?.amount ?? 0;
        const dishCount = ord.items.reduce((acc, i) => acc + i.quantity, 0);
        deductions['inv-envases'] = { amount: current + Math.max(1, dishCount), orderId: ord.id };
      }
      for (const item of ord.items) {
        soldDeltas[item.menuItemId] = (soldDeltas[item.menuItemId] ?? 0) + item.quantity;
        const menuItem = menu.find((m) => m.id === item.menuItemId);
        if (!menuItem) continue;
        for (const ing of menuItem.recipe) {
          const prev = deductions[ing.inventoryId]?.amount ?? 0;
          deductions[ing.inventoryId] = {
            amount: prev + ing.amount * item.quantity,
            orderId: ord.id,
          };
        }
      }
    }

    setInventory((prev) =>
      prev.map((inv) => {
        const ded = deductions[inv.id];
        if (!ded) return inv;
        const nextStock = Math.max(0, Math.round((inv.stock - ded.amount) * 100) / 100);
        return {
          ...inv,
          stock: nextStock,
          lastMovementAmount: `−${ded.amount} ${inv.unit}`,
          lastMovementSource: `Pedido #${ded.orderId}`,
          lastMovementTime: timeStr,
        };
      })
    );

    setMenu((prev) =>
      prev.map((m) =>
        soldDeltas[m.id] ? { ...m, unitsSoldToday: m.unitsSoldToday + soldDeltas[m.id] } : m
      )
    );

    setOrders((prev) => [
      ...newOrders.map((o) => ({ ...o, synced: true })),
      ...prev,
    ]);
  };

  const setSyncStatus = (next: SyncStatus) => {
    if (next === 'online' && offlineQueue.length > 0) {
      setSyncStatusRaw('syncing');
      setTimeout(() => {
        const toFlush = [...offlineQueue];
        commitOrdersToStore(toFlush);
        setOfflineQueue([]);
        setSyncStatusRaw('online');
        pushToast(
          'Sincronización Completa',
          `${toFlush.length} comanda(s) offline enviadas a Cocina, Barra e Inventario.`,
          'success'
        );
      }, 900);
      return;
    }
    setSyncStatusRaw(next);
    if (next === 'offline') {
      pushToast(
        'Modo Sin Conexión Activado',
        'Los pedidos se guardarán en la cola local hasta recuperar red.',
        'warning'
      );
    } else if (next === 'syncing') {
      pushToast('Sincronizando...', 'Verificando estado de comandas locales.', 'info');
    }
  };

  const addToCart = (menuItemId: string) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItemId === menuItemId);
      if (existing) {
        return prev.map((c) =>
          c.menuItemId === menuItemId ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { menuItemId, quantity: 1, note: '' }];
    });
  };

  const decrementCartItem = (menuItemId: string) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.menuItemId === menuItemId ? { ...c, quantity: c.quantity - 1 } : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const removeCartItem = (menuItemId: string) => {
    setCart((prev) => prev.filter((c) => c.menuItemId !== menuItemId));
  };

  const updateCartItemNote = (menuItemId: string, note: string) => {
    setCart((prev) =>
      prev.map((c) => (c.menuItemId === menuItemId ? { ...c, note } : c))
    );
  };

  const clearCart = () => setCart([]);

  const submitOrder = (paymentMethod: 'efectivo' | 'qr'): Order | null => {
    if (cart.length === 0) return null;

    const orderItems: OrderItem[] = cart
      .map((c) => {
        const m = menu.find((item) => item.id === c.menuItemId);
        if (!m) return null;
        return {
          menuItemId: m.id,
          name: m.name,
          quantity: c.quantity,
          unitPrice: m.price,
          station: m.station,
          description: m.description,
          note: c.note.trim() || undefined,
        };
      })
      .filter(Boolean) as OrderItem[];

    const subtotal = orderItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const packagingFee = orderMode === 'llevar' || includeTakeawayPackaging ? 2 : 0;
    const total = subtotal + packagingFee;

    const hasKitchen = orderItems.some((i) => i.station === 'cocina');
    const hasBar = orderItems.some((i) => i.station === 'barra');

    const newOrder: Order = {
      id: nextOrderId,
      mode: orderMode,
      tableNumber: orderMode === 'mesa' ? selectedTable : undefined,
      waiter: 'Grover C.',
      createdAt: getCurrentTimeHHMM(),
      elapsedMinutes: 0,
      items: orderItems,
      packagingFee,
      total,
      paymentMethod,
      kitchenStatus: hasKitchen ? 'pendiente' : 'none',
      barStatus: hasBar ? 'pendiente' : 'none',
      synced: syncStatus !== 'offline',
    };

    setNextOrderId((id) => id + 1);
    setCart([]);

    if (syncStatus === 'offline') {
      setOfflineQueue((prev) => [...prev, newOrder]);
      pushToast(
        `Comanda #${newOrder.id} guardada Offline`,
        'Se enviará automáticamente a Cocina/Barra al reconectar.',
        'warning'
      );
    } else {
      commitOrdersToStore([newOrder]);
      pushToast(
        `Comanda #${newOrder.id} Enviada (${total.toFixed(2)} Bs)`,
        `${hasKitchen ? 'Cocina ' : ''}${hasKitchen && hasBar ? 'y ' : ''}${hasBar ? 'Barra ' : ''}actualizadas e inventario descontado.`,
        'success'
      );
    }

    return newOrder;
  };

  const advanceStationStage = (
    orderId: number,
    station: StationType,
    nextStage: TicketStage
  ) => {
    const timeStr = getCurrentTimeHHMM();
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        if (station === 'cocina') {
          return {
            ...o,
            kitchenStatus: nextStage,
            kitchenStartedAt: nextStage === 'preparacion' ? timeStr : o.kitchenStartedAt,
            completedAt: nextStage === 'entregado' ? timeStr : o.completedAt,
          };
        }
        return {
          ...o,
          barStatus: nextStage,
          barStartedAt: nextStage === 'preparacion' ? timeStr : o.barStartedAt,
          completedAt: nextStage === 'entregado' ? timeStr : o.completedAt,
        };
      })
    );
  };

  const getDishFinancials = useMemo(() => {
    return (dish: MenuItem): DishFinancials => {
      const recipeCost = dish.recipe.reduce((sum, ing) => {
        const inv = inventory.find((i) => i.id === ing.inventoryId);
        if (!inv) return sum;
        const unitCostInBase = inv.unitPrice / inv.priceDivisorToBaseUnit;
        return sum + unitCostInBase * ing.amount;
      }, 0);

      const currentCost = Math.round((recipeCost + dish.overheadCost) * 100) / 100;
      const previousCost = dish.previousCost;
      const grossMarginPct =
        dish.price > 0
          ? Math.round(((dish.price - currentCost) / dish.price) * 1000) / 10
          : 0;
      const previousMarginPct =
        dish.price > 0
          ? Math.round(((dish.price - previousCost) / dish.price) * 1000) / 10
          : 0;
      const marginDeltaPct = Math.round((grossMarginPct - previousMarginPct) * 10) / 10;

      let status: DishFinancials['status'] = 'saludable';
      if (grossMarginPct < 46 || marginDeltaPct <= -4.5) {
        status = 'critico';
      } else if (grossMarginPct < 60 || marginDeltaPct < -1.5) {
        status = 'advertencia';
      }

      return {
        currentCost,
        previousCost,
        grossMarginPct,
        previousMarginPct,
        marginDeltaPct,
        status,
      };
    };
  }, [inventory]);

  const updateIngredientPrice = (
    inventoryId: string,
    newUnitPrice: number,
    _reason?: string
  ) => {
    if (Number.isNaN(newUnitPrice) || newUnitPrice <= 0) return;

    setInventory((prev) =>
      prev.map((inv) =>
        inv.id === inventoryId
          ? {
              ...inv,
              unitPrice: Math.round(newUnitPrice * 100) / 100,
              lastMovementTime: getCurrentTimeHHMM(),
            }
          : inv
      )
    );

    setSuppliers((prev) =>
      prev.map((sup) => ({
        ...sup,
        products: sup.products.map((p) =>
          p.inventoryId === inventoryId
            ? { ...p, currentPrice: Math.round(newUnitPrice * 100) / 100 }
            : p
        ),
      }))
    );

    if (inventoryId === 'inv-carne') {
      setBeefPriceHistory((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...updated[updated.length - 1],
          price: Math.round(newUnitPrice * 100) / 100,
        };
        return updated;
      });
    }

    pushToast(
      'Precio Actualizado',
      'Todos los escandallos y márgenes se recalcularon en tiempo real.',
      'success'
    );
  };

  const updateDishPrice = (menuItemId: string, newPrice: number) => {
    if (Number.isNaN(newPrice) || newPrice <= 0) return;
    setMenu((prev) =>
      prev.map((m) =>
        m.id === menuItemId ? { ...m, price: Math.round(newPrice * 100) / 100 } : m
      )
    );
    pushToast(
      'Precio de Venta Actualizado',
      `El catálogo del POS refleja ahora Bs ${newPrice.toFixed(2)}.`,
      'success'
    );
  };

  const updateRecipeAmount = (
    menuItemId: string,
    inventoryId: string,
    newAmount: number
  ) => {
    if (Number.isNaN(newAmount) || newAmount < 0) return;
    setMenu((prev) =>
      prev.map((m) =>
        m.id === menuItemId
          ? {
              ...m,
              recipe: m.recipe.map((r) =>
                r.inventoryId === inventoryId ? { ...r, amount: newAmount } : r
              ),
            }
          : m
      )
    );
  };

  const adjustInventoryStock = (inventoryId: string, delta: number, reason: string) => {
    const timeStr = getCurrentTimeHHMM();
    setInventory((prev) =>
      prev.map((inv) => {
        if (inv.id !== inventoryId) return inv;
        const nextStock = Math.max(0, Math.round((inv.stock + delta) * 100) / 100);
        return {
          ...inv,
          stock: nextStock,
          lastMovementAmount: `${delta >= 0 ? '+' : '−'}${Math.abs(delta)} ${inv.unit}`,
          lastMovementSource: reason,
          lastMovementTime: timeStr,
        };
      })
    );
    pushToast('Stock Ajustado', `Movimiento registrado (${reason}).`, 'success');
  };

  const addSupplier = (supplier: Omit<Supplier, 'id'>) => {
    const newSup: Supplier = {
      ...supplier,
      id: `sup-${Date.now()}`,
    };
    setSuppliers((prev) => [...prev, newSup]);
    pushToast('Proveedor Registrado', `${newSup.name} agregado al directorio.`, 'success');
  };

  const approvePurchaseSuggestion = (
    suggestionId: string,
    customQty?: number,
    customSupplier?: string
  ) => {
    const target = suggestions.find((s) => s.id === suggestionId);
    if (!target || target.status === 'aprobada') return;

    const qtyMultiplier =
      customQty && target.ai.quantityNumber > 0
        ? customQty / target.ai.quantityNumber
        : 1;
    const restoredAmount = Math.round(target.ai.stockRestoredBaseAmount * qtyMultiplier);

    setSuggestions((prev) =>
      prev.map((s) =>
        s.id === suggestionId
          ? {
              ...s,
              status: 'aprobada',
              ai: {
                ...s.ai,
                quantityNumber: customQty ?? s.ai.quantityNumber,
                supplierName: customSupplier ?? s.ai.supplierName,
              },
            }
          : s
      )
    );

    const timeStr = getCurrentTimeHHMM();
    setInventory((prev) =>
      prev.map((inv) => {
        if (inv.id !== target.inventoryId) return inv;
        return {
          ...inv,
          stock: inv.stock + restoredAmount,
          lastMovementAmount: `+${restoredAmount} ${inv.unit}`,
          lastMovementSource: `Compra IA (${customSupplier ?? target.ai.supplierName})`,
          lastMovementTime: timeStr,
          estimatedPortionsLeft: undefined,
        };
      })
    );

    // If beef bought from Distribuidora El Chaqueño, update beef price to 50.50 Bs/kg
    if (target.inventoryId === 'inv-carne') {
      setInventory((prev) =>
        prev.map((inv) =>
          inv.id === 'inv-carne' ? { ...inv, unitPrice: 50.5 } : inv
        )
      );
    }

    pushToast(
      `Compra IA Aprobada: ${target.title}`,
      `Kárdex reabastecido (+${restoredAmount} ${target.inventoryId === 'inv-carne' ? 'g' : 'g'}). Alerta mitigada.`,
      'success'
    );
  };

  const approveAllSuggestions = () => {
    const pending = suggestions.filter((s) => s.status === 'pendiente');
    if (pending.length === 0) return;
    pending.forEach((s) => approvePurchaseSuggestion(s.id));
  };

  const rejectSuggestion = (suggestionId: string) => {
    setSuggestions((prev) =>
      prev.map((s) => (s.id === suggestionId ? { ...s, status: 'rechazada' } : s))
    );
    pushToast(
      'Sugerencia Rechazada',
      'Se mantiene la regla de reposición tradicional para este insumo.',
      'warning'
    );
  };

  const applyAiCopilotStrategy = () => {
    // 1. Rebalance Silpancho Clásico recipe: 220g -> 200g carne, 200g -> 230g papa
    setMenu((prev) => {
      const updated = prev.map((m) => {
        if (m.id !== 'silpancho-clasico') return m;
        return {
          ...m,
          recipe: m.recipe.map((r) => {
            if (r.inventoryId === 'inv-carne') return { ...r, amount: 200 };
            if (r.inventoryId === 'inv-papa') return { ...r, amount: 230 };
            return r;
          }),
        };
      });

      const hasCombo = updated.some((m) => m.id === 'combo-silpancho-garapina');
      if (!hasCombo) {
        updated.push({
          id: 'combo-silpancho-garapina',
          code: '#08',
          name: 'Combo Silpancho + Jarra Garapiña',
          shortName: 'Combo El Valle IA',
          description:
            'Combo cruzado inteligente: Silpancho Clásico (200g carne) + Jarra Garapiña 1L con margen global 52.8%.',
          price: 45.0,
          previousCost: 21.0,
          overheadCost: 4.8,
          category: 'combos',
          station: 'cocina',
          imageUrl: IMG_SILPANCHO,
          imageAlt: 'Combo Silpancho Tradicional con Jarra de Garapiña',
          unitsSoldToday: 0,
          isPromoCombo: true,
          recipe: [
            { inventoryId: 'inv-carne', amount: 200, label: 'Carne de res (Pulpa)' },
            { inventoryId: 'inv-arroz', amount: 150, label: 'Arroz Grano de Oro' },
            { inventoryId: 'inv-papa', amount: 230, label: 'Papa Imilla dorada' },
            { inventoryId: 'inv-huevo', amount: 1, label: 'Huevo de granja' },
            { inventoryId: 'inv-naranja', amount: 200, label: 'Cítrico Garapiña' },
            { inventoryId: 'inv-azucar', amount: 60, label: 'Azúcar Garapiña' },
          ],
        });
      }
      return updated;
    });

    setAiStrategyApplied(true);
    pushToast(
      '¡Estrategia IA Aplicada!',
      'Receta Silpancho reajustada (200g carne + 30g papa) y Combo con Garapiña habilitado en el POS a Bs 45.00.',
      'success'
    );
  };

  const runGeminiAnalysis = async (question?: string) => {
    setGeminiLoading(true);
    setGeminiError(null);
    try {
      const snapshot = {
        criticalInventory: inventory
          .filter((i) => getStockStatus(i) !== 'correcto')
          .map((i) => ({
            name: i.name,
            stock: `${i.stock} ${i.unit}`,
            minStock: `${i.minStock} ${i.unit}`,
            unitPrice: `${i.unitPrice} ${i.costUnitLabel}`,
            previousUnitPrice: `${i.previousUnitPrice} ${i.costUnitLabel}`,
          })),
        dishes: menu.map((m) => {
          const fin = getDishFinancials(m);
          return {
            name: m.name,
            priceBs: m.price,
            costBs: fin.currentCost,
            marginPct: fin.grossMarginPct,
            unitsSoldToday: m.unitsSoldToday,
          };
        }),
        activeOrdersCount: orders.filter(
          (o) => o.kitchenStatus !== 'entregado' || o.barStatus !== 'entregado'
        ).length,
      };

      const res = await fetch('/api/copilot/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ snapshot, question }),
      });

      const data = (await res.json()) as {
        analysis?: GeminiAnalysisResult;
        error?: string;
      };

      if (!res.ok || data.error) {
        setGeminiError(data.error || 'Error al analizar con Gemini.');
        return;
      }

      if (data.analysis) {
        setGeminiAnalysis(data.analysis);
      }
    } catch (err: unknown) {
      setGeminiError(
        err instanceof Error ? err.message : 'Error de red al consultar Copiloto IA.'
      );
    } finally {
      setGeminiLoading(false);
    }
  };

  const resetDemoData = () => {
    forceNextPush(); // la restauración reemplaza también el estado compartido
    localStorage.removeItem(STORAGE_KEY);
    setMenu(INITIAL_MENU);
    setInventory(INITIAL_INVENTORY);
    setOrders(INITIAL_ORDERS);
    setOfflineQueue([]);
    setSuppliers(INITIAL_SUPPLIERS);
    setBeefPriceHistory(INITIAL_BEEF_PRICE_HISTORY);
    setSuggestions(INITIAL_SUGGESTIONS);
    setNextOrderId(105);
    setAiStrategyApplied(false);
    setGeminiAnalysis(null);
    setGeminiError(null);
    pushToast('Datos Restaurados', 'Estado inicial de demostración restablecido.', 'info');
  };

  return (
    <StoreContext.Provider
      value={{
        activeModule,
        setActiveModule,
        kdsView,
        setKdsView,
        adminView,
        setAdminView,
        isCopilotOpen,
        setIsCopilotOpen,
        syncStatus,
        sharedSyncStatus,
        setSyncStatus,
        offlineQueue,
        menu,
        inventory,
        orders,
        suppliers,
        beefPriceHistory,
        suggestions,
        aiStrategyApplied,
        orderMode,
        setOrderMode,
        selectedTable,
        setSelectedTable,
        cart,
        includeTakeawayPackaging,
        setIncludeTakeawayPackaging,
        nextOrderId,
        addToCart,
        decrementCartItem,
        removeCartItem,
        updateCartItemNote,
        clearCart,
        submitOrder,
        advanceStationStage,
        getDishFinancials,
        updateIngredientPrice,
        updateDishPrice,
        updateRecipeAmount,
        adjustInventoryStock,
        addSupplier,
        approvePurchaseSuggestion,
        approveAllSuggestions,
        rejectSuggestion,
        applyAiCopilotStrategy,
        resetDemoData,
        geminiAnalysis,
        geminiLoading,
        geminiError,
        runGeminiAnalysis,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
