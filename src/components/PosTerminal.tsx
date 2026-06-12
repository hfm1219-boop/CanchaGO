import React, { useState, useEffect } from "react";
import { api } from "../api";
import { Account, Product, ProductCategory, AccountLine, PaymentMethod, AccountParticipant, CashShift } from "../types";
import { 
  Plus, Search, ShoppingCart, UserPlus, Receipt, CreditCard, 
  Trash2, Split, CheckSquare, Coins, ChevronRight, AlertCircle, Sparkles 
} from "lucide-react";
import ReceiptModal from "./ReceiptModal";

interface PosTerminalProps {
  currentUser: any;
  activeShift: CashShift | null;
  onRefreshShift: () => void;
  refreshTrigger: number;
}

export default function PosTerminal({ currentUser, activeShift, onRefreshShift, refreshTrigger }: PosTerminalProps) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  
  // Estado de carga y errores
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Categoría seleccionada para filtrar productos en venta rápida
  const [activeCategorySlug, setActiveCategorySlug] = useState<string>("todos");

  // Creación de Cuenta Manual
  const [isNewAccountModalOpen, setIsNewAccountModalOpen] = useState(false);
  const [newAccountName, setNewAccountName] = useState("");

  // Estado división de cuentas
  const [isSplitMode, setIsSplitMode] = useState(false);
  const [splitCount, setSplitCount] = useState<number>(4);
  const [participantNames, setParticipantNames] = useState<string[]>(["Jugador 1", "Jugador 2", "Jugador 3", "Jugador 4"]);

  // Estado cobro/pago
  const [showPaymentPanel, setShowPaymentPanel] = useState(false);
  const [selectedParticipantId, setSelectedParticipantId] = useState<string | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const [paymentRef, setPaymentRef] = useState("");

  // Estado del recibo digital final para impresión/descarga
  const [completedAccountId, setCompletedAccountId] = useState<string | null>(null);

  const selectedAccount = accounts.find(a => a.id === selectedAccountId);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [accountsData, productsData, categoriesData] = await Promise.all([
        api.getAccounts(),
        api.getProducts(),
        api.getProductCategories()
      ]);
      
      // Filtrar y ordenar cuentas abiertas arriba
      const activeAccounts = accountsData.filter((a: Account) => a.status === "open" || a.status === "collecting");
      setAccounts(accountsData);
      setProducts(productsData.filter((p: any) => p.is_active));
      setCategories(categoriesData);

      // Autoseleccionar la primera cuenta activa si hay y ninguna está seleccionada
      if (activeAccounts.length > 0 && !selectedAccountId) {
        setSelectedAccountId(activeAccounts[0].id);
      }
    } catch (err: any) {
      setError(err.message || "Error cargando la terminal POS.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [refreshTrigger]);

  const handleCreateManualAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccountName.trim()) return;
    try {
      setError(null);
      const newAcc = await api.createAccount({
        visible_name: newAccountName.trim(),
        opened_by_user_id: currentUser?.id
      });
      setNewAccountName("");
      setIsNewAccountModalOpen(false);
      await loadData();
      setSelectedAccountId(newAcc.id);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleAddProduct = async (product: Product) => {
    if (!selectedAccountId) return;
    try {
      setError(null);
      const updatedAccount = await api.addAccountLine(selectedAccountId, {
        product_id: product.id,
        line_type: "bar_product",
        description: product.name,
        quantity: 1, // Suma uno por click
        unit_price: product.sale_price,
        created_by_user_id: currentUser?.id
      });
      
      // Actualizar listado local de cuentas
      setAccounts(prev => prev.map(a => a.id === selectedAccountId ? updatedAccount : a));
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteLine = async (lineId: string) => {
    if (!selectedAccountId) return;
    try {
      setError(null);
      const updatedAccount = await api.deleteAccountLine(selectedAccountId, lineId);
      setAccounts(prev => prev.map(a => a.id === selectedAccountId ? updatedAccount : a));
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Dividir equitativamente
  const handleSplitAccount = async () => {
    if (!selectedAccountId || !selectedAccount) return;
    try {
      setError(null);
      const names = participantNames.slice(0, splitCount);
      const updatedAccount = await api.splitAccount(selectedAccountId, {
        participants_count: splitCount,
        names
      });
      setAccounts(prev => prev.map(a => a.id === selectedAccountId ? updatedAccount : a));
      setIsSplitMode(false);
      setShowPaymentPanel(true);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleParticipantSelect = (partId: string | null) => {
    setSelectedParticipantId(partId);
    if (!selectedAccount) return;
    
    if (partId) {
      const part = selectedAccount.participants.find(p => p.id === partId);
      if (part) {
        setPaymentAmount(Math.round(part.balance_due).toString());
      }
    } else {
      setPaymentAmount(Math.round(selectedAccount.balance_due).toString());
    }
  };

  const handleProcessPayment = async () => {
    if (!selectedAccountId || !selectedAccount) return;
    const amountNum = Number(paymentAmount);
    
    if (isNaN(amountNum) || amountNum <= 0) {
      setError("Monto de pago inválido");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      
      const updatedAccount = await api.addPayment(selectedAccountId, {
        amount: amountNum,
        payment_method: paymentMethod,
        reference: paymentRef,
        participant_id: selectedParticipantId,
        received_by_user_id: currentUser?.id
      });

      // Actualizar listado local de cuentas
      setAccounts(prev => prev.map(a => a.id === selectedAccountId ? updatedAccount : a));
      
      // Limpieza panel cobro
      setPaymentAmount("");
      setPaymentRef("");
      setSelectedParticipantId(null);
      onRefreshShift(); // Refrescar saldo caja turno

      if (updatedAccount.balance_due <= 0) {
        setShowPaymentPanel(false);
      }
    } catch (err: any) {
      setError(err.message || "Error procesando el cobro");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinalizeAccountClose = async () => {
    if (!selectedAccountId || !selectedAccount) return;
    if (selectedAccount.balance_due > 0) {
      setError("No se permite cerrar la cuenta comercial si tiene saldo restante debido.");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      
      await api.closeAccount(selectedAccountId, currentUser?.id);
      
      // Almacenar id para abrir modal de recibo digital
      setCompletedAccountId(selectedAccountId);
      
      // Quitar de selección actual
      setSelectedAccountId(null);
      await loadData();
    } catch (err: any) {
      setError(err.message || "Error al registrar cierre.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelAccount = async (reason: string) => {
    if (!selectedAccountId) return;
    try {
      setSubmitting(true);
      setError(null);
      await api.cancelAccount(selectedAccountId, reason, currentUser?.id);
      setSelectedAccountId(null);
      await loadData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSplitCountChange = (count: number) => {
    setSplitCount(count);
    const newNames = [...participantNames];
    for (let i = 0; i < count; i++) {
      if (!newNames[i]) {
        newNames[i] = `Jugador ${i + 1}`;
      }
    }
    setParticipantNames(newNames);
  };

  const filteredProducts = activeCategorySlug === "todos"
    ? products
    : products.filter(p => {
        const cat = categories.find(c => c.id === p.category_id);
        return cat && cat.slug === activeCategorySlug;
      });

  const activeAccounts = accounts.filter(a => a.status === "open" || a.status === "collecting");

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in-slide" id="pos-module">
      
      {/* SECCIÓN IZQUIERDA: LISTA DE CUENTAS ABIERTAS Y SELECCIÓN DE PRODUCTOS */}
      <div className="lg:col-span-2 space-y-5">
        
        {/* Cabecera Cuentas */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-premium">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-indigo-600" />
                Cuentas Abiertas en Mesa / Cancha
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                Cuentas vigentes del club. Puedes abrir una manual independiente para bar.
              </p>
            </div>
            <button
              onClick={() => setIsNewAccountModalOpen(true)}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white rounded-lg flex items-center gap-1 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Abrir Cuenta Manual
            </button>
          </div>

          {activeAccounts.length === 0 ? (
            <div className="text-center py-6 text-xs text-gray-400 font-medium border border-dashed border-gray-100 rounded-xl bg-gray-50/50">
              No hay cuentas abiertas en este momento. Abre una reserva en curso o crea una manual.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-48 overflow-y-auto pr-1">
              {activeAccounts.map((acc) => {
                const isSelected = acc.id === selectedAccountId;
                return (
                  <button
                    key={acc.id}
                    onClick={() => {
                      setSelectedAccountId(acc.id);
                      setIsSplitMode(false);
                      setShowPaymentPanel(false);
                      setError(null);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all relative flex flex-col justify-between cursor-pointer ${
                      isSelected 
                        ? "bg-indigo-600 border-indigo-600 text-white shadow-xs" 
                        : "bg-white border-gray-200 text-gray-800 hover:bg-slate-50"
                    }`}
                  >
                    <div className="truncate font-semibold text-xs pr-4">{acc.visible_name}</div>
                    
                    <div className="flex justify-between items-center mt-2">
                      <span className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded-full ${
                        isSelected 
                          ? "bg-indigo-500/50 text-white" 
                          : acc.status === "collecting" ? "bg-amber-100 text-amber-800" : "bg-emerald-50 text-emerald-700"
                      }`}>
                        {acc.status === "collecting" ? "En Cobro" : "Abierta"}
                      </span>
                      <span className="font-mono font-bold text-xs">
                        ${Math.round(acc.total).toLocaleString()}
                      </span>
                    </div>

                    {acc.balance_due > 0 && acc.status === "collecting" && (
                      <span className="absolute top-2 right-2 w-2 h-2 bg-amber-500 rounded-full animate-ping"></span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* TERMINAL DE PRODUCTOS TÁCTIL (Módulo 7) */}
        {selectedAccountId && (
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-premium space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold text-gray-900 text-sm flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                Venta Rápida Bar e Inventario
              </h3>
              
              <div className="flex items-center gap-1.5 overflow-x-auto text-[10.5px] py-1 border-b border-gray-50">
                <button
                  onClick={() => setActiveCategorySlug("todos")}
                  className={`px-3 py-1 rounded-full font-semibold border transition-all cursor-pointer ${
                    activeCategorySlug === "todos"
                      ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                      : "bg-gray-50 border-gray-100 text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  Todos
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategorySlug(cat.slug)}
                    className={`px-3 py-1 rounded-full font-semibold border transition-all whitespace-nowrap cursor-pointer ${
                      activeCategorySlug === cat.slug
                        ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                        : "bg-gray-50 border-gray-100 text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Grilla Tactil */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {filteredProducts.map((prod) => {
                const tracksStock = prod.tracks_inventory;
                return (
                  <button
                    key={prod.id}
                    onClick={() => handleAddProduct(prod)}
                    className="p-3 bg-slate-50 hover:bg-indigo-50/50 border border-slate-100 hover:border-indigo-150 rounded-xl text-left flex flex-col justify-between min-h-[90px] transition-all cursor-pointer group"
                  >
                    <div className="space-y-0.5">
                      <span className="block text-[10px] text-gray-400 font-bold uppercase">{prod.product_type}</span>
                      <span className="block font-semibold text-gray-800 text-xs truncate group-hover:text-indigo-950">
                        {prod.name}
                      </span>
                    </div>

                    <div className="flex justify-between items-end mt-2 w-full">
                      <span className="font-mono text-xs font-bold text-gray-900">
                        ${prod.sale_price.toLocaleString("es-CO")}
                      </span>
                      {prod.is_alcoholic && (
                        <span className="text-[8px] bg-red-50 text-red-600 font-bold px-1.5 py-0.5 rounded-sm">
                          Alcohol
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* SECCIÓN DERECHA: CARRITO Y LIQUIDACIÓN (Módulos 5, 8, 9) */}
      <div className="lg:col-span-1">
        {selectedAccount ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-premium p-5 space-y-4 sticky top-4 flex flex-col justify-between" style={{ minHeight: "500px" }}>
            
            {/* Cabecera Carrito */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-bold text-indigo-600 uppercase">Detalle y Cobro</span>
                  <h4 className="font-bold text-gray-900 text-sm truncate">{selectedAccount.visible_name}</h4>
                </div>
                <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                  selectedAccount.status === "collecting" ? "bg-amber-100 text-amber-800" : "bg-emerald-50 text-emerald-700"
                }`}>
                  {selectedAccount.status === "collecting" ? "Cobrando" : "Abierta"}
                </span>
              </div>
              <div className="text-[10.5px] text-gray-400 flex justify-between">
                <span>Abierta desde: {new Date(selectedAccount.opened_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                <span className="font-mono font-semibold text-[10px]">ID: {selectedAccount.id.substring(4, 9)}</span>
              </div>
            </div>

            {/* Alertas */}
            {error && (
              <div className="p-2.5 bg-rose-50 border border-rose-100 rounded-lg text-xs text-rose-700 flex items-start gap-1">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* LISTADO DE CONSUMOS */}
            <div className="border-y border-gray-100 py-3 flex-1 overflow-y-auto max-h-60 space-y-2.5 my-2">
              {selectedAccount.lines.length === 0 ? (
                <div className="text-center py-10 text-xs text-gray-400 font-medium">
                  Cuenta vacía. Selecciona consumos en la grilla izquierda.
                </div>
              ) : (
                selectedAccount.lines.map((line) => (
                  <div key={line.id} className="flex justify-between text-xs items-center group">
                    <div className="space-y-0.5 truncate flex-1">
                      <p className="font-medium text-gray-800 truncate">{line.description}</p>
                      <p className="text-[10px] text-gray-400">
                        {line.quantity} u × ${line.unit_price.toLocaleString("es-CO")}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-gray-900 text-xs">
                        ${Math.round(line.total).toLocaleString()}
                      </span>
                      <button
                        onClick={() => handleDeleteLine(line.id)}
                        className="text-gray-300 hover:text-rose-500 p-1 opacity-0 group-hover:opacity-100 sm:opacity-100 transition-opacity"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* TABLA DE TOTALES */}
            <div className="space-y-2 bg-gray-50/50 p-3 rounded-xl border border-gray-100">
              <div className="flex justify-between text-xs text-gray-500">
                <span>Subtotal</span>
                <span>${Math.round(selectedAccount.subtotal).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-xs text-gray-900 font-bold border-t border-gray-100 pt-2 text-sm">
                <span>Total a Pagar</span>
                <span>${Math.round(selectedAccount.total).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-xs text-emerald-600 font-semibold">
                <span>Abonado</span>
                <span>${Math.round(selectedAccount.paid_total).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-xs text-indigo-700 font-bold">
                <span>Saldo Pendiente</span>
                <span className="font-mono font-bold text-sm">${Math.round(selectedAccount.balance_due).toLocaleString()}</span>
              </div>
            </div>

            {/* MECANISMO DE CONTROL DE DIVISION */}
            {selectedAccount.lines.length > 0 && selectedAccount.balance_due > 0 && (
              <div className="space-y-2 pt-2">
                {!isSplitMode && !showPaymentPanel && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setIsSplitMode(true)}
                      className="p-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Split className="w-3.5 h-3.5" />
                      Dividir Cuenta
                    </button>
                    <button
                      onClick={() => {
                        setShowPaymentPanel(true);
                        setSelectedParticipantId(null);
                        setPaymentAmount(Math.round(selectedAccount.balance_due).toString());
                      }}
                      className="p-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Coins className="w-3.5 h-3.5" />
                      Liquidar Entera
                    </button>
                  </div>
                )}

                {/* MODAL / PANEL DE INPUT DIVISOR SIMPLE */}
                {isSplitMode && (
                  <div className="p-3 bg-slate-50 rounded-xl space-y-3.5 border border-slate-100">
                    <span className="block text-[10px] uppercase font-bold text-gray-500 flex items-center gap-1">
                      <Split className="w-3.5 h-3.5 text-indigo-600" />
                      Configurar División Equitativa
                    </span>
                    <div className="space-y-1">
                      <label className="text-[10px] text-gray-500 block">Número de Participantes ({splitCount})</label>
                      <div className="flex gap-1.5">
                        {[2, 3, 4, 5, 6].map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => handleSplitCountChange(num)}
                            className={`flex-1 py-1 text-xs font-extrabold rounded-md border ${
                              splitCount === num 
                                ? "bg-indigo-600 border-indigo-600 text-white shadow-xs" 
                                : "bg-white border-gray-200 text-gray-700 hover:bg-gray-100"
                            }`}
                          >
                            {num}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      <label className="text-[10px] text-gray-500 block">Nombres de Jugadores</label>
                      {Array.from({ length: splitCount }).map((_, idx) => (
                        <input
                          key={idx}
                          type="text"
                          className="w-full text-xs p-1.5 border border-gray-200 rounded-md bg-white focus:outline-none"
                          placeholder={`Jugador ${idx + 1}`}
                          value={participantNames[idx] || ""}
                          onChange={(e) => {
                            const updated = [...participantNames];
                            updated[idx] = e.target.value;
                            setParticipantNames(updated);
                          }}
                        />
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setIsSplitMode(false)}
                        className="py-1.5 bg-white border border-gray-200 text-gray-600 text-xs font-semibold rounded-md"
                      >
                        Cancelar
                      </button>
                      <button
                        onClick={handleSplitAccount}
                        className="py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-md"
                      >
                        Aplicar División
                      </button>
                    </div>
                  </div>
                )}

                {/* PANEL DE REGISTRO DE PAGOS PARCIALES */}
                {showPaymentPanel && (
                  <div className="p-3 bg-indigo-50/50 rounded-xl space-y-3 border border-indigo-100/50">
                    <div className="flex justify-between items-center">
                      <span className="block text-[10px] uppercase font-bold text-indigo-900">Aplicar Cobro Manual</span>
                      <button 
                        onClick={() => setShowPaymentPanel(false)} 
                        className="text-[10.5px] text-gray-400 hover:text-gray-600"
                      >
                        Cerrar panel
                      </button>
                    </div>

                    {/* Mostrar participantes si aplica */}
                    {selectedAccount.participants.length > 0 && (
                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 block">Selecciona Jugador a abonar</label>
                        <div className="flex flex-col gap-1 max-h-28 overflow-y-auto bg-white p-1 rounded-lg border border-indigo-100/50">
                          {selectedAccount.participants.map((p) => {
                            const isPaid = p.balance_due <= 0.5;
                            return (
                              <button
                                key={p.id}
                                onClick={() => handleParticipantSelect(p.id)}
                                className={`p-1.5 text-left rounded-md text-xs flex justify-between ${
                                  selectedParticipantId === p.id 
                                    ? "bg-indigo-600 text-white" 
                                    : isPaid ? "bg-emerald-50 text-emerald-700 opacity-60" : "hover:bg-slate-50 text-gray-700"
                                }`}
                              >
                                <span>{p.name} {isPaid && "✓"}</span>
                                <span className="font-mono font-bold">${Math.round(p.balance_due).toLocaleString()}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Métodos de Pago */}
                    <div className="space-y-1 bg-white p-2 rounded-lg border border-indigo-100/30">
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { key: PaymentMethod.CASH, label: "Efectivo", icon: "💵" },
                          { key: PaymentMethod.NEQUI, label: "Nequi", icon: "📱" },
                          { key: PaymentMethod.BANK_TRANSFER, label: "Transf", icon: "🏦" },
                          { key: PaymentMethod.DEBIT_CARD, label: "Débito", icon: "💳" },
                          { key: PaymentMethod.CREDIT_CARD, label: "Crédito", icon: "💳" },
                          { key: PaymentMethod.OTHER, label: "Otro", icon: "⚙️" },
                        ].map((m) => (
                          <button
                            key={m.key}
                            onClick={() => setPaymentMethod(m.key)}
                            className={`p-1 text-[10px] font-bold rounded-md border flex flex-col items-center justify-center ${
                              paymentMethod === m.key 
                                ? "bg-indigo-600 border-indigo-600 text-white" 
                                : "bg-white border-gray-150 text-gray-600 hover:bg-slate-50"
                            }`}
                          >
                            <span>{m.icon}</span>
                            <span>{m.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Inputs de Cobro */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-gray-500 block">Pesos o Importe *</label>
                        <input
                          type="number"
                          className="w-full text-xs p-1.5 border border-indigo-200 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          value={paymentAmount}
                          onChange={(e) => setPaymentAmount(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-500 block">Referencia (opc)</label>
                        <input
                          type="text"
                          className="w-full text-xs p-1.5 border border-indigo-200 bg-white rounded-md focus:outline-none"
                          placeholder="Aprobación / Comprobante"
                          value={paymentRef}
                          onChange={(e) => setPaymentRef(e.target.value)}
                        />
                      </div>
                    </div>

                    {!activeShift ? (
                      <div className="p-2 bg-amber-50 text-amber-800 text-[10.5px] rounded-lg">
                        ⚠️ No es posible registrar abonos en el sistema si el cajero no ha aperturado primero el Turno de Caja.
                      </div>
                    ) : (
                      <button
                        onClick={handleProcessPayment}
                        disabled={submitting}
                        className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg shadow-xs flex items-center justify-center gap-1"
                      >
                        {submitting ? "Cargando..." : "Confirmar Recibo de Pago"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* BOTÓN CIERRE DEFINITIVO DE CUENTA */}
            {selectedAccount.balance_due === 0 && (
              <div className="pt-2 border-t border-gray-100">
                <button
                  onClick={handleFinalizeAccountClose}
                  disabled={submitting}
                  className="w-full p-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckSquare className="w-4 h-4" />
                  {submitting ? "Liquidando..." : "Cerrar Cuenta y Descargar Recibo"}
                </button>
                <span className="block text-[9.5px] text-gray-400 text-center mt-1.5 font-bold uppercase">
                  Diferido: Se descontará stock de bar del inventario automáticamente
                </span>
              </div>
            )}

            {/* BOTÓN DE ANULACIÓN (ADMINISTRADOR ÚNICAMENTE) */}
            {currentUser?.role === "admin" && (
              <div className="pt-2 mt-1 border-t border-gray-100 flex justify-center">
                <button
                  onClick={() => {
                    const r = prompt("Motivo de la anulación:");
                    if (r) handleCancelAccount(r);
                  }}
                  className="text-[10px] text-rose-500 uppercase font-bold tracking-wider hover:underline"
                >
                  Anular Cuenta Completa
                </button>
              </div>
            )}

          </div>
        ) : (
          <div className="bg-slate-50/50 rounded-2xl border border-dashed border-gray-100 p-12 text-center text-xs text-gray-400 font-medium h-96 flex flex-col justify-center items-center gap-3">
            <ShoppingCart className="w-8 h-8 text-slate-300" />
            <span>Selecciona una cuenta abierta arriba para iniciar el POS corporativo.</span>
          </div>
        )}
      </div>

      {/* POPUP DE CREACIÓN DE RECORRIDO MANUAL */}
      {isNewAccountModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl border border-gray-100 overflow-hidden animate-in fade-in-50 zoom-in-95">
            <div className="p-4 border-b border-gray-100 bg-slate-50 flex justify-between items-center">
              <h3 className="font-semibold text-gray-900 text-xs uppercase flex items-center gap-1">
                <UserPlus className="w-4 h-4 text-indigo-600" />
                Nueva Cuenta de Consumo
              </h3>
              <button onClick={() => setIsNewAccountModalOpen(false)} className="text-gray-400 hover:text-gray-600 text-xs px-2">Cerrar</button>
            </div>
            <form onSubmit={handleCreateManualAccount} className="p-4 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-700">Nombre Visible de la Cuenta *</label>
                <input
                  type="text"
                  placeholder="Ej: Mesa Terraza 3, Barra Chica, Jugador VIP"
                  className="w-full text-xs p-2.5 border border-gray-200 rounded-lg focus:ring-1 focus:ring-indigo-500"
                  value={newAccountName}
                  onChange={(e) => setNewAccountName(e.target.value)}
                  required
                />
                <span className="text-[10px] text-gray-400">Este nombre aparecerá en la boleta e identificación rápida del bar.</span>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg"
              >
                Abrir Cuenta
              </button>
            </form>
          </div>
        </div>
      )}

      {/* POPUP ADICIONAL: RECIBO DIGITAL (Módulo 12) */}
      {completedAccountId && (
        <ReceiptModal 
          accountId={completedAccountId} 
          onClose={() => {
            setCompletedAccountId(null);
            onRefreshShift(); // Refrescar caja
          }} 
        />
      )}

    </div>
  );
}
