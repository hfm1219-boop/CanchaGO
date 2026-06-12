import React, { useState, useEffect } from "react";
import { api } from "../api";
import { InventoryStock, User, Court, CourtStatus } from "../types";
import { 
  Plus, Table, UserCheck, Settings, AlertTriangle, ArrowUpDown, ShieldAlert, Key, Edit, RefreshCw,
  TrendingUp, DollarSign, Clock, PieChart, Calendar, Hash, User as UserIcon, Search, FileText, Wine, History, SlidersHorizontal, Info, ChevronRight, CheckCircle2, AlertCircle, Sparkles
} from "lucide-react";
import SystemTests from "./SystemTests";

interface AdminSettingsProps {
  currentUser: any;
  onRefreshTrigger: () => void;
}

export default function AdminSettings({ currentUser, onRefreshTrigger }: AdminSettingsProps) {
  const [activeTab, setActiveTab] = useState<"inventory" | "courts" | "users" | "portal">("inventory");
  
  // --- Estados de la Fase 3 de Inventario ---
  const [invSubTab, setInvSubTab] = useState<"stocks" | "movements" | "margins" | "alcohol" | "tests">("stocks");
  const [movements, setMovements] = useState<any[]>([]);
  const [margins, setMargins] = useState<any[]>([]);
  const [alcoholReport, setAlcoholReport] = useState<any>(null);
  
  // Filtros de movimientos
  const [filterMvProd, setFilterMvProd] = useState("");
  const [filterMvType, setFilterMvType] = useState("");
  const [filterMvDateFrom, setFilterMvDateFrom] = useState("");
  const [filterMvDateTo, setFilterMvDateTo] = useState("");

  // Filtro de alcohol
  const [alcoholDate, setAlcoholDate] = useState("");
  const [alcoholShift, setAlcoholShift] = useState("");

  // Búsqueda de stock local
  const [searchStock, setSearchStock] = useState("");
  const [filterStockCategory, setFilterStockCategory] = useState("");

  // Edición rápida de mínimo de stock
  const [editingProdMinId, setEditingProdMinId] = useState<string | null>(null);
  const [editingProdMinVal, setEditingProdMinVal] = useState("");

  // Estados de carga para formularios específicos
  const [postingEntry, setPostingEntry] = useState(false);
  const [entryForm, setEntryForm] = useState({ product_id: "", quantity: "", unit_cost: "", reason: "" });
  const [adjForm, setAdjForm] = useState({ product_id: "", quantity: "", adjustment_type: "increase" as "increase" | "decrease", reason: "" });

  // Estados de inventario originales
  const [stocks, setStocks] = useState<InventoryStock[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedProdForMv, setSelectedProdForMv] = useState("");
  const [mvQty, setMvQty] = useState("");
  const [mvReason, setMvReason] = useState("");
  const [mvCost, setMvCost] = useState("");

  // Estados de canchas
  const [courts, setCourts] = useState<Court[]>([]);
  const [isNewCourtOpen, setIsNewCourtOpen] = useState(false);
  const [newCourtName, setNewCourtName] = useState("");
  const [base60, setBase60] = useState("80000");
  const [base90, setBase90] = useState("120000");

  // Estados de usuarios
  const [users, setUsers] = useState<any[]>([]);
  const [isNewUserOpen, setIsNewUserOpen] = useState(false);
  const [userForm, setUserForm] = useState({ name: "", email: "", password: "", role: "reception" });

  // Producto Nuevo Form
  const [isNewProdOpen, setIsNewProdOpen] = useState(false);
  const [prodForm, setProdForm] = useState({
    name: "",
    category_id: "",
    sale_price: "",
    estimated_cost: "",
    tracks_inventory: true,
    is_alcoholic: false,
    initial_stock: "20",
    minimum_quantity: "5"
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // --- Estados de Configuración del Portal Público (Fase 2) ---
  const [club, setClub] = useState<any | null>(null);
  const [clubSlug, setClubSlug] = useState("");
  const [publicDesc, setPublicDesc] = useState("");
  const [acceptsPublic, setAcceptsPublic] = useState(true);
  const [publicLogo, setPublicLogo] = useState("");
  const [publicCover, setPublicCover] = useState("");
  const [savingClub, setSavingClub] = useState(false);

  const loadAll = async () => {
    try {
      setLoading(true);
      setError(null);
      if (activeTab === "inventory") {
        const [stocksData, prodsData, catsData] = await Promise.all([
          api.getStocks(),
          api.getProducts(),
          api.getProductCategories()
        ]);
        setStocks(stocksData);
        setProducts(prodsData);
        setCategories(catsData);
        if (prodsData.length > 0) {
          if (!selectedProdForMv) {
            setSelectedProdForMv(prodsData[0].id);
          }
          if (!entryForm.product_id) {
            setEntryForm(prev => ({ ...prev, product_id: prodsData[0].id }));
          }
          if (!adjForm.product_id) {
            setAdjForm(prev => ({ ...prev, product_id: prodsData[0].id }));
          }
        }
      } else if (activeTab === "courts") {
        const courtsData = await api.getCourts();
        setCourts(courtsData);
      } else if (activeTab === "users") {
        const usersData = await api.getAdminUsers();
        setUsers(usersData);
      } else if ((activeTab as string) === "portal") {
        const clubData = await api.updateClub({});
        if (clubData) {
          setClub(clubData);
          setClubSlug(clubData.slug || "padel-center");
          setPublicDesc(clubData.public_description || "");
          setAcceptsPublic(clubData.accepts_public_reservations !== false);
          setPublicLogo(clubData.public_logo_url || "");
          setPublicCover(clubData.public_cover_image_url || "");
        }
      }
    } catch (err: any) {
      setError(err.message || "Error al sincronizar datos administrativos.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveClubPortal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingClub(true);
      setError(null);
      setSuccess(null);
      
      const payload = {
        slug: clubSlug.trim().toLowerCase().replace(/\s+/g, "-"),
        public_description: publicDesc.trim(),
        accepts_public_reservations: acceptsPublic,
        public_logo_url: publicLogo.trim() || null,
        public_cover_image_url: publicCover.trim() || null
      };
      
      const result = await api.updateClub(payload);
      setClub(result);
      setSuccess("¡Configuración del portal público actualizada con éxito!");
      onRefreshTrigger();
    } catch (err: any) {
      setError(err.message || "Error al guardar configuración del club.");
    } finally {
      setSavingClub(false);
    }
  };

  const loadSubTabData = async () => {
    if (activeTab !== "inventory") return;
    try {
      if (invSubTab === "movements") {
        const mvData = await api.getMovements({
          product_id: filterMvProd || undefined,
          movement_type: filterMvType || undefined,
          date_from: filterMvDateFrom || undefined,
          date_to: filterMvDateTo || undefined
        });
        setMovements(mvData);
      } else if (invSubTab === "margins") {
        const marginData = await api.getProductMarginReport();
        setMargins(marginData);
      } else if (invSubTab === "alcohol") {
        const alcData = await api.getAlcoholSalesReport({
          date: alcoholDate || undefined,
          cash_shift_id: alcoholShift || undefined
        });
        setAlcoholReport(alcData);
      }
    } catch (err: any) {
      console.error("Error al cargar datos de sub-tab de inventario:", err);
    }
  };

  useEffect(() => {
    loadAll();
  }, [activeTab]);

  useEffect(() => {
    loadSubTabData();
  }, [activeTab, invSubTab, filterMvProd, filterMvType, filterMvDateFrom, filterMvDateTo, alcoholDate, alcoholShift]);

  const handleCreateMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    const qtyNum = Number(mvQty);
    if (!selectedProdForMv) return;
    if (isNaN(qtyNum) || qtyNum === 0) {
      setError("Indica una cantidad de ajuste válida (positiva o negativa).");
      return;
    }
    if (!mvReason.trim()) {
      setError("Mándatorio ingresar una justificación o motivo para el ajuste de inventario.");
      return;
    }

    try {
      setError(null);
      await api.addMovement({
        product_id: selectedProdForMv,
        movement_type: qtyNum > 0 ? "purchase_entry" : "manual_adjustment",
        quantity: qtyNum,
        unit_cost: mvCost ? Number(mvCost) : null,
        reason: mvReason.trim(),
        created_by_user_id: currentUser?.id
      });
      setMvQty("");
      setMvReason("");
      setMvCost("");
      setSuccess("¡Ajuste de inventario aplicado con éxito!");
      onRefreshTrigger();
      await loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodForm.name.trim()) return;
    try {
      setError(null);
      await api.createProduct({
        name: prodForm.name,
        category_id: prodForm.category_id || categories[0]?.id,
        product_type: "product",
        sale_price: Number(prodForm.sale_price),
        estimated_cost: Number(prodForm.estimated_cost),
        tracks_inventory: prodForm.tracks_inventory,
        is_alcoholic: prodForm.is_alcoholic,
        initial_stock: Number(prodForm.initial_stock),
        minimum_quantity: Number(prodForm.minimum_quantity)
      });
      setIsNewProdOpen(false);
      setProdForm({
        name: "", category_id: "", sale_price: "", estimated_cost: "",
        tracks_inventory: true, is_alcoholic: false, initial_stock: "20", minimum_quantity: "5"
      });
      setSuccess("¡Ficha de producto y stock creados exitosamente!");
      onRefreshTrigger();
      await loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleCreateCourt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourtName.trim()) return;
    try {
      setError(null);
      await api.createCourt({
        name: newCourtName.trim(),
        base_price_60: Number(base60),
        base_price_90: Number(base90)
      });
      setIsNewCourtOpen(false);
      setNewCourtName("");
      setSuccess("¡Cancha agregada y tarifario programado con éxito!");
      await loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleToggleCourtStatus = async (courtId: string, currentStatus: string) => {
    try {
      setError(null);
      const nextStatus = currentStatus === "active" ? "maintenance" : "active";
      await api.updateCourt(courtId, { status: nextStatus });
      setSuccess("Estado de operaciones de cancha actualizado.");
      await loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userForm.name || !userForm.email || !userForm.password) return;
    try {
      setError(null);
      await api.createAdminUser(userForm);
      setIsNewUserOpen(false);
      setUserForm({ name: "", email: "", password: "", role: "reception" });
      setSuccess("¡Nuevo usuario administrativo registrado en la base corporativa!");
      await loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="w-full bg-white rounded-2xl border border-gray-150 p-6 shadow-premium transition-card animate-fade-in-slide" id="admin-module">
      
      {/* Botones de Pestañas */}
      <div className="flex border-b border-gray-100 mb-6 pb-1">
        <button
          onClick={() => { setActiveTab("inventory"); setError(null); setSuccess(null); }}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
            activeTab === "inventory" 
              ? "border-indigo-600 text-indigo-600 font-extrabold" 
              : "border-transparent text-gray-450 hover:text-gray-700"
          }`}
        >
          Bodega e Inventario (Módulo 11)
        </button>
        <button
          onClick={() => { setActiveTab("courts"); setError(null); setSuccess(null); }}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
            activeTab === "courts" 
              ? "border-indigo-600 text-indigo-600 font-extrabold" 
              : "border-transparent text-gray-450 hover:text-gray-700"
          }`}
        >
          Canchas y Tarifas (Módulo 2)
        </button>
        <button
          onClick={() => { setActiveTab("users"); setError(null); setSuccess(null); }}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
            activeTab === "users" 
              ? "border-indigo-600 text-indigo-600 font-extrabold" 
              : "border-transparent text-gray-450 hover:text-gray-700"
          }`}
        >
          Usuarios y Roles (Módulo 1)
        </button>
        <button
          onClick={() => { setActiveTab("portal"); setError(null); setSuccess(null); }}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
            activeTab === "portal" 
              ? "border-indigo-600 text-indigo-600 font-extrabold" 
              : "border-transparent text-gray-450 hover:text-gray-700"
          }`}
        >
          Portal de Clientes (Fase 2)
        </button>
      </div>

      {error && (
        <div className="p-4 mb-5 bg-rose-50 border border-rose-100 rounded-xl flex items-start gap-2 text-rose-800 text-xs">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 mb-5 bg-emerald-50 border border-emerald-100 rounded-xl flex items-start gap-2 text-emerald-800 text-xs">
          <Settings className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-xs text-gray-400">Consultando base de datos corporativa...</div>
      ) : (
        <>
          {/* TAB 1: INVENTARIO (AMPLIADO FASE 3) */}
          {activeTab === "inventory" && (
            <div className="space-y-6" id="inventory-admin-root">
              
              {/* Navegación de Sub-Módulos del Inventario */}
              <div className="flex flex-wrap items-center justify-between border-b border-gray-250 pb-2 gap-4">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setInvSubTab("stocks")}
                    className={`px-3 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                      invSubTab === "stocks"
                        ? "bg-[#0A1D3D] text-[#00BFA6]"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <Table className="w-4 h-4" />
                    Existencias Físicas
                  </button>
                  <button
                    onClick={() => setInvSubTab("movements")}
                    className={`px-3 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                      invSubTab === "movements"
                        ? "bg-[#0A1D3D] text-[#00BFA6]"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <History className="w-4 h-4" />
                    Historial de Movimientos
                  </button>
                  <button
                    onClick={() => setInvSubTab("margins")}
                    className={`px-3 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                      invSubTab === "margins"
                        ? "bg-[#0A1D3D] text-[#00BFA6]"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <TrendingUp className="w-4 h-4" />
                    Márgenes y Rentabilidad
                  </button>
                  <button
                    onClick={() => setInvSubTab("alcohol")}
                    className={`px-3 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                      invSubTab === "alcohol"
                        ? "bg-[#0A1D3D] text-[#00BFA6]"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <Wine className="w-4 h-4" />
                    Ventas Alcohol Bar
                  </button>
                  <button
                    onClick={() => setInvSubTab("tests")}
                    className={`px-3 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                      invSubTab === "tests"
                        ? "bg-[#0A1D3D] text-[#00BFA6]"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#A6E22E]" />
                    Diagnóstico QA (18 Reglas)
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setIsNewProdOpen(true)}
                    className="px-3 py-2 bg-[#00BFA6] hover:bg-[#009b86] text-[#1A1F26] text-xs font-extrabold rounded-xl flex items-center gap-1 shadow-sm transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Crear Producto
                  </button>
                </div>
              </div>

              {/* === SUB TAB 1: STOCK EN TIEMPO REAL === */}
              {invSubTab === "stocks" && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
                  {/* Tabla de existencias lado izquierdo */}
                  <div className="lg:col-span-2 space-y-4">
                    
                    {/* Buscador y filtro rápido de categorías */}
                    <div className="bg-slate-50 border border-gray-200/80 p-3 rounded-2xl flex flex-col sm:flex-row gap-3">
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          placeholder="Buscar producto..."
                          value={searchStock}
                          onChange={(e) => setSearchStock(e.target.value)}
                          className="w-full text-xs pl-9 pr-3 py-2 bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00BFA6]"
                        />
                      </div>
                      <select
                        value={filterStockCategory}
                        onChange={(e) => setFilterStockCategory(e.target.value)}
                        className="text-xs p-2 bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00BFA6]"
                      >
                        <option value="">Todas las categorías</option>
                        {categories.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xs">
                      <div className="p-4 bg-slate-50 border-b border-gray-100 flex justify-between items-center">
                        <span className="font-bold text-xs uppercase text-gray-700">Existencias Disponibles</span>
                        <span className="text-[10px] text-gray-400 font-bold">Mostrados: {
                          stocks.filter(st => {
                            const matchSearch = st.product_name.toLowerCase().includes(searchStock.toLowerCase());
                            const matchCat = filterStockCategory ? products.find(p => p.id === st.product_id)?.category_id === filterStockCategory : true;
                            return matchSearch && matchCat;
                          }).length
                        } / {stocks.length} Items</span>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-bold uppercase text-[9px]">
                              <th className="p-3">Producto Comercial</th>
                              <th className="p-3 text-center">Formato Stock</th>
                              <th className="p-3 text-center">Existencia Real</th>
                              <th className="p-3 text-center w-36">Mínimo Auditoría</th>
                              <th className="p-3 text-right">Precio Venta</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50 text-gray-750">
                            {stocks
                              .filter(st => {
                                const matchSearch = st.product_name.toLowerCase().includes(searchStock.toLowerCase());
                                const matchCat = filterStockCategory ? products.find(p => p.id === st.product_id)?.category_id === filterStockCategory : true;
                                return matchSearch && matchCat;
                              })
                              .map((st) => {
                                const isLow = st.quantity_on_hand <= st.minimum_quantity;
                                const isZero = st.quantity_on_hand <= 0;
                                const prodObj = products.find(p => p.id === st.product_id);
                                return (
                                  <tr key={st.id} className={`hover:bg-slate-50/50 ${isLow ? "bg-amber-50/20" : ""}`}>
                                    <td className="p-3 font-semibold text-gray-950 flex flex-col">
                                      <div className="flex items-center gap-1.5">
                                        {st.product_name}
                                        {prodObj?.is_alcoholic && (
                                          <span className="text-[7.5px] px-1 bg-violet-100 text-violet-800 font-extrabold rounded-sm uppercase tracking-wide">
                                            Alcohol
                                          </span>
                                        )}
                                      </div>
                                      {isZero ? (
                                        <span className="text-[7.5px] text-rose-700 bg-rose-50 rounded-sm px-1.5 py-0.5 w-fit mt-0.5 font-bold uppercase flex items-center gap-0.5">
                                          <AlertCircle className="w-2.5 h-2.5" />
                                          Agotado
                                        </span>
                                      ) : isLow ? (
                                        <span className="text-[7.5px] text-amber-700 bg-amber-50 rounded-sm px-1.5 py-0.5 w-fit mt-0.5 font-bold uppercase flex items-center gap-0.5 animate-pulse">
                                          <AlertTriangle className="w-2.5 h-2.5" />
                                          Reabastecer ({st.minimum_quantity} min)
                                        </span>
                                      ) : null}
                                    </td>
                                    <td className="p-3 text-center text-slate-500 text-[10px] uppercase font-semibold">
                                      Unidad bar
                                    </td>
                                    <td className="p-3 text-center font-bold font-mono text-xs">
                                      <span className={isZero ? "text-rose-600 font-extrabold" : isLow ? "text-amber-600" : "text-emerald-700"}>
                                        {st.quantity_on_hand}
                                      </span>
                                    </td>
                                    <td className="p-3 text-center">
                                      {editingProdMinId === st.product_id ? (
                                        <div className="flex items-center justify-center gap-1.5">
                                          <input
                                            type="number"
                                            className="w-14 text-center text-[11px] p-1 bg-white border border-gray-300 rounded-lg font-mono focus:ring-1 focus:ring-[#00BFA6] focus:outline-none"
                                            value={editingProdMinVal}
                                            onChange={(e) => setEditingProdMinVal(e.target.value)}
                                            onKeyDown={async (e) => {
                                              if (e.key === "Enter") {
                                                try {
                                                  setError(null);
                                                  await api.updateMinimumStock(st.product_id, Number(editingProdMinVal));
                                                  setEditingProdMinId(null);
                                                  setSuccess("¡Stock mínimo auditado con éxito!");
                                                  await loadAll();
                                                } catch (err: any) {
                                                  setError(err.message);
                                                }
                                              }
                                            }}
                                            autoFocus
                                          />
                                          <button
                                            onClick={async () => {
                                              try {
                                                setError(null);
                                                await api.updateMinimumStock(st.product_id, Number(editingProdMinVal));
                                                setEditingProdMinId(null);
                                                setSuccess("¡Stock mínimo auditado con éxito!");
                                                await loadAll();
                                              } catch (err: any) {
                                                setError(err.message);
                                              }
                                            }}
                                            className="p-1 text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-lg text-[9px] font-bold"
                                            title="Confirmar"
                                          >
                                            ✔
                                          </button>
                                          <button 
                                            onClick={() => setEditingProdMinId(null)} 
                                            className="p-1 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg text-[9px]"
                                            title="Cancelar"
                                          >
                                            ✘
                                          </button>
                                        </div>
                                      ) : (
                                        <div className="flex items-center justify-center gap-1.5 group cursor-pointer" onClick={() => {
                                          setEditingProdMinId(st.product_id);
                                          setEditingProdMinVal(String(st.minimum_quantity));
                                        }}>
                                          <span className="font-mono font-bold text-slate-600">{st.minimum_quantity}</span>
                                          <Edit className="w-3 h-3 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                                        </div>
                                      )}
                                    </td>
                                    <td className="p-3 text-right font-mono font-bold text-gray-900">${st.sale_price?.toLocaleString()}</td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  {/* Formulario de Movimiento Manual / Compras */}
                  <div className="space-y-6">
                    {/* FORM 1: ENTRADA DE INVENTARIO POR COMPRA DE STOCK */}
                    <div className="p-5 bg-white rounded-2xl border border-gray-200 shadow-xs space-y-4">
                      <div>
                        <h4 className="font-bold text-xs uppercase text-[#0A1D3D] flex items-center gap-1.5 border-b border-gray-100 pb-2">
                          <Plus className="w-4 h-4 text-[#00BFA6]" />
                          1. Registrar Entrada (Compra)
                        </h4>
                        <p className="text-[10px] text-gray-400 mt-1">Registra la llegada de nuevos productos del proveedor.</p>
                      </div>

                      <div className="space-y-3">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Producto comercial *</label>
                          <select
                            className="w-full text-xs p-2.5 bg-slate-50 border border-gray-300 rounded-xl focus:ring-1 focus:ring-[#00BFA6] focus:outline-none"
                            value={entryForm.product_id}
                            onChange={(e) => setEntryForm(prev => ({ ...prev, product_id: e.target.value }))}
                          >
                            {products.filter(p => p.tracks_inventory).map(p => (
                              <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Cantidad *</label>
                            <input
                              type="number"
                              min="1"
                              placeholder="Ej: 24"
                              className="w-full text-xs p-2.5 bg-slate-50 border border-gray-300 rounded-xl font-mono focus:ring-1 focus:ring-[#00BFA6] focus:outline-none"
                              value={entryForm.quantity}
                              onChange={(e) => setEntryForm(prev => ({ ...prev, quantity: e.target.value }))}
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Costo unitario ($)</label>
                            <input
                              type="number"
                              placeholder="Opcional"
                              className="w-full text-xs p-2.5 bg-slate-50 border border-gray-300 rounded-xl font-mono focus:ring-1 focus:ring-[#00BFA6] focus:outline-none"
                              value={entryForm.unit_cost}
                              onChange={(e) => setEntryForm(prev => ({ ...prev, unit_cost: e.target.value }))}
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Observación</label>
                          <input
                            type="text"
                            placeholder="Ej: Factura Proveedor #8832"
                            className="w-full text-xs p-2.5 bg-slate-50 border border-gray-300 rounded-xl focus:ring-1 focus:ring-[#00BFA6] focus:outline-none"
                            value={entryForm.reason}
                            onChange={(e) => setEntryForm(prev => ({ ...prev, reason: e.target.value }))}
                          />
                        </div>

                        <button
                          onClick={async () => {
                            try {
                              setError(null);
                              setPostingEntry(true);
                              if (!entryForm.product_id) return;
                              const qty = Number(entryForm.quantity);
                              if (qty <= 0) {
                                setError("La cantidad de entrada debe ser superior a cero.");
                                setPostingEntry(false);
                                return;
                              }
                              await api.addEntry({
                                product_id: entryForm.product_id,
                                quantity: qty,
                                unit_cost: entryForm.unit_cost ? Number(entryForm.unit_cost) : null,
                                reason: entryForm.reason.trim() || undefined,
                                created_by_user_id: currentUser?.id || "user-admin"
                              });
                              setEntryForm(prev => ({ ...prev, quantity: "", unit_cost: "", reason: "" }));
                              setSuccess("¡Entrada física por compra registrada con éxito!");
                              onRefreshTrigger();
                              await loadAll();
                            } catch (err: any) {
                              setError(err.message);
                            } finally {
                              setPostingEntry(false);
                            }
                          }}
                          disabled={postingEntry}
                          className="w-full py-2.5 bg-slate-900 text-white font-extrabold text-xs rounded-xl hover:bg-slate-800 transition-colors cursor-pointer flex items-center justify-center gap-2"
                        >
                          {postingEntry ? <RefreshCw className="w-4 h-4 animate-spin" /> : "Registrar Compra"}
                        </button>
                      </div>
                    </div>

                    {/* FORM 2: AJUSTE MANUAL POR MERMA/DIFERENCIA (ADMIN ONLY) */}
                    <div className="p-5 bg-white rounded-2xl border border-gray-200 shadow-xs space-y-4">
                      <div>
                        <h4 className="font-bold text-xs uppercase text-[#0A1D3D] flex items-center gap-1.5 border-b border-gray-100 pb-2">
                          <SlidersHorizontal className="w-4 h-4 text-[#A6E22E]" />
                          2. Ajuste Físico (Auditoría)
                        </h4>
                        <p className="text-[10px] text-gray-400 mt-1">Suma o resta stock por diferencias, roturas o mermas físicas.</p>
                      </div>

                      {currentUser?.role !== "admin" ? (
                        <div className="p-3 bg-slate-50 border border-dashed border-gray-200 rounded-xl flex items-start gap-2">
                          <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                          <div className="text-[10.5px] text-slate-500 leading-normal font-sans">
                            <span className="font-bold text-slate-700 block">Acción Bloqueada</span>
                            Los ajustes manuales de stock por merma requieren de forma estricta rol directivo <strong>Administrador</strong>.
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Producto a ajustar *</label>
                            <select
                              className="w-full text-xs p-2.5 bg-slate-50 border border-gray-300 rounded-xl focus:ring-1 focus:ring-[#00BFA6] focus:outline-none"
                              value={adjForm.product_id}
                              onChange={(e) => setAdjForm(prev => ({ ...prev, product_id: e.target.value }))}
                            >
                              {products.filter(p => p.tracks_inventory).map(p => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                              ))}
                            </select>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Sentido *</label>
                              <select
                                className="w-full text-xs p-2.5 bg-slate-50 border border-gray-300 rounded-xl focus:ring-1 focus:ring-[#00BFA6] focus:outline-none"
                                value={adjForm.adjustment_type}
                                onChange={(e) => setAdjForm(prev => ({ ...prev, adjustment_type: e.target.value as "increase" | "decrease" }))}
                              >
                                <option value="increase">Suma (+) Incremento</option>
                                <option value="decrease">Resta (-) Ajuste Merma</option>
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Cantidad *</label>
                              <input
                                type="number"
                                min="1"
                                placeholder="Ej: 3"
                                className="w-full text-xs p-2.5 bg-slate-50 border border-gray-300 rounded-xl font-mono focus:ring-1 focus:ring-[#00BFA6] focus:outline-none"
                                value={adjForm.quantity}
                                onChange={(e) => setAdjForm(prev => ({ ...prev, quantity: e.target.value }))}
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Motivo Justificativo *</label>
                            <textarea
                              placeholder="Indica de forma obligatoria el motivo para la auditoría física..."
                              className="w-full text-xs p-2.5 bg-slate-50 border border-gray-300 rounded-xl focus:ring-1 focus:ring-[#00BFA6] focus:outline-none"
                              rows={2}
                              value={adjForm.reason}
                              onChange={(e) => setAdjForm(prev => ({ ...prev, reason: e.target.value }))}
                            />
                          </div>

                          <button
                            onClick={async () => {
                              try {
                                setError(null);
                                setPostingEntry(true);
                                if (!adjForm.product_id) return;
                                const qty = Number(adjForm.quantity);
                                if (qty <= 0) {
                                  setError("La cantidad del ajuste tiene que ser estrictamente superior a cero.");
                                  setPostingEntry(false);
                                  return;
                                }
                                if (!adjForm.reason.trim()) {
                                  setError("El motivo de justificación de auditoría es obligatorio para ajustes manuales.");
                                  setPostingEntry(false);
                                  return;
                                }
                                await api.addAdjustment({
                                  product_id: adjForm.product_id,
                                  quantity: qty,
                                  adjustment_type: adjForm.adjustment_type,
                                  reason: adjForm.reason.trim(),
                                  created_by_user_id: currentUser?.id || "user-admin"
                                });
                                setAdjForm(prev => ({ ...prev, quantity: "", reason: "" }));
                                setSuccess("¡Ajuste manual auditado guardado con éxito!");
                                onRefreshTrigger();
                                await loadAll();
                              } catch (err: any) {
                                setError(err.message);
                              } finally {
                                setPostingEntry(false);
                              }
                            }}
                            disabled={postingEntry}
                            className="w-full py-2.5 bg-slate-900 text-white font-extrabold text-xs rounded-xl hover:bg-slate-800 transition-colors cursor-pointer flex items-center justify-center gap-2"
                          >
                            {postingEntry ? <RefreshCw className="w-4 h-4 animate-spin" /> : "Guardar Ajuste Físico"}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* === SUB TAB 2: HISTORIAL DE MOVIMIENTOS === */}
              {invSubTab === "movements" && (
                <div className="space-y-4 animate-fadeIn">
                  
                  {/* Barra de filtración con doble calendario */}
                  <div className="bg-slate-50 border border-gray-200 p-4 rounded-2xl grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Producto</label>
                      <select
                        value={filterMvProd}
                        onChange={(e) => setFilterMvProd(e.target.value)}
                        className="w-full text-xs p-2 bg-white border border-gray-300 rounded-xl focus:outline-none"
                      >
                        <option value="">Todos los productos</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Tipo de Flujo</label>
                      <select
                        value={filterMvType}
                        onChange={(e) => setFilterMvType(e.target.value)}
                        className="w-full text-xs p-2 bg-white border border-gray-300 rounded-xl focus:outline-none"
                      >
                        <option value="">Todos los movimientos</option>
                        <option value="purchase_entry">Entrada (+) Compra Proveedor</option>
                        <option value="sale_exit">Resta (-) Cierre Venta de Cuenta</option>
                        <option value="manual_adjustment">Ajuste Directo / Merma</option>
                        <option value="cancellation_reversal">Suma (+) Reversión por Anulación</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Desde Fecha</label>
                      <input
                        type="date"
                        value={filterMvDateFrom}
                        onChange={(e) => setFilterMvDateFrom(e.target.value)}
                        className="w-full text-xs p-2 bg-white border border-gray-300 rounded-xl font-mono focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Hasta Fecha</label>
                      <input
                        type="date"
                        value={filterMvDateTo}
                        onChange={(e) => setFilterMvDateTo(e.target.value)}
                        className="w-full text-xs p-2 bg-white border border-gray-300 rounded-xl font-mono focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xs">
                    <div className="p-4 bg-slate-50 border-b border-gray-100 flex justify-between items-center">
                      <span className="font-bold text-xs uppercase text-gray-700 flex items-center gap-1.5">
                        <History className="w-4 h-4 text-slate-500" />
                        Registro de Auditoría de Stock (FIFO Log)
                      </span>
                      <span className="text-[10px] text-gray-400 font-bold">Total Encontrados: {movements.length}</span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase text-[9px]">
                            <th className="p-3">Sello de Tiempo</th>
                            <th className="p-3">Producto</th>
                            <th className="p-3">Tipo Historial</th>
                            <th className="p-3 text-center">Cantidad</th>
                            <th className="p-3 text-right">Costo Unitario</th>
                            <th className="p-3">Responsable</th>
                            <th className="p-3 max-w-xs">Justificante de Auditoría</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50 text-gray-700">
                          {movements.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="p-8 text-center text-gray-400 font-sans italic">
                                No se encontraron registros que coincidan con la combinación de filtros aplicada.
                              </td>
                            </tr>
                          ) : (
                            movements.map((m) => {
                              const isPositive = m.quantity > 0;
                              return (
                                <tr key={m.id} className="hover:bg-slate-50 text-slate-650">
                                  <td className="p-3 font-mono text-[10.5px] whitespace-nowrap">
                                    {new Date(m.created_at).toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" })}
                                  </td>
                                  <td className="p-3 font-semibold text-gray-900">{m.product_name}</td>
                                  <td className="p-3">
                                    <span className={`text-[8.5px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wide tracking-wider ${
                                      m.movement_type === "purchase_entry" ? "bg-emerald-100 text-emerald-800" :
                                      m.movement_type === "sale_exit" ? "bg-slate-100 text-slate-800" :
                                      m.movement_type === "cancellation_reversal" ? "bg-indigo-100 text-indigo-800" :
                                      "bg-amber-100 text-amber-800"
                                    }`}>
                                      {m.movement_type === "purchase_entry" ? "entrada compra" :
                                       m.movement_type === "sale_exit" ? "venta bar" :
                                       m.movement_type === "cancellation_reversal" ? "reversión anulación" :
                                       "ajuste manual"}
                                    </span>
                                  </td>
                                  <td className={`p-3 text-center font-bold font-mono text-xs ${isPositive ? "text-emerald-700" : "text-rose-600"}`}>
                                    {isPositive ? `+${m.quantity}` : m.quantity}
                                  </td>
                                  <td className="p-3 text-right font-mono font-medium text-slate-500">
                                    {m.unit_cost ? `$${m.unit_cost.toLocaleString()}` : "-"}
                                  </td>
                                  <td className="p-3 text-slate-800 font-medium">{m.user_name || "Sistema"}</td>
                                  <td className="p-3 text-slate-500 text-[10.5px] truncate max-w-xs" title={m.reason}>
                                    {m.reason}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* === SUB TAB 3: MÁRGENES Y RENTABILIDAD === */}
              {invSubTab === "margins" && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white border border-gray-200 rounded-2xl p-4 flex items-center justify-between shadow-xs">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Productos Inventariados</span>
                        <h3 className="text-xl font-black text-[#0A1D3D] font-mono mt-1">{margins.length}</h3>
                      </div>
                      <Table className="w-8 h-8 text-[#00BFA6] opacity-35" />
                    </div>
                    <div className="bg-white border border-gray-200 rounded-2xl p-4 flex items-center justify-between shadow-xs">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Margen Bruto Total Est.</span>
                        <h3 className="text-xl font-black text-[#00BFA6] font-mono mt-1">
                          ${margins.reduce((sum, item) => sum + item.estimated_gross_margin, 0).toLocaleString()} <span className="text-[10px] text-slate-400 font-sans font-normal">COP</span>
                        </h3>
                      </div>
                      <TrendingUp className="w-8 h-8 text-emerald-500 opacity-35" />
                    </div>
                    <div className="bg-white border border-gray-200 rounded-2xl p-4 flex items-center justify-between shadow-xs">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Rentabilidad Promedio</span>
                        <h3 className="text-xl font-black text-[#A6E22E] font-mono mt-1">
                          {margins.length > 0 
                            ? Math.round(margins.reduce((sum, item) => sum + item.estimated_gross_margin_percentage, 0) / margins.length)
                            : 0}%
                        </h3>
                      </div>
                      <PieChart className="w-8 h-8 text-amber-500 opacity-35" />
                    </div>
                  </div>

                  <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xs">
                    <div className="p-4 bg-slate-50 border-b border-gray-100 flex justify-between items-center">
                      <span className="font-bold text-xs uppercase text-gray-700 flex items-center gap-1.5">
                        <TrendingUp className="w-4 h-4 text-emerald-500" />
                        Tabla comparativa: Costo Unitario vs Recaudo de Caja (Margen Bruto)
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase text-[9px]">
                            <th className="p-3">Producto Comercial</th>
                            <th className="p-3 text-center">Unidades Concretadas</th>
                            <th className="p-3 text-right">Venta Bruta (Recaudo)</th>
                            <th className="p-3 text-right">Costo Total Estimado</th>
                            <th className="p-3 text-right">Margen Neto ($)</th>
                            <th className="p-3 text-center">Porcentaje Margen (%)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50 text-gray-700">
                          {margins.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="p-10 text-center text-slate-400 italic">
                                Aún no se han cerrado cuentas de bar que correspondan a productos con stock y coste estimado.
                              </td>
                            </tr>
                          ) : (
                            margins.map((m) => (
                              <tr key={m.product_id} className="hover:bg-slate-50 text-slate-650">
                                <td className="p-3 font-bold text-[#0A1D3D]">{m.product_name}</td>
                                <td className="p-3 text-center font-bold font-mono">{m.quantity_sold} ud.</td>
                                <td className="p-3 text-right font-mono text-gray-900 font-semibold">${m.total_sales.toLocaleString()}</td>
                                <td className="p-3 text-right font-mono text-rose-600 font-medium">${m.estimated_cost_total.toLocaleString()}</td>
                                <td className="p-3 text-right font-mono text-emerald-700 font-extrabold">${m.estimated_gross_margin.toLocaleString()}</td>
                                <td className="p-3 text-center">
                                  <div className="flex items-center justify-center gap-2">
                                    <div className="w-16 bg-slate-100 h-2 rounded-full overflow-hidden shrink-0 hidden sm:block">
                                      <div 
                                        className="bg-emerald-500 h-full" 
                                        style={{ width: `${Math.min(100, Math.max(0, m.estimated_gross_margin_percentage))}%` }} 
                                      />
                                    </div>
                                    <span className="font-bold font-mono text-gray-800 text-xs">
                                      {m.estimated_gross_margin_percentage}%
                                    </span>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* === SUB TAB 4: VENTAS ALCOHOL BAR === */}
              {invSubTab === "alcohol" && (
                <div className="space-y-6 animate-fadeIn">
                  
                  {/* Filtro específico de fecha o turno de caja */}
                  <div className="bg-slate-50 border border-gray-200 p-4 rounded-2xl grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1 col-span-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Estricto por Fecha (Hoy por defecto)</label>
                      <input
                        type="date"
                        value={alcoholDate}
                        onChange={(e) => {
                          setAlcoholDate(e.target.value);
                          setAlcoholShift(""); // Excluyentes
                        }}
                        className="w-full text-xs p-2 bg-white border border-gray-300 rounded-xl font-mono focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1 col-span-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Filtrar por ID de Turno de Caja Abierta</label>
                      <input
                        type="text"
                        placeholder="Ej: shift-17188732"
                        value={alcoholShift}
                        onChange={(e) => {
                          setAlcoholShift(e.target.value);
                          setAlcoholDate(""); // Excluyentes
                        }}
                        className="w-full text-xs p-2 bg-white border border-gray-300 rounded-xl focus:outline-none"
                      />
                    </div>
                  </div>

                  {alcoholReport && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                      
                      {/* Resumen General */}
                      <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
                        <div className="flex items-center gap-2">
                          <span className="p-1 px-2.5 bg-violet-100 text-violet-800 text-[9.5px] font-extrabold rounded-full uppercase tracking-wider">
                            Control Sanitario / Alcoholes
                          </span>
                        </div>
                        
                        <div className="space-y-1">
                          <span className="text-xs text-slate-400 font-bold block">VENTAS TOTALES ALCOHOL BAR</span>
                          <span className="text-3xl font-black text-[#0A1D3D] font-mono">
                            ${alcoholReport.total_alcohol_sales.toLocaleString()} <span className="text-sm text-slate-400 font-sans font-normal">COP</span>
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-4 pt-2 border-t border-gray-100">
                          <div>
                            <span className="text-[9px] text-[#00BFA6] font-bold uppercase block">Botellas Concretadas</span>
                            <span className="text-xl font-mono font-black mt-0.5 text-slate-800">{alcoholReport.units_sold} botellas</span>
                          </div>
                          <div>
                            <span className="text-[9px] text-violet-700 font-bold uppercase block">Auditoría Tráfico</span>
                            <span className="text-xs font-sans font-medium text-slate-400 block mt-1">
                              Registrado sin tratamiento de arbitrio comercial diferencial en esta etapa.
                            </span>
                          </div>
                        </div>

                        <div className="bg-slate-50 p-3 rounded-xl border border-gray-100/50 flex gap-2 items-start text-slate-400">
                          <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          <p className="text-[10px] leading-relaxed">
                            El bar debe constatar que ninguna cuenta de mesa que incluya bebidas alcohólicas sea entregada a menores de edad. 
                            Toda venta a consumidor final se imprime de forma normal en el recibo digital.
                          </p>
                        </div>
                      </div>

                      {/* Tabla Desglosada */}
                      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xs">
                        <div className="p-4 bg-slate-50 border-b border-gray-100">
                          <span className="font-bold text-xs uppercase text-gray-700">Consumos de Licores Filtrados</span>
                        </div>
                        <div className="max-h-[300px] overflow-y-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase text-[9px]">
                                <th className="p-3">Producto / Botella</th>
                                <th className="p-3 text-center">Unidades Vendidas</th>
                                <th className="p-3 text-right">Recaudo de Caja</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50 text-gray-700">
                              {alcoholReport.products.length === 0 ? (
                                <tr>
                                  <td colSpan={3} className="p-8 text-center text-slate-400 italic">
                                    No se reportaron consumos de licores en el turno o fecha especificados.
                                  </td>
                                </tr>
                              ) : (
                                alcoholReport.products.map((p: any) => (
                                  <tr key={p.product_id} className="hover:bg-slate-50 text-slate-650">
                                    <td className="p-3 font-semibold text-gray-900">{p.product_name}</td>
                                    <td className="p-3 text-center font-bold font-mono">{p.quantity_sold} ud.</td>
                                    <td className="p-3 text-right font-bold text-indigo-900 font-mono">${p.total_sales.toLocaleString()}</td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>

                    </div>
                  )}
                </div>
              )}

              {/* === SUB TAB 5: PRUEBAS AUTOMATIZADAS === */}
              {invSubTab === "tests" && (
                <div className="animate-fadeIn">
                  <SystemTests currentUser={currentUser} />
                </div>
              )}

            </div>
          )}

          {/* TAB 2: CANCHAS */}
          {activeTab === "courts" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-sm text-gray-950">Maestro de Canchas del Club</h3>
                  <p className="text-xs text-gray-400 mt-1">
                    Controla el tarifario por ventana de duración de 60 y 90 minutos y pon celdas en mantenimiento técnico.
                  </p>
                </div>
                <button
                  onClick={() => setIsNewCourtOpen(true)}
                  className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white rounded-lg flex items-center gap-1 shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Agregar Cancha Nueva
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {courts.map((court) => (
                  <div key={court.id} className="bg-white border border-gray-200 rounded-2xl p-4 space-y-3.5 shadow-sm">
                    <div className="flex justify-between items-start">
                      <div className="space-y-0.5">
                        <span className="block text-[9px] font-bold text-gray-400 uppercase">{court.sport_type}</span>
                        <h4 className="font-extrabold text-sm text-gray-900">{court.name}</h4>
                      </div>
                      <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                        court.status === "active" ? "bg-emerald-50 text-emerald-800" : "bg-amber-100 text-amber-800"
                      }`}>
                        {court.status === "active" ? "Activa" : "Mantenimiento"}
                      </span>
                    </div>

                    <div className="bg-gray-50 rounded-xl p-3 grid grid-cols-2 gap-2 text-xs font-medium text-gray-650">
                      <div>
                        <span className="block text-[8.5px] text-gray-400">Tarifa 60 Minutos</span>
                        <strong className="font-mono text-gray-900">${court.base_price_60.toLocaleString()}</strong>
                      </div>
                      <div>
                        <span className="block text-[8.5px] text-gray-400">Tarifa 90 Minutos</span>
                        <strong className="font-mono text-gray-900">${court.base_price_90.toLocaleString()}</strong>
                      </div>
                    </div>

                    <button
                      onClick={() => handleToggleCourtStatus(court.id, court.status)}
                      className={`w-full py-1.5 text-center text-xs font-semibold rounded-lg border transition-all ${
                        court.status === "active" 
                          ? "bg-amber-50 border-amber-100 text-amber-700 hover:bg-amber-100" 
                          : "bg-emerald-55 bg-emerald-50 border-emerald-100 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      {court.status === "active" ? "Poner en Mantenimiento" : "Habilitar para Reservas"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: USUARIOS */}
          {activeTab === "users" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-sm text-gray-950">Acceso y Gestión de Empleados</h3>
                  <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5 text-indigo-650" />
                    Cajeros, administradores y personal de bar activos en la sucursal.
                  </p>
                </div>
                <button
                  onClick={() => setIsNewUserOpen(true)}
                  className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white rounded-lg flex items-center gap-1 shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Crear Usuario Interno
                </button>
              </div>

              <div className="bg-white border border-gray-150 rounded-2xl overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-150 text-gray-550 font-bold uppercase text-[9px]">
                      <th className="p-3">Nombre</th>
                      <th className="p-3">Correo Electrónico</th>
                      <th className="p-3">Rol / Permisos</th>
                      <th className="p-3 text-center">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 text-gray-750">
                    {users.map((usr) => (
                      <tr key={usr.id} className="hover:bg-slate-50/50">
                        <td className="p-3 font-semibold text-gray-900 flex items-center gap-1.5">
                          <Key className="w-3.5 h-3.5 text-gray-400" />
                          {usr.name}
                        </td>
                        <td className="p-3 font-mono">{usr.email}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                            usr.role === "admin" ? "bg-purple-100 text-purple-855 text-purple-800" :
                            usr.role === "reception" ? "bg-indigo-100 text-indigo-855 text-indigo-800" :
                            "bg-orange-100 text-orange-855 text-orange-800"
                          }`}>
                            {usr.role === "admin" ? "Administrador" : usr.role === "reception" ? "Recepcionista/Cajero" : "Barra Bar"}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded-sm text-[10px] font-bold ${
                            usr.is_active ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                          }`}>
                            {usr.is_active ? "Activo" : "Inactivo"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: PORTAL DE RESERVAS PÚBLICO (FASE 2) */}
          {(activeTab as string) === "portal" && (
            <div className="space-y-6" id="portal-admin-root">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h3 className="font-bold text-sm text-gray-950">Configuración del Portal de Clientes</h3>
                  <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    Personaliza la experiencia, logos, y disponibilidad pública de tu club sin contraseñas.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* FORMULARIO DE LOGOS E INFO */}
                <form onSubmit={handleSaveClubPortal} className="lg:col-span-2 space-y-5 bg-white border border-gray-150 p-5 rounded-2xl shadow-xs">
                  <h4 className="text-xs font-bold text-[#0A1D3D] uppercase tracking-wider pb-2 border-b border-gray-100">Detalles Públicos</h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1">
                      <label className="font-bold text-gray-750 block">URL Amigable del Club (Slug URL) *</label>
                      <div className="flex">
                        <span className="p-2.5 bg-slate-100 border border-r-0 border-gray-200 rounded-l-lg font-mono text-[10px] text-gray-500 shrink-0 select-none flex items-center">
                          /club/
                        </span>
                        <input
                          type="text"
                          required
                          pattern="^[a-zA-Z0-9\-]+$"
                          placeholder="padel-center"
                          className="w-full p-2.5 bg-white border border-gray-200 rounded-r-lg font-mono text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                          value={clubSlug}
                          onChange={(e) => setClubSlug(e.target.value)}
                        />
                      </div>
                      <span className="text-[10px] text-gray-400 block">Solo letras, números y guiones. Sin espacios.</span>
                    </div>

                    <div className="space-y-1 flex flex-col justify-end">
                      <label className="font-semibold text-gray-700 flex items-center gap-1.5 p-2 bg-slate-50 border border-gray-200 rounded-lg cursor-pointer max-w-max">
                        <input
                          type="checkbox"
                          className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                          checked={acceptsPublic}
                          onChange={(e) => setAcceptsPublic(e.target.checked)}
                        />
                        <span className="text-xs font-bold text-slate-800">Permitir Reservas desde la Web</span>
                      </label>
                      <span className="text-[10px] text-gray-400 block mt-1">Si se desactiva, el portal público mostrará el perfil, pero no permitirá agendar turnos.</span>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs">
                    <label className="font-bold text-gray-750 block">Descripción del Club para los Clientes *</label>
                    <textarea
                      rows={3}
                      required
                      placeholder="Describe la ubicación del club, infraestructura, servicios que ofreces, parqueadero, etc..."
                      className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-none text-xs"
                      value={publicDesc}
                      onChange={(e) => setPublicDesc(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1">
                      <label className="font-bold text-gray-750 block">URL del Logotipo Comercial (Cuadrado)</label>
                      <input
                        type="url"
                        placeholder="https://ejemplo.com/mi-logo.jpg"
                        className="w-full p-2.5 bg-white border border-gray-200 rounded-lg font-mono text-[11px] focus:outline-none"
                        value={publicLogo}
                        onChange={(e) => setPublicLogo(e.target.value)}
                      />
                      <span className="text-[9.5px] text-gray-400 block">Imagen 512x512px recomendada. Dejar vacío para usar predeterminado.</span>
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-gray-750 block">URL de la Portada Principal (Hero)</label>
                      <input
                        type="url"
                        placeholder="https://ejemplo.com/mi-cover.jpg"
                        className="w-full p-2.5 bg-white border border-gray-200 rounded-lg font-mono text-[11px] focus:outline-none"
                        value={publicCover}
                        onChange={(e) => setPublicCover(e.target.value)}
                      />
                      <span className="text-[9.5px] text-gray-400 block">Imagen panorámica recomendada. Dejar vacío para usar predeterminado.</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingClub}
                    className="w-full md:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-750 text-white font-bold text-xs rounded-xl shadow cursor-pointer transition-colors"
                  >
                    {savingClub ? "Guardando..." : "Guardar Cambios del Club"}
                  </button>
                </form>

                {/* LIVE PREVIEW LINK CARD */}
                <div className="space-y-4">
                  <div className="bg-[#0A1D3D] text-white p-5 rounded-3xl border border-[#00BFA6]/20 shadow-lg relative overflow-hidden flex flex-col justify-between h-full min-h-[300px]">
                    <div className="space-y-4 z-10">
                      <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest text-[#00BFA6]">
                        <Sparkles className="w-4 h-4 text-[#00BFA6] animate-pulse" /> Live Enlace Público
                      </div>
                      
                      <div className="space-y-1">
                        <h4 className="text-sm font-extrabold text-white">¡Comparte tu Portal!</h4>
                        <p className="text-[11px] text-teal-200 leading-relaxed">
                          La web de reservas de tu club está activa y disponible. Envía este enlace a tus clientes para que agenden sin contraseña.
                        </p>
                      </div>

                      <div className="p-3 bg-white/5 rounded-xl border border-white/10 space-y-1.5 font-mono text-[10px] break-all select-all flex justify-between items-center text-slate-205">
                        <span className="truncate">{window.location.protocol}//{window.location.host}/club/{clubSlug}</span>
                      </div>
                    </div>

                    <div className="space-y-2 pt-4 bg-transparent z-10">
                      <button
                        onClick={() => {
                          const url = `${window.location.protocol}//${window.location.host}/club/${clubSlug}`;
                          navigator.clipboard.writeText(url);
                          alert("¡Enlace del club copiado al portapapeles!");
                        }}
                        className="w-full py-2.5 bg-[#00BFA6] hover:bg-[#00BFA6]/90 text-[#0A1D3D] text-xs font-bold rounded-xl shadow cursor-pointer transition-transform duration-100 hover:scale-[1.02] active:scale-[0.98]"
                      >
                        Copiar Enlace Portal
                      </button>

                      <a
                        href={`/club/${clubSlug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="block w-full py-2.5 bg-white/10 hover:bg-white/15 text-center text-white text-xs font-bold rounded-xl cursor-copy transition-colors"
                      >
                        Ver Portal en Nueva Pestaña
                      </a>
                    </div>

                    {/* Gradient background decoration */}
                    <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-[#00BFA6]/5 rounded-full filter blur-xl"></div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* POPUP ADICIONAL: PRODUCTO NUEVO */}
      {isNewProdOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl border border-gray-100 overflow-hidden">
            <div className="p-4 border-b border-gray-100 bg-slate-50 flex justify-between items-center text-xs font-bold uppercase text-gray-800">
              <span>Registrar Ficha de Producto</span>
              <button onClick={() => setIsNewProdOpen(false)} className="text-gray-400 hover:text-gray-600 text-[11px] px-2 py-1">Cerrar</button>
            </div>
            
            <form onSubmit={handleCreateProduct} className="p-4 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-gray-650 block mb-1">Nombre Comercial del Producto *</label>
                <input
                  type="text"
                  placeholder="Ej: Gatorade Manzana 500ml"
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none"
                  value={prodForm.name}
                  onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-gray-650 block mb-1">Precio Venta (COP) *</label>
                  <input
                    type="number"
                    placeholder="Cobro público"
                    className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none"
                    value={prodForm.sale_price}
                    onChange={(e) => setProdForm({ ...prodForm, sale_price: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-gray-650 block mb-1">Costo Estimado (COP)</label>
                  <input
                    type="number"
                    placeholder="Precio compra"
                    className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none"
                    value={prodForm.estimated_cost}
                    onChange={(e) => setProdForm({ ...prodForm, estimated_cost: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-gray-650 block mb-1">Categoría General *</label>
                <select
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-lg"
                  value={prodForm.category_id}
                  onChange={(e) => setProdForm({ ...prodForm, category_id: e.target.value })}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-lg border border-gray-100">
                <label className="flex items-center gap-1.5 font-semibold text-gray-700">
                  <input
                    type="checkbox"
                    checked={prodForm.tracks_inventory}
                    onChange={(e) => setProdForm({ ...prodForm, tracks_inventory: e.target.checked })}
                  />
                  Maneja stock
                </label>
                <label className="flex items-center gap-1.5 font-semibold text-gray-700">
                  <input
                    type="checkbox"
                    checked={prodForm.is_alcoholic}
                    onChange={(e) => setProdForm({ ...prodForm, is_alcoholic: e.target.checked })}
                  />
                  Es Alcohólico
                </label>
              </div>

              {prodForm.tracks_inventory && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-semibold text-gray-650 block mb-1">Stock Inicial</label>
                    <input
                      type="number"
                      className="w-full p-2 bg-white border border-gray-200 rounded-md"
                      value={prodForm.initial_stock}
                      onChange={(e) => setProdForm({ ...prodForm, initial_stock: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-gray-650 block mb-1">Alerta Mínimo</label>
                    <input
                      type="number"
                      className="w-full p-2 bg-white border border-gray-200 rounded-md"
                      value={prodForm.minimum_quantity}
                      onChange={(e) => setProdForm({ ...prodForm, minimum_quantity: e.target.value })}
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 mt-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-sm"
              >
                Crear Registro
              </button>
            </form>
          </div>
        </div>
      )}

      {/* POPUP ADICIONAL: NUEVA CANCHA */}
      {isNewCourtOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl border border-gray-100 overflow-hidden">
            <div className="p-4 border-b border-gray-100 bg-slate-50 flex justify-between items-center text-xs font-bold uppercase text-gray-800">
              <span>Agregar Cancha de Padel</span>
              <button onClick={() => setIsNewCourtOpen(false)} className="text-gray-400 hover:text-gray-600 text-[11px] px-2 py-1">Cerrar</button>
            </div>
            <form onSubmit={handleCreateCourt} className="p-4 space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-gray-700">Identificación / Nombre de Cancha *</label>
                <input
                  type="text"
                  placeholder="Ej: Cancha Cristal 5 Panorámica, Cancha Single"
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none"
                  value={newCourtName}
                  onChange={(e) => setNewCourtName(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="font-semibold text-gray-700">Porción 60 min (COP) *</label>
                  <input
                    type="number"
                    className="w-full p-2.5 bg-white border border-gray-200 rounded-lg"
                    value={base60}
                    onChange={(e) => setBase60(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-gray-700">Porción 90 min (COP) *</label>
                  <input
                    type="number"
                    className="w-full p-2.5 bg-white border border-gray-200 rounded-lg"
                    value={base90}
                    onChange={(e) => setBase90(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-sm"
              >
                Grabar Cancha
              </button>
            </form>
          </div>
        </div>
      )}

      {/* POPUP ADICIONAL: NUEVO USUARIO */}
      {isNewUserOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl border border-gray-100 overflow-hidden">
            <div className="p-4 border-b border-gray-100 bg-slate-50 flex justify-between items-center text-xs font-bold uppercase text-gray-800">
              <span>Registrar Colaborador</span>
              <button onClick={() => setIsNewUserOpen(false)} className="text-gray-400 hover:text-gray-600 text-[11px] px-2 py-1">Cerrar</button>
            </div>
            
            <form onSubmit={handleCreateUser} className="p-4 space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-gray-700">Nombre Completo *</label>
                <input
                  type="text"
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none"
                  value={userForm.name}
                  onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-gray-700">Correo Corp o Personal *</label>
                <input
                  type="email"
                  placeholder="ej: nombre@clubos.com"
                  className="w-full p-2.5 font-mono bg-white border border-gray-200 rounded-lg focus:outline-none"
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-gray-700">Clave de Acceso Temporal *</label>
                <input
                  type="password"
                  className="w-full p-2.5 font-mono bg-white border border-gray-200 rounded-lg focus:outline-none"
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-gray-700">Asignar Rol de Sucursal *</label>
                <select
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-lg"
                  value={userForm.role}
                  onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                >
                  <option value="admin">Administrador (Control total)</option>
                  <option value="reception">Recepción / Cajero (Reservas, POS, Caja)</option>
                  <option value="bar">Barista (Cuentas, agregar bar)</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-sm"
              >
                Grabar Empleado
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
