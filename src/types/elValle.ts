export type MainModule = 'pos' | 'kds' | 'admin';

export type KdsSubView = 'cocina' | 'barra' | 'cola' | 'despachados';

export type AdminSubView =
  | 'dashboard'
  | 'inventario'
  | 'costos'
  | 'proveedores'
  | 'compras'
  | 'ventas';

export type SyncStatus = 'online' | 'offline' | 'syncing';

export type OrderMode = 'mesa' | 'llevar';

export type StationType = 'cocina' | 'barra';

export type TicketStage = 'pendiente' | 'preparacion' | 'listo' | 'entregado';

export type InventoryCategory =
  | 'carnes'
  | 'verduras'
  | 'abarrotes'
  | 'barra'
  | 'descartables';

export type StockStatus = 'critico' | 'bajo' | 'correcto';

export interface RecipeIngredient {
  inventoryId: string;
  amount: number; // in inventory unit (g, ml, unid)
  label: string;
}

export interface MenuItem {
  id: string;
  code: string;
  name: string;
  shortName: string;
  description: string;
  price: number;
  previousCost: number;
  overheadCost: number; // gas, MO, etc.
  category: 'platos' | 'bebidas' | 'combos';
  station: StationType;
  imageUrl: string;
  imageAlt: string;
  recipe: RecipeIngredient[];
  unitsSoldToday: number;
  isPromoCombo?: boolean;
}

export interface CartItem {
  menuItemId: string;
  quantity: number;
  note: string;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  station: StationType;
  description: string;
  note?: string;
}

export interface Order {
  id: number;
  mode: OrderMode;
  tableNumber?: number;
  waiter: string;
  createdAt: string;
  elapsedMinutes: number;
  items: OrderItem[];
  packagingFee: number;
  total: number;
  paymentMethod: 'efectivo' | 'qr' | 'pendiente';
  kitchenStatus: TicketStage | 'none';
  barStatus: TicketStage | 'none';
  kitchenStartedAt?: string;
  barStartedAt?: string;
  completedAt?: string;
  synced: boolean;
}

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  subtitle: string;
  category: InventoryCategory;
  stock: number;
  minStock: number;
  maxCapacity: number;
  unit: 'g' | 'ml' | 'unid';
  costUnitLabel: string; // e.g. 'Bs/kg', 'Bs/u', 'Bs/@', 'Bs/100u'
  previousUnitPrice: number;
  unitPrice: number; // display unit price (e.g., 56.00 Bs/kg)
  priceDivisorToBaseUnit: number; // e.g., 1000 for kg->g, 11500 for @->g, 100 for 100u->u, 1 for u->u
  lastMovementAmount: string;
  lastMovementSource: string;
  lastMovementTime: string;
  icon: string;
  estimatedPortionsLeft?: string;
  supplierId: string;
}

export interface SupplierProduct {
  inventoryId: string;
  name: string;
  note: string;
  currentPrice: number;
  previousPrice: number;
  unitLabel: string;
}

export interface Supplier {
  id: string;
  name: string;
  badge: string;
  badgeColor: 'success' | 'dinein' | 'warning';
  categoryLabel: string;
  contact: string;
  metricLabel: string;
  metricValue: string;
  updatedAtLabel: string;
  isHighlighted?: boolean;
  highlightNote?: string;
  icon: string;
  products: SupplierProduct[];
}

export interface PriceHistoryPoint {
  week: string;
  date: string;
  price: number;
}

export interface SmartPurchaseSuggestion {
  id: string;
  inventoryId: string;
  title: string;
  subtitle: string;
  sku: string;
  dailyUsageText: string;
  criticalBanner: string;
  velocityBanner: string;
  icon: string;
  traditional: {
    subtitle: string;
    strategy: string;
    quantityLabel: string;
    supplierLabel: string;
    frequencyLabel: string;
    totalCost: number;
    extraTag?: string;
  };
  ai: {
    tag: string;
    efficiencyTag: string;
    quantityNumber: number;
    quantityUnit: string;
    quantityNote: string;
    stockRestoredBaseAmount: number;
    deliveryWindow: string;
    supplierName: string;
    supplierUnitPriceLabel: string;
    supplierVerifiedLabel: string;
    totalCost: number;
    savingsBs: number;
    savingsPct: number;
  };
  reasons: {
    title: string;
    body: string;
    badge?: string;
  }[];
  benefitSummary: string;
  status: 'pendiente' | 'aprobada' | 'rechazada' | 'auto';
}

export interface GeminiAnalysisResult {
  headline: string;
  diagnosis: string;
  traditionalRisk: string;
  recommendations: string[];
  projectedMarginPct: number;
  estimatedSavingsBs: number;
}

export interface ToastMessage {
  id: number;
  title: string;
  message: string;
  tone: 'success' | 'warning' | 'info' | 'danger';
}
