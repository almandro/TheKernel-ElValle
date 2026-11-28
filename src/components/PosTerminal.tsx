import React, { useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { ResilientImage } from './ResilientImage';

type CategoryFilter = 'todos' | 'platos' | 'bebidas' | 'combos';

export const PosTerminal: React.FC = () => {
  const {
    menu,
    orders,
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
    syncStatus,
    offlineQueue,
    aiStrategyApplied,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('todos');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [cashReceived, setCashReceived] = useState<string>('');

  const tables = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  const activeTableNumbers = useMemo(() => {
    const active = new Set<number>();
    orders.forEach((o) => {
      if (
        o.mode === 'mesa' &&
        o.tableNumber &&
        (o.kitchenStatus !== 'entregado' || o.barStatus !== 'entregado')
      ) {
        active.add(o.tableNumber);
      }
    });
    return active;
  }, [orders]);

  const filteredMenu = useMemo(() => {
    return menu.filter((item) => {
      const matchesCat = categoryFilter === 'todos' || item.category === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [menu, categoryFilter, searchQuery]);

  const counts = useMemo(
    () => ({
      todos: menu.length,
      platos: menu.filter((m) => m.category === 'platos').length,
      bebidas: menu.filter((m) => m.category === 'bebidas').length,
      combos: menu.filter((m) => m.category === 'combos').length,
    }),
    [menu]
  );

  const subtotal = useMemo(() => {
    return cart.reduce((sum, c) => {
      const m = menu.find((item) => item.id === c.menuItemId);
      return sum + (m ? m.price * c.quantity : 0);
    }, 0);
  }, [cart, menu]);

  const packagingFee =
    cart.length > 0 && (orderMode === 'llevar' || includeTakeawayPackaging) ? 2.0 : 0;
  const totalAmount = subtotal + packagingFee;

  const totalItemsCount = cart.reduce((sum, c) => sum + c.quantity, 0);

  const handleCheckoutCash = () => {
    if (cart.length === 0) return;
    submitOrder('efectivo');
    setCashReceived('');
    setShowQrModal(false);
  };

  const handleCheckoutQr = () => {
    if (cart.length === 0) return;
    submitOrder('qr');
    setCashReceived('');
    setShowQrModal(false);
  };

  const parsedCash = Number(cashReceived);
  const changeAmount =
    !Number.isNaN(parsedCash) && parsedCash >= totalAmount ? parsedCash - totalAmount : 0;

  return (
    <div className="w-full p-4 md:p-6 flex flex-col lg:flex-row gap-6 select-none max-w-[1680px] mx-auto">
      {/* LEFT COLUMN (65%): Mode, Tables, Search & Product Catalog */}
      <div className="w-full lg:w-[64%] flex flex-col gap-4">
        {/* Offline Warning Banner inside POS if offline */}
        {syncStatus === 'offline' && (
          <div className="bg-status-warning-bg border-2 border-status-warning-border p-3 shadow-[3px_3px_0px_#1C1917] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-status-warning-text">
              <span className="material-symbols-outlined text-[22px]">wifi_off</span>
              <div>
                <div className="font-display text-xs font-extrabold uppercase">
                  Operando en Modo Offline Local
                </div>
                <div className="font-sans text-xs text-text-primary">
                  Las comandas se almacenan localmente ({offlineQueue.length} en cola) y se
                  enviarán al reconectar.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mode & Fast Table Selector */}
        <section className="bg-surface-card border-2 border-border-dark shadow-[4px_4px_0px_#1C1917] p-4 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch">
            <button
              type="button"
              onClick={() => {
                setOrderMode('mesa');
                setIncludeTakeawayPackaging(false);
              }}
              className={`flex-1 min-h-12 px-4 py-2 border-2 border-border-dark font-display text-sm md:text-base font-bold uppercase tracking-wide flex items-center justify-center gap-2 transition-all active:translate-x-0.5 active:translate-y-0.5 cursor-pointer whitespace-nowrap ${
                orderMode === 'mesa'
                  ? 'bg-tag-dinein-bg text-tag-dinein-text shadow-[3px_3px_0px_#1C1917] ring-2 ring-tag-dinein-text'
                  : 'bg-surface-container text-text-secondary hover:bg-surface-container-high'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">restaurant</span>
              <span>En Mesa</span>
              {orderMode === 'mesa' && (
                <span className="ml-1 px-1.5 py-0.5 bg-white/80 border border-tag-dinein-text text-[10px] font-metric-num font-bold">
                  ACTIVO
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setOrderMode('llevar');
                setIncludeTakeawayPackaging(true);
              }}
              className={`flex-1 min-h-12 px-4 py-2 border-2 border-border-dark font-display text-sm md:text-base font-bold uppercase tracking-wide flex items-center justify-center gap-2 transition-all active:translate-x-0.5 active:translate-y-0.5 cursor-pointer whitespace-nowrap ${
                orderMode === 'llevar'
                  ? 'bg-tag-takeaway-bg text-tag-takeaway-text shadow-[3px_3px_0px_#1C1917] ring-2 ring-primary-container'
                  : 'bg-surface-container text-text-secondary hover:bg-surface-container-high'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">takeout_dining</span>
              <span>Para Llevar (+Envases)</span>
              {orderMode === 'llevar' && (
                <span className="ml-1 px-1.5 py-0.5 bg-white/80 border border-tag-takeaway-text text-[10px] font-metric-num font-bold">
                  +2 Bs
                </span>
              )}
            </button>
          </div>

          {orderMode === 'mesa' && (
            <div className="flex items-center gap-2 pt-1 overflow-x-auto pb-1">
              <span className="font-display text-xs font-bold text-text-secondary uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px]">table_bar</span>
                Mesas:
              </span>
              <div className="flex items-center gap-1.5">
                {tables.map((t) => {
                  const isSelected = selectedTable === t;
                  const hasActiveOrder = activeTableNumbers.has(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setSelectedTable(t)}
                      className={`relative w-11 h-10 shrink-0 border-2 border-border-dark font-display text-xs font-extrabold transition-all active:translate-x-0.5 active:translate-y-0.5 cursor-pointer ${
                        isSelected
                          ? 'bg-primary-container text-on-primary-container shadow-[2px_2px_0px_#1C1917] ring-2 ring-primary-container'
                          : 'bg-surface-container text-text-primary hover:bg-surface-container-high shadow-[2px_2px_0px_#1C1917]'
                      }`}
                    >
                      M{t}
                      {hasActiveOrder && (
                        <span
                          title="Mesa con comanda activa en Cocina/Barra"
                          className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-secondary-container border border-border-dark"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Search & Category Filters */}
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
          <div className="relative w-full sm:flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por código o nombre (Ej: Silpancho)..."
              className="w-full min-h-11 pl-10 pr-8 bg-surface-card border-2 border-border-dark text-text-primary font-sans text-sm focus:outline-none focus:shadow-[2px_2px_0px_#1C1917] placeholder:text-text-secondary"
            />
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-text-secondary text-[20px]">
              search
            </span>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 shrink-0">
            <button
              type="button"
              onClick={() => setCategoryFilter('todos')}
              className={`min-h-11 px-3 py-1.5 border-2 border-border-dark font-display text-xs font-bold uppercase tracking-wide shadow-[2px_2px_0px_#1C1917] whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === 'todos'
                  ? 'bg-border-dark text-white'
                  : 'bg-surface-card text-text-primary hover:bg-surface-container-high'
              }`}
            >
              Todos ({counts.todos})
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter('platos')}
              className={`min-h-11 px-3 py-1.5 border-2 border-border-dark font-display text-xs font-bold uppercase tracking-wide shadow-[2px_2px_0px_#1C1917] whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === 'platos'
                  ? 'bg-border-dark text-white'
                  : 'bg-surface-card text-text-primary hover:bg-surface-container-high'
              }`}
            >
              Platos Fuertes ({counts.platos})
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter('bebidas')}
              className={`min-h-11 px-3 py-1.5 border-2 border-border-dark font-display text-xs font-bold uppercase tracking-wide shadow-[2px_2px_0px_#1C1917] whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === 'bebidas'
                  ? 'bg-border-dark text-white'
                  : 'bg-surface-card text-text-primary hover:bg-surface-container-high'
              }`}
            >
              Bebidas ({counts.bebidas})
            </button>
            {counts.combos > 0 && (
              <button
                type="button"
                onClick={() => setCategoryFilter('combos')}
                className={`min-h-11 px-3 py-1.5 border-2 border-border-dark font-display text-xs font-bold uppercase tracking-wide shadow-[2px_2px_0px_#1C1917] whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1 ${
                  categoryFilter === 'combos'
                    ? 'bg-tertiary text-white'
                    : 'bg-ai-surface text-tertiary hover:bg-tertiary-fixed'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]">auto_awesome</span>
                Combos IA ({counts.combos})
              </button>
            )}
          </div>
        </div>

        {/* AI Combo Active Banner */}
        {aiStrategyApplied && (
          <div className="bg-ai-surface border-2 border-tertiary p-2.5 shadow-[2px_2px_0px_#1C1917] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-tertiary">
              <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
              <span className="font-display text-xs font-bold">
                Estrategia Copiloto IA activa: Combo Silpancho + Jarra Garapiña (Bs 45.00) disponible en
                catálogo.
              </span>
            </div>
          </div>
        )}

        {/* Neo-Brutalist Product Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-6">
          {filteredMenu.map((item) => {
            const inCart = cart.find((c) => c.menuItemId === item.id);
            const isKitchen = item.station === 'cocina';
            return (
              <div
                key={item.id}
                className={`bg-surface-card border-2 border-border-dark shadow-[4px_4px_0px_#1C1917] flex flex-col justify-between overflow-hidden ${
                  item.isPromoCombo ? 'ring-2 ring-tertiary' : ''
                }`}
              >
                <div className="relative w-full h-36 bg-surface-container border-b-2 border-border-dark overflow-hidden">
                  <ResilientImage
                    src={item.imageUrl}
                    alt={item.imageAlt}
                    className="w-full h-full object-cover"
                    fallbackIcon={isKitchen ? 'restaurant' : 'local_bar'}
                    fallbackLabel={item.shortName}
                  />
                  <span
                    className={`absolute top-2 left-2 border-2 px-2 py-0.5 font-display text-[11px] uppercase font-extrabold flex items-center gap-1 shadow-[2px_2px_0px_#1C1917] ${
                      isKitchen
                        ? 'bg-status-danger-bg text-status-danger-text border-status-danger-border'
                        : 'bg-ai-surface text-tertiary border-tertiary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]">
                      {isKitchen ? 'local_fire_department' : 'local_bar'}
                    </span>
                    {isKitchen ? 'Cocina' : 'Barra'}
                  </span>

                  {item.isPromoCombo && (
                    <span className="absolute top-2 right-2 bg-tertiary text-on-tertiary border-2 border-border-dark px-2 py-0.5 font-display text-[10px] font-extrabold uppercase shadow-[2px_2px_0px_#1C1917]">
                      Combo IA
                    </span>
                  )}

                  <span className="absolute bottom-2 right-2 bg-border-dark text-white font-metric-num text-xs font-bold px-1.5 py-0.5 uppercase">
                    {item.code}
                  </span>
                </div>

                <div className="p-3.5 flex flex-col flex-1 justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-extrabold text-text-primary uppercase tracking-tight leading-snug">
                      {item.name}
                    </h3>
                    <p className="font-sans text-xs text-text-secondary mt-1 line-clamp-2">
                      {item.description}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t-2 border-surface-container flex items-center justify-between gap-2">
                    <div className="flex flex-col">
                      <span className="font-display text-[10px] font-bold text-text-secondary uppercase">
                        Precio Unit.
                      </span>
                      <span className="font-metric-num text-lg font-extrabold text-primary tabular-nums">
                        Bs {item.price.toFixed(2)}
                      </span>
                    </div>

                    {inCart ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => decrementCartItem(item.id)}
                          className="w-10 h-10 border-2 border-border-dark bg-surface-container hover:bg-surface-container-high font-display text-lg font-extrabold flex items-center justify-center shadow-[2px_2px_0px_#1C1917] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
                        >
                          −
                        </button>
                        <span className="w-8 text-center font-metric-num text-base font-extrabold text-text-primary">
                          {inCart.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => addToCart(item.id)}
                          className="w-10 h-10 border-2 border-border-dark bg-primary-container text-on-primary font-display text-lg font-extrabold flex items-center justify-center shadow-[2px_2px_0px_#1C1917] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => addToCart(item.id)}
                        className="min-h-11 px-3.5 py-1.5 border-2 border-border-dark bg-primary-container hover:bg-primary text-on-primary-container font-display text-xs font-extrabold uppercase tracking-wide flex items-center justify-center gap-1 shadow-[2px_2px_0px_#1C1917] active:translate-x-0.5 active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
                      >
                        <span className="material-symbols-outlined text-[18px]">add_circle</span>
                        <span>+ Agregar</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {filteredMenu.length === 0 && (
            <div className="col-span-full bg-surface-card border-2 border-border-dark p-8 text-center shadow-[4px_4px_0px_#1C1917]">
              <span className="material-symbols-outlined text-4xl text-text-secondary">
                search_off
              </span>
              <p className="font-display text-sm font-bold text-text-primary mt-2">
                No se encontraron platos con "{searchQuery}"
              </p>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN (36%): Sticky Active Ticket & Quick Checkout */}
      <div className="w-full lg:w-[36%]">
        <aside className="lg:sticky lg:top-20 bg-surface-card border-2 border-border-dark shadow-[4px_4px_0px_#1C1917] flex flex-col">
          {/* Ticket Header */}
          <div className="p-4 bg-surface-container border-b-2 border-border-dark flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-extrabold text-text-primary uppercase">
                  Pedido #{nextOrderId}
                </span>
                <span
                  className={`px-2 py-0.5 border border-border-dark font-display text-[11px] font-extrabold uppercase ${
                    orderMode === 'mesa'
                      ? 'bg-tag-dinein-bg text-tag-dinein-text'
                      : 'bg-tag-takeaway-bg text-tag-takeaway-text'
                  }`}
                >
                  {orderMode === 'mesa' ? `Mesa ${selectedTable}` : 'Para Llevar'}
                </span>
              </div>
              <div className="font-sans text-xs text-text-secondary mt-0.5">
                Mesero: Grover C. • {totalItemsCount} ítem(s) en comanda
              </div>
            </div>

            {cart.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                title="Vaciar comanda"
                className="px-2 py-1 border-2 border-border-dark bg-surface-card hover:bg-status-danger-bg hover:text-status-danger-text font-display text-[11px] font-bold uppercase cursor-pointer"
              >
                Limpiar
              </button>
            )}
          </div>

          {/* Ticket Items */}
          <div className="p-4 flex flex-col gap-3 max-h-[380px] overflow-y-auto">
            {cart.length === 0 ? (
              <div className="py-10 text-center text-text-secondary flex flex-col items-center gap-2">
                <span className="material-symbols-outlined text-4xl">receipt_long</span>
                <p className="font-display text-sm font-bold uppercase text-text-primary">
                  Comanda vacía
                </p>
                <p className="font-sans text-xs max-w-xs">
                  Toca "+ Agregar" en cualquier plato o bebida del catálogo para armar la comanda.
                </p>
              </div>
            ) : (
              cart.map((c) => {
                const item = menu.find((m) => m.id === c.menuItemId);
                if (!item) return null;
                const isEditingNote = editingNoteId === item.id;
                return (
                  <div
                    key={item.id}
                    className="p-2.5 bg-surface-container-low border-2 border-border-dark flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-display font-bold uppercase border ${
                              item.station === 'cocina'
                                ? 'bg-status-danger-bg text-status-danger-text border-status-danger-border'
                                : 'bg-ai-surface text-tertiary border-tertiary'
                            }`}
                          >
                            {item.station === 'cocina' ? 'Cocina' : 'Barra'}
                          </span>
                          <span className="font-display text-sm font-extrabold text-text-primary truncate">
                            {item.shortName}
                          </span>
                        </div>
                        <span className="font-metric-num text-xs text-text-secondary">
                          Bs {item.price.toFixed(2)} c/u
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => decrementCartItem(item.id)}
                          className="w-7 h-7 border border-border-dark bg-surface-card hover:bg-surface-container-high font-display font-bold text-sm cursor-pointer"
                        >
                          −
                        </button>
                        <span className="w-6 text-center font-metric-num text-sm font-bold">
                          {c.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => addToCart(item.id)}
                          className="w-7 h-7 border border-border-dark bg-surface-card hover:bg-surface-container-high font-display font-bold text-sm cursor-pointer"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCartItem(item.id)}
                          className="w-7 h-7 ml-1 border border-border-dark bg-surface-card hover:bg-status-danger-bg text-status-danger-text flex items-center justify-center cursor-pointer"
                          aria-label="Eliminar ítem"
                        >
                          <span className="material-symbols-outlined text-[15px]">delete</span>
                        </button>
                      </div>
                    </div>

                    {/* Note Preview or Editor */}
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-surface-container-high">
                      {isEditingNote ? (
                        <div className="flex items-center gap-1.5 w-full">
                          <input
                            type="text"
                            value={c.note}
                            onChange={(e) => updateCartItemNote(item.id, e.target.value)}
                            placeholder="Ej: Sin cebolla, yema cocida, sin hielo..."
                            className="flex-1 px-2 py-1 text-xs bg-surface-card border border-border-dark focus:outline-none"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => setEditingNoteId(null)}
                            className="px-2 py-1 bg-border-dark text-white font-display text-[10px] font-bold uppercase cursor-pointer"
                          >
                            OK
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="font-sans text-xs text-text-secondary italic truncate">
                            {c.note ? `Nota: ${c.note}` : 'Sin notas especiales'}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setEditingNoteId(item.id)}
                              className="font-display text-[11px] font-bold text-primary hover:underline cursor-pointer"
                            >
                              {c.note ? 'Editar nota' : '+ Nota'}
                            </button>
                            <span className="font-metric-num text-sm font-extrabold text-text-primary tabular-nums">
                              Bs {(item.price * c.quantity).toFixed(2)}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Packaging Fee & Summary */}
          <div className="p-4 border-t-2 border-border-dark bg-surface-container-low flex flex-col gap-3">
            <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={orderMode === 'llevar' || includeTakeawayPackaging}
                  onChange={(e) => setIncludeTakeawayPackaging(e.target.checked)}
                  className="w-4 h-4 accent-primary cursor-pointer"
                />
                <span className="font-display text-xs font-bold text-text-primary uppercase">
                  Envases desechables térmicos
                </span>
              </div>
              <span className="font-metric-num text-xs font-bold text-text-secondary">
                +{packagingFee.toFixed(2)} Bs
              </span>
            </label>

            <div className="flex items-center justify-between pt-2 border-t-2 border-border-dark">
              <div className="flex flex-col">
                <span className="font-display text-xs font-extrabold uppercase text-text-secondary">
                  Total a Cobrar
                </span>
                <span className="font-sans text-[11px] text-text-secondary">
                  Subtotal Bs {subtotal.toFixed(2)}
                </span>
              </div>
              <span className="font-metric-num text-2xl font-extrabold text-primary tabular-nums">
                Bs {totalAmount.toFixed(2)}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={handleCheckoutCash}
                className="min-h-12 px-3 py-2 border-2 border-border-dark bg-primary-container hover:bg-primary disabled:opacity-40 text-on-primary font-display text-xs font-extrabold uppercase tracking-wide flex items-center justify-center gap-1.5 shadow-[3px_3px_0px_#1C1917] active:translate-x-0.5 active:translate-y-0.5 transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[19px]">send</span>
                <span>Enviar Pedido</span>
              </button>

              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() => setShowQrModal(true)}
                className="min-h-12 px-3 py-2 border-2 border-border-dark bg-secondary-container hover:bg-secondary-fixed-dim disabled:opacity-40 text-on-secondary-fixed font-display text-xs font-extrabold uppercase tracking-wide flex items-center justify-center gap-1.5 shadow-[3px_3px_0px_#1C1917] active:translate-x-0.5 active:translate-y-0.5 transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[19px]">qr_code_2</span>
                <span>Cobro Rápido / QR</span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Quick Checkout / QR Simple Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-border-dark/60">
          <div className="w-full max-w-md bg-surface-card border-2 border-border-dark shadow-[8px_8px_0px_#1C1917] p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b-2 border-border-dark pb-3">
              <div>
                <h3 className="font-display text-lg font-extrabold uppercase text-text-primary">
                  Cobro Rápido — Pedido #{nextOrderId}
                </h3>
                <p className="font-sans text-xs text-text-secondary">
                  {orderMode === 'mesa' ? `Mesa ${selectedTable}` : 'Para Llevar'} • El Valle CBBA
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="w-8 h-8 border-2 border-border-dark bg-surface-container flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="p-3 bg-surface-container-low border-2 border-border-dark flex items-center justify-between">
              <span className="font-display text-xs font-bold uppercase text-text-secondary">
                Monto Total
              </span>
              <span className="font-metric-num text-2xl font-extrabold text-primary tabular-nums">
                Bs {totalAmount.toFixed(2)}
              </span>
            </div>

            {/* Cash change helper */}
            <div className="p-3 bg-surface-canvas border-2 border-border-dark flex flex-col gap-2">
              <label className="font-display text-xs font-bold uppercase text-text-primary">
                Pago en Efectivo (Bs)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  placeholder={`Ej: ${Math.ceil(totalAmount / 10) * 10}`}
                  className="flex-1 px-3 py-2 bg-surface-card border-2 border-border-dark font-metric-num text-sm font-bold focus:outline-none"
                />
                <div className="px-3 py-2 bg-status-success-bg border-2 border-status-success-border font-metric-num text-xs font-bold text-status-success-text">
                  Cambio: Bs {changeAmount.toFixed(2)}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCheckoutCash}
                className="w-full min-h-11 mt-1 bg-primary-container hover:bg-primary text-on-primary border-2 border-border-dark font-display text-xs font-extrabold uppercase shadow-[3px_3px_0px_#1C1917] cursor-pointer"
              >
                Confirmar Efectivo y Enviar a Cocina/Barra
              </button>
            </div>

            {/* QR Simple */}
            <div className="p-3 bg-ai-surface border-2 border-tertiary flex items-center justify-between gap-3">
              <div className="w-16 h-16 bg-white border-2 border-border-dark flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-4xl text-border-dark">
                  qr_code_2
                </span>
              </div>
              <div className="flex-1">
                <div className="font-display text-xs font-extrabold uppercase text-tertiary">
                  QR Simple Bolivia (Interoperable)
                </div>
                <p className="font-sans text-[11px] text-text-secondary mt-0.5">
                  Escaneo instantáneo por Bs {totalAmount.toFixed(2)} sin comisiones.
                </p>
                <button
                  type="button"
                  onClick={handleCheckoutQr}
                  className="mt-2 w-full py-2 px-3 bg-tertiary hover:bg-tertiary-container text-white border-2 border-border-dark font-display text-xs font-extrabold uppercase shadow-[2px_2px_0px_#1C1917] cursor-pointer"
                >
                  Confirmar Pago QR y Enviar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
