import React, { useState, useEffect } from "react";
import { api } from "../api";
import { OwnerDashboardData } from "../types";
import { TrendingUp, Award, Activity, Receipt, CreditCard, ChevronRight, RefreshCw, BarChart2, Flame, Globe, UserCheck } from "lucide-react";

interface OwnerDashboardProps {
  refreshTrigger: number;
}

export default function OwnerDashboard({ refreshTrigger }: OwnerDashboardProps) {
  const [data, setData] = useState<OwnerDashboardData | null>(null);
  const [publicRatio, setPublicRatio] = useState({ publicCount: 0, internalCount: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReport = async () => {
    try {
      setLoading(true);
      setError(null);
      const [rep, reservations] = await Promise.all([
        api.getOwnerDashboard(),
        api.getReservations()
      ]);
      setData(rep);

      // Calcular proporción de canales de reserva de hoy
      const todayStr = new Date().toISOString().split("T")[0];
      const todayRes = reservations.filter(r => r.start_time.startsWith(todayStr) && r.status !== "cancelled");
      const publicCount = todayRes.filter(r => r.source === "public_portal").length;
      const internalCount = todayRes.length - publicCount;
      setPublicRatio({ publicCount, internalCount, total: todayRes.length });
    } catch (err: any) {
      setError(err.message || "Error al compilar el informe diario");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [refreshTrigger]);

  if (loading) {
    return <div className="py-12 text-center text-xs text-gray-400">Generando informe financiero y bento-grid de hoy...</div>;
  }

  if (error || !data) {
    return <div className="p-4 bg-rose-50 text-rose-850 rounded-xl text-xs">{error || "Error cargando reporte"}</div>;
  }

  return (
    <div className="w-full space-y-6 animate-fade-in-slide" id="owner-dashboard-container">
      
      {/* Bento Grid Principal */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="dashboard-metric-grid">
        
        {/* KPI 1: Ventas Totales */}
        <div className="bg-gradient-to-br from-[#0A1D3D] to-slate-900 p-5 rounded-2xl text-white space-y-2 shadow-sm relative overflow-hidden border border-[#00BFA6]/10">
          <div className="absolute right-3 top-3 opacity-10">
            <TrendingUp className="w-16 h-16 text-[#00BFA6]" />
          </div>
          <span className="block text-[10px] uppercase font-bold text-[#00BFA6] tracking-wider">Ingresos del Día</span>
          <h3 className="font-mono text-xl sm:text-2xl font-extrabold tracking-tight text-white">
            ${Math.round(data.total_sales).toLocaleString("es-CO")}
          </h3>
          <p className="text-[10px] text-slate-300">Pesos recaudados en cobro</p>
        </div>

        {/* KPI 2: Canchas vs Bar */}
        <div className="bg-white p-5 rounded-2xl border border-gray-150 shadow-sm space-y-1">
          <span className="block text-[10px] uppercase font-bold text-gray-500">Distribución Comercial</span>
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between items-center text-xs text-gray-700 font-medium">
              <span>🎾 Canchas:</span>
              <strong className="font-mono text-[#0A1D3D]">${Math.round(data.court_sales).toLocaleString("es-CO")}</strong>
            </div>
            <div className="flex justify-between items-center text-xs text-gray-700 font-bold">
              <span>🍺 Bar / Consumos:</span>
              <strong className="font-mono text-[#00BFA6]">${Math.round(data.bar_sales).toLocaleString("es-CO")}</strong>
            </div>
          </div>
        </div>

        {/* KPI 3: Ocupación */}
        <div className="bg-white p-5 rounded-2xl border border-gray-150 shadow-sm flex flex-col justify-between">
          <div>
            <span className="block text-[10px] uppercase font-bold text-gray-500">Ocupación de Canchas</span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-xl sm:text-2xl font-extrabold text-[#0A1D3D] font-mono">
                {data.occupancy_percentage}%
              </span>
              <span className="text-[10px] text-gray-400 font-medium">del día</span>
            </div>
          </div>

          {/* Barra Progreso SVG */}
          <div className="w-full bg-[#F2F4F7] h-1.5 rounded-full overflow-hidden mt-2">
            <div 
              className="bg-[#00BFA6] h-full rounded-full transition-all duration-500" 
              style={{ width: `${data.occupancy_percentage}%` }}
            ></div>
          </div>
        </div>

        {/* KPI 4: Tráfico Operacional */}
        <div className="bg-white p-5 rounded-2xl border border-gray-150 shadow-sm space-y-1.5">
          <span className="block text-[10px] uppercase font-bold text-gray-500">Movimiento Diario</span>
          <div className="grid grid-cols-2 gap-2 text-center pt-1.5">
            <div className="bg-[#F2F4F7] p-2 rounded-lg">
              <span className="block text-xs font-bold text-[#1A1F26]">{data.reservations_today}</span>
              <span className="text-[8.5px] text-gray-400">Reservas</span>
            </div>
            <div className="bg-[#F2F4F7] p-2 rounded-lg">
              <span className="block text-xs font-bold text-[#00BFA6]">{data.closed_accounts_count}</span>
              <span className="text-[8.5px] text-gray-400 font-medium font-semibold">Cierres POS</span>
            </div>
          </div>
        </div>

      </div>

      {/* Visualización de Productos e Inventario */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico de Ventas Cancha vs Bar Estilizado */}
        <div className="bg-white rounded-2xl p-5 border border-gray-150 shadow-sm space-y-4">
          <h3 className="font-bold text-gray-900 text-xs uppercase flex items-center gap-1.5">
            <BarChart2 className="w-4 h-4 text-[#0A1D3D]" />
            Balance de Ingresos Neto
          </h3>

          <div className="space-y-4 pt-1">
            {/* Canchas */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold text-gray-755">
                <span>Servicio Alquiler Canchas</span>
                <span className="font-mono text-[#0A1D3D]">${data.court_sales.toLocaleString("es-CO")} COP</span>
              </div>
              <div className="w-full bg-[#F2F4F7] h-2.5 rounded-full overflow-hidden">
                <div 
                  className="bg-[#0A1D3D] h-full rounded-full" 
                  style={{ 
                    width: `${data.total_sales > 0 ? (data.court_sales / data.total_sales) * 100 : 0}%` 
                  }}
                ></div>
              </div>
            </div>

            {/* Bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold text-gray-755">
                <span>Consumibles Bar & Snacks</span>
                <span className="font-mono text-[#00BFA6]">${data.bar_sales.toLocaleString("es-CO")} COP</span>
              </div>
              <div className="w-full bg-[#F2F4F7] h-2.5 rounded-full overflow-hidden">
                <div 
                  className="bg-[#00BFA6] h-full rounded-full" 
                  style={{ 
                    width: `${data.total_sales > 0 ? (data.bar_sales / data.total_sales) * 100 : 0}%` 
                  }}
                ></div>
              </div>
            </div>

            <div className="text-[10px] text-gray-400 text-center pt-1 flex justify-center gap-4">
              <span className="flex items-center gap-1 font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0A1D3D]"></span>
                Alquiler Cancha ({data.total_sales > 0 ? Math.round((data.court_sales / data.total_sales) * 100) : 0}%)
              </span>
              <span className="flex items-center gap-1 font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-[#00BFA6]"></span>
                Bar e Hidratación ({data.total_sales > 0 ? Math.round((data.bar_sales / data.total_sales) * 100) : 0}%)
              </span>
            </div>
          </div>
        </div>

        {/* GRÁFICO CANALES DE RESERVAS: ONLINE VS FÍSICO */}
        <div className="bg-white rounded-2xl p-5 border border-gray-150 shadow-sm space-y-4">
          <h3 className="font-bold text-gray-900 text-xs uppercase flex items-center gap-1.5">
            <Globe className="w-4 h-4 text-[#00BFA6]" />
            Canales de Captación (Hoy)
          </h3>

          <div className="space-y-4 pt-1">
            {/* Canal Web */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold text-gray-755">
                <span className="flex items-center gap-1 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-[#00BFA6]"></span> Portal Público Web
                </span>
                <span className="font-mono text-slate-805">{publicRatio.publicCount} Turnos</span>
              </div>
              <div className="w-full bg-[#F2F4F7] h-2.5 rounded-full overflow-hidden">
                <div 
                  className="bg-[#00BFA6] h-full rounded-full" 
                  style={{ 
                    width: `${publicRatio.total > 0 ? (publicRatio.publicCount / publicRatio.total) * 100 : 0}%` 
                  }}
                ></div>
              </div>
            </div>

            {/* Canal Interno */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold text-gray-755">
                <span className="flex items-center gap-1 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-[#0A1D3D]"></span> Recepción Física
                </span>
                <span className="font-mono text-slate-805">{publicRatio.internalCount} Turnos</span>
              </div>
              <div className="w-full bg-[#F2F4F7] h-2.5 rounded-full overflow-hidden">
                <div 
                  className="bg-[#0A1D3D] h-full rounded-full" 
                  style={{ 
                    width: `${publicRatio.total > 0 ? (publicRatio.internalCount / publicRatio.total) * 100 : 0}%` 
                  }}
                ></div>
              </div>
            </div>

            <div className="text-[10px] text-gray-400 text-center pt-1.5">
              <span>Proporción: <strong>{publicRatio.total > 0 ? Math.round((publicRatio.publicCount / publicRatio.total) * 100) : 0}% Web</strong> vs <strong>{publicRatio.total > 0 ? Math.round((publicRatio.internalCount / publicRatio.total) * 100) : 0}% Recepción</strong></span>
            </div>
          </div>
        </div>

        {/* TOP PRODUCTOS MÁS VENDIDOS */}
        <div className="bg-white rounded-2xl p-5 border border-gray-150 shadow-sm space-y-4">
          <h3 className="font-bold text-gray-900 text-xs uppercase flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-[#00BFA6]" />
            Top 5 Productos e Hidratantes
          </h3>

          <div className="divide-y divide-gray-100">
            {data.top_products.length === 0 ? (
              <div className="text-center py-10 text-xs text-gray-400 font-medium">
                No hay ventas de bar registradas hoy.
              </div>
            ) : (
              data.top_products.map((prod, idx) => (
                <div key={idx} className="flex justify-between items-center py-2.5">
                  <div className="flex items-center gap-2.5 truncate">
                    <span className="w-5 h-5 flex items-center justify-center bg-[#00BFA6]/10 text-[#00BFA6] text-[10px] font-extrabold rounded-full shrink-0">
                      #{idx + 1}
                    </span>
                    <span className="text-xs font-bold text-[#1A1F26] truncate">{prod.name}</span>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 font-bold text-xs">
                    <span className="text-gray-400">{prod.qty} u</span>
                    <span className="font-mono text-[#0A1D3D]">${Math.round(prod.total).toLocaleString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
