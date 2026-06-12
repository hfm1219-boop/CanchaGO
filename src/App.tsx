import React, { useState, useEffect } from "react";
import { api } from "./api";
import { User, CashShift } from "./types";
import CalendarView from "./components/CalendarView";
import PosTerminal from "./components/PosTerminal";
import CashControl from "./components/CashControl";
import OwnerDashboard from "./components/OwnerDashboard";
import AdminSettings from "./components/AdminSettings";
import PublicPortal from "./components/PublicPortal";
import { 
  Lock, LayoutDashboard, Calendar, ShoppingCart, 
  Coins, Settings, LogOut, ChevronRight, User as UserIcon, HelpCircle, Activity
} from "lucide-react";

export default function App() {
  // Renderizado instantáneo del Portal Público si el path inicia con /club/ para evitar pantallas de login administrativas
  const isPublicPortal = window.location.pathname.startsWith("/club/");
  const clubSlug = isPublicPortal ? window.location.pathname.split("/")[2] : null;

  if (isPublicPortal && clubSlug) {
    return <PublicPortal clubSlug={clubSlug} />;
  }

  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [activeShift, setActiveShift] = useState<CashShift | null>(null);
  
  // Ruteo simple por secciones
  const [activeTab, setActiveTab] = useState<string>("reservations");

  // Credenciales y estados de login
  const [email, setEmail] = useState("caja@clubos.com"); // Precargado recepción para demo rápida
  const [password, setPassword] = useState("caja");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Gatillador de actualización de estado para recargas cruzadas
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const checkSession = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("clubos_token");
      if (token) {
        const user = await api.getMe();
        setCurrentUser(user);
        
        // Ajustar pestaña por defecto dependiendo del rol de seguridad
        if (user.role === "bar") {
          setActiveTab("pos");
        } else if (user.role === "admin") {
          setActiveTab("dashboard");
        } else {
          setActiveTab("reservations");
        }
      }
    } catch (err) {
      localStorage.removeItem("clubos_token");
      setCurrentUser(null);
    } finally {
      setLoading(false);
    }
  };

  const syncShift = async () => {
    try {
      const shift = await api.getActiveShift();
      setActiveShift(shift);
    } catch (err) {
      console.error("Error sincronizando caja", err);
    }
  };

  useEffect(() => {
    checkSession();
  }, []);

  useEffect(() => {
    if (currentUser) {
      syncShift();
    }
  }, [currentUser, refreshTrigger]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    try {
      const data = await api.login(email, password);
      localStorage.setItem("clubos_token", data.token);
      setCurrentUser(data.user);
      
      // Ajustar tab por defecto
      if (data.user.role === "bar") {
        setActiveTab("pos");
      } else if (data.user.role === "admin") {
        setActiveTab("dashboard");
      } else {
        setActiveTab("reservations");
      }

      await syncShift();
    } catch (err: any) {
      setLoginError(err.message || "Correo o contraseña no autorizados.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("clubos_token");
    setCurrentUser(null);
    setActiveShift(null);
  };

  const handleCrossRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A1D3D] flex items-center justify-center font-sans">
        <div className="text-center text-slate-300 text-xs">
          <Activity className="w-10 h-10 text-[#00BFA6] animate-bounce mx-auto mb-3" />
          <h2 className="text-lg font-bold text-white mb-1">CanchaGo</h2>
          <p className="text-[11px] text-teal-400">Iniciando plataforma deportiva inteligente...</p>
        </div>
      </div>
    );
  }

  // PANTALLA 1: LOGIN CORPORATIVO
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#0A1D3D] flex items-center justify-center font-sans p-4 relative overflow-hidden" id="login-layout">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#00BFA6]/10 via-[#0A1D3D] to-[#0A1D3D] z-0"></div>
        
        <div className="w-full max-w-md bg-[#1A1F26] border border-slate-800 rounded-3xl p-8 shadow-2xl relative z-10 backdrop-blur-md space-y-6">
          
          <div className="text-center space-y-2">
            <div className="w-12 h-12 bg-[#00BFA6] rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-[#00BFA6]/30 text-[#0A1D3D]">
              <Activity className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white font-sans">CanchaGo</h1>
            <p className="text-xs text-slate-400">Plataforma de Control Deportivo y Gestión de Turnos</p>
          </div>

          {loginError && (
            <div className="p-3.5 bg-rose-950/40 border border-rose-900/40 rounded-xl text-xs text-rose-350 text-rose-300">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-350 block">Correo Electrónico Corporativo</label>
              <input
                type="email"
                className="w-full text-xs font-mono p-3 bg-slate-950 border border-slate-800 focus:border-[#00BFA6] rounded-xl text-slate-100 focus:outline-none"
                placeholder="usuario@clubos.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-350 block">Contraseña Temporal</label>
              <input
                type="password"
                className="w-full text-xs font-mono p-3 bg-slate-950 border border-slate-800 focus:border-[#00BFA6] rounded-xl text-slate-100 focus:outline-none"
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-[#00BFA6] hover:bg-[#00BFA6]/90 text-xs font-bold text-[#0A1D3D] rounded-xl shadow-lg hover:shadow-[#00BFA6]/20 transition-all cursor-pointer"
            >
              Iniciar Sesión en Sucursal
            </button>
          </form>

          {/* Guía Informativa de Prueba */}
          <div className="bg-[#0A1D3D]/80 p-4 rounded-2xl border border-slate-800/80 space-y-2">
            <span className="text-[10px] uppercase font-bold text-[#A6E22E] tracking-wider flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5" />
              Credenciales de Demostración (Fase 1)
            </span>
            <p className="text-[10.5px] text-slate-300 leading-relaxed font-sans">
              Para testear el rigor de los roles de la Fase 1, ingresa como:
            </p>
            <div className="grid grid-cols-3 gap-1.5 text-[9.5px] font-mono text-slate-300">
              <div className="p-1 bg-slate-905 bg-[#1A1F26] border border-slate-800 rounded text-center">
                <span className="block font-bold text-[#A6E22E]">Admin</span>
                <span>admin@clubos.com</span>
                <span className="block text-[8.5px] text-gray-500">Clave: admin</span>
              </div>
              <div className="p-1 bg-slate-905 bg-[#1A1F26] border border-slate-800 rounded text-center">
                <span className="block font-bold text-[#00BFA6]">Caja/Recep</span>
                <span>caja@clubos.com</span>
                <span className="block text-[8.5px] text-gray-500">Clave: caja</span>
              </div>
              <div className="p-1 bg-slate-905 bg-[#1A1F26] border border-slate-800 rounded text-center">
                <span className="block font-bold text-amber-500">Barra/POS</span>
                <span>bar@clubos.com</span>
                <span className="block text-[8.5px] text-gray-500">Clave: bar</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    );
  }

  // RUTEADO DE MENU Y PERMISOS POR ROLES
  const isTabVisible = (tabKey: string) => {
    const role = currentUser.role;
    if (role === "bar") {
      // Barista solo ve POS
      return tabKey === "pos";
    }
    if (role === "reception") {
      // Recepcionista no ve Reporte dueño ni Ajustes avanzados
      return ["reservations", "pos", "cash"].includes(tabKey);
    }
    // Admin ve todo
    return true;
  };

  return (
    <div className="min-h-screen bg-[#F2F4F7] font-sans flex flex-col justify-between text-[#1A1F26]" id="app-layout">
      
      {/* 1. SECCIÓN: COMPONENT HEADER / NAVEGACIÓN */}
      <header className="bg-[#0A1D3D] text-white shadow-md border-b border-[#00BFA6]/20 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex justify-between items-center bg-[#0A1D3D]">
          
          {/* Logo CanchaGo */}
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-[#00BFA6] rounded-xl text-[#0A1D3D]">
              <Activity className="w-5 h-5 font-bold" />
            </div>
            <div>
              <h1 className="font-extrabold text-sm tracking-tight text-white flex items-center gap-1">
                CanchaGo
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#A6E22E]"></span>
              </h1>
              <p className="text-[9.5px] text-[#00BFA6] tracking-wide font-bold uppercase">Gestión Deportiva Inteligente</p>
            </div>
          </div>

          {/* Menú de Tabs */}
          <nav className="hidden md:flex items-center gap-1.5 text-xs font-semibold">
            {isTabVisible("dashboard") && (
              <button
                onClick={() => setActiveTab("dashboard")}
                className={`px-3.5 py-2.5 rounded-lg flex items-center gap-2 transition-all cursor-pointer duration-200 ${
                  activeTab === "dashboard" ? "bg-[#00BFA6] text-[#0A1D3D] font-bold shadow-sm scale-[1.02]" : "hover:bg-[#00BFA6]/10 text-[#F2F4F7] hover:text-white"
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                Dueño Dashboard
              </button>
            )}

            {isTabVisible("reservations") && (
              <button
                onClick={() => setActiveTab("reservations")}
                className={`px-3.5 py-2.5 rounded-lg flex items-center gap-2 transition-all cursor-pointer duration-200 ${
                  activeTab === "reservations" ? "bg-[#00BFA6] text-[#0A1D3D] font-bold shadow-sm scale-[1.02]" : "hover:bg-[#00BFA6]/10 text-[#F2F4F7] hover:text-white"
                }`}
              >
                <Calendar className="w-4 h-4" />
                Calendario Reservas
              </button>
            )}

            {isTabVisible("pos") && (
              <button
                onClick={() => setActiveTab("pos")}
                className={`px-3.5 py-2.5 rounded-lg flex items-center gap-2 transition-all cursor-pointer duration-200 ${
                  activeTab === "pos" ? "bg-[#00BFA6] text-[#0A1D3D] font-bold shadow-sm scale-[1.02]" : "hover:bg-[#00BFA6]/10 text-[#F2F4F7] hover:text-white"
                }`}
              >
                <ShoppingCart className="w-4 h-4" />
                POS & Bar Abierto
              </button>
            )}

            {isTabVisible("cash") && (
              <button
                onClick={() => setActiveTab("cash")}
                className={`px-3.5 py-2.5 rounded-lg flex items-center gap-2 transition-all cursor-pointer duration-200 ${
                  activeTab === "cash" ? "bg-[#00BFA6] text-[#0A1D3D] font-bold shadow-sm scale-[1.02]" : "hover:bg-[#00BFA6]/10 text-[#F2F4F7] hover:text-white"
                }`}
              >
                <Coins className="w-4 h-4" />
                Caja por Turno
              </button>
            )}

            {isTabVisible("settings") && (
              <button
                onClick={() => setActiveTab("settings")}
                className={`px-3.5 py-2.5 rounded-lg flex items-center gap-2 transition-all cursor-pointer duration-200 ${
                  activeTab === "settings" ? "bg-[#00BFA6] text-[#0A1D3D] font-bold shadow-sm scale-[1.02]" : "hover:bg-[#00BFA6]/10 text-[#F2F4F7] hover:text-white"
                }`}
              >
                <Settings className="w-4 h-4" />
                Administración
              </button>
            )}
          </nav>

          {/* Información Perfil Empleado */}
          <div className="flex items-center gap-3">
            <div className="text-right leading-tight hidden sm:block">
              <span className="block text-xs font-bold text-white">{currentUser.name}</span>
              <span className={`inline-block text-[8.5px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                currentUser.role === "admin" ? "bg-[#A6E22E] text-[#1A1F26]" :
                currentUser.role === "reception" ? "bg-[#00BFA6]/20 text-[#00BFA6]" :
                "bg-amber-500/20 text-amber-300"
              }`}>
                {currentUser.role}
              </span>
            </div>

            <div className="p-1 border border-slate-700 rounded-full text-slate-350 hidden sm:block">
              <UserIcon className="w-4 h-4" />
            </div>

            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-[#00BFA6] rounded-lg hover:bg-[#00BFA6]/10 transition-colors"
              title="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

        </div>
      </header>

      {/* Navegación Móvil (Tabs inferiores en pantallas chicas) */}
      <nav className="md:hidden bg-[#0A1D3D] text-slate-400 border-t border-slate-800 grid grid-cols-5 text-center text-[9px] py-1 fixed bottom-0 left-0 right-0 z-35">
        {isTabVisible("dashboard") && (
          <button 
            onClick={() => setActiveTab("dashboard")} 
            className={`flex flex-col items-center py-1 ${activeTab === "dashboard" ? "text-[#00BFA6]" : ""}`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard</span>
          </button>
        )}
        {isTabVisible("reservations") && (
          <button 
            onClick={() => setActiveTab("reservations")} 
            className={`flex flex-col items-center py-1 ${activeTab === "reservations" ? "text-[#00BFA6]" : ""}`}
          >
            <Calendar className="w-4 h-4" />
            <span>Reservas</span>
          </button>
        )}
        {isTabVisible("pos") && (
          <button 
            onClick={() => setActiveTab("pos")} 
            className={`flex flex-col items-center py-1 ${activeTab === "pos" ? "text-[#00BFA6]" : ""}`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>POS Bar</span>
          </button>
        )}
        {isTabVisible("cash") && (
          <button 
            onClick={() => setActiveTab("cash")} 
            className={`flex flex-col items-center py-1 ${activeTab === "cash" ? "text-[#00BFA6]" : ""}`}
          >
            <Coins className="w-4 h-4" />
            <span>Caja</span>
          </button>
        )}
        {isTabVisible("settings") && (
          <button 
            onClick={() => setActiveTab("settings")} 
            className={`flex flex-col items-center py-1 ${activeTab === "settings" ? "text-[#00BFA6]" : ""}`}
          >
            <Settings className="w-4 h-4" />
            <span>Ajustes</span>
          </button>
        )}
      </nav>

      {/* 2. SECCIÓN: CUERPO PRINCIPAL DEL RENDER */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex-1 w-full pb-20 md:pb-8 bg-[#F2F4F7]" id="main-slot">
        
        {/* Alerta si no hay turno abierto de caja y el rol requiere procesar pagos */}
        {!activeShift && ["reception", "admin"].includes(currentUser.role) && activeTab !== "cash" && (
          <div className="mb-5 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-2.5 text-[#1A1F26] text-xs">
            <Coins className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
            <div>
              <strong className="block font-bold text-[#0A1D3D]">Turno de Caja Inactivo / Cerrado de Hoy</strong>
              <span>
                Para procesar y recibir abonos en el POS o liquidar reservas, debes aperturar la base en la pestaña 
                <button onClick={() => setActiveTab("cash")} className="font-bold underline text-[#00BFA6] ml-1">Caja por Turno</button>.
              </span>
            </div>
          </div>
        )}

        {/* CONTENEDOR DE RENDERING DINÁMICO */}
        <div className="space-y-6">
          
          {activeTab === "dashboard" && isTabVisible("dashboard") && (
            <OwnerDashboard refreshTrigger={refreshTrigger} />
          )}

          {activeTab === "reservations" && isTabVisible("reservations") && (
            <CalendarView 
              currentUser={currentUser} 
              onReservationCreated={handleCrossRefresh} 
            />
          )}

          {activeTab === "pos" && isTabVisible("pos") && (
            <PosTerminal 
              currentUser={currentUser} 
              activeShift={activeShift}
              onRefreshShift={handleCrossRefresh}
              refreshTrigger={refreshTrigger}
            />
          )}

          {activeTab === "cash" && isTabVisible("cash") && (
            <CashControl 
              activeShift={activeShift} 
              onShiftStateChanged={handleCrossRefresh}
              currentUser={currentUser}
            />
          )}

          {activeTab === "settings" && isTabVisible("settings") && (
            <AdminSettings 
              currentUser={currentUser} 
              onRefreshTrigger={handleCrossRefresh} 
            />
          )}

        </div>

      </main>

      {/* 3. SECCIÓN: FOOTER */}
      <footer className="bg-[#FFFFFF] border-t border-gray-200 py-4 text-center text-[10.5px] text-slate-455 text-slate-400 font-sans hidden md:block">
        <p>CanchaGo © {new Date().getFullYear()} · Sistema Operativo Interno de Sucursal de Alta Velocidad Operativa</p>
      </footer>

    </div>
  );
}
