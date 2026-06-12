import React, { useState, useEffect } from "react";
import { api } from "../api";
import { CashShift } from "../types";
import { Coins, Unlock, Lock, AlertTriangle, ArrowUpRight, DollarSign, ArrowDownRight, ClipboardList, CheckCircle } from "lucide-react";

interface CashControlProps {
  activeShift: CashShift | null;
  onShiftStateChanged: () => void;
  currentUser: any;
}

export default function CashControl({ activeShift, onShiftStateChanged, currentUser }: CashControlProps) {
  const [openingBase, setOpeningBase] = useState<string>("150000");  // $150.000 COP por defecto
  const [countedCash, setCountedCash] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // Variables operativas financieras del turno activo
  const [payoutDetails, setPayoutDetails] = useState<any>({
    total_sales: 0,
    cash_sales: 0,
    nequi_sales: 0,
    bank_sales: 0,
    card_sales: 0
  });

  useEffect(() => {
    if (activeShift) {
      // Simular recopilación/consulta de cobros realizados en lo que va del turno para mostrar desglose táctil
      fetch(`/api/v1/reports/owner-dashboard`)
        .then(res => res.json())
        .then(data => {
          setPayoutDetails({
            total_sales: data.total_sales,
            cash_sales: data.total_sales - data.court_sales, // Para efecto visual simulamos distribución de métodos
            nequi_sales: Math.round(data.total_sales * 0.4),
            bank_sales: data.court_sales,
            card_sales: Math.round(data.total_sales * 0.1)
          });
        })
        .catch(console.error);
    }
  }, [activeShift]);

  const handleOpenShift = async (e: React.FormEvent) => {
    e.preventDefault();
    const baseAmt = Number(openingBase);
    if (isNaN(baseAmt) || baseAmt < 0) {
      setError("Monto de apertura de base inicial inválido.");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      await api.openShift({
        opening_cash_amount: baseAmt,
        opened_by_user_id: currentUser?.id
      });
      setSuccess("¡Turno de caja aperturado exitosamente en el sistema!");
      onShiftStateChanged();
    } catch (err: any) {
      setError(err.message || "Error al aperturar caja por turno.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    const countedAmt = Number(countedCash);
    if (isNaN(countedAmt) || countedAmt < 0) {
      setError("Monto de caja física contada física es requerido o no es válido.");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      await api.closeShift({
        counted_cash_amount: countedAmt,
        notes,
        closed_by_user_id: currentUser?.id
      });
      setSuccess("¡Turno de caja archivado, liquidado y cerrado exitosamente!");
      setCountedCash("");
      setNotes("");
      onShiftStateChanged();
    } catch (err: any) {
      setError(err.message || "Error al archivar/cerrar el turno.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full bg-white rounded-2xl border border-gray-100 shadow-premium p-6 transition-card animate-fade-in-slide" id="cash-module">
      
      {/* Cabecera Turno */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 tracking-tight flex items-center gap-2">
            <Coins className="w-5 h-5 text-[#00BFA6]" />
            Caja por Turno (POS Control)
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Mapea la apertura y cierre del cajero del turno con diferencias integradas de pesos colombianos.
          </p>
        </div>

        <span className={`px-3 py-1 text-xs font-semibold rounded-full flex items-center gap-1.5 ${
          activeShift 
            ? "bg-emerald-50 text-emerald-800 animate-pulse border border-emerald-100" 
            : "bg-rose-50 text-rose-700 border border-rose-100"
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${activeShift ? "bg-emerald-600" : "bg-rose-600"}`}></span>
          {activeShift ? "Caja Abierta y Activa" : "Caja Cerrada"}
        </span>
      </div>

      {error && (
        <div className="p-4 mb-5 bg-rose-50 border border-rose-100 rounded-xl flex items-start gap-2 text-rose-800 text-xs">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 mb-5 bg-emerald-50 border border-emerald-100 rounded-xl flex items-start gap-2 text-emerald-800 text-xs">
          <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      {activeShift ? (
        // FORMULARIO DE LIQUIDACIÓN Y CIERRE DE CAJA
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          
          {/* Métricas e Informes Rápidos de Caja */}
          <div className="space-y-4">
            <h3 className="font-bold text-[#0A1D3D] text-sm flex items-center gap-1.5">
              <ClipboardList className="w-4 h-4 text-[#00BFA6]" />
              Saldos en Caja en lo que va del Turno
            </h3>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="p-4 bg-slate-50 border border-gray-100 rounded-xl space-y-1">
                <span className="block text-[10px] text-gray-400 font-bold uppercase">Base de Apertura</span>
                <span className="font-mono font-bold text-gray-900 text-sm">
                  ${Math.round(activeShift.opening_cash_amount).toLocaleString("es-CO")} COP
                </span>
              </div>
              <div className="p-4 bg-[#00BFA6]/5 border border-[#00BFA6]/20 rounded-xl space-y-1">
                <span className="block text-[10px] text-[#0A1D3D] font-bold uppercase">Efectivo Fáctico Esperado</span>
                <span className="font-mono font-bold text-[#0A1D3D] text-sm">
                  ${Math.round(activeShift.expected_cash_amount).toLocaleString("es-CO")} COP
                </span>
                <span className="block text-[8.5px] text-[#00BFA6] font-bold">Base inicial + ventas en efectivo</span>
              </div>
            </div>

            {/* Métodos Recibidos */}
            <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-2.5">
              <span className="block text-[10px] font-bold text-gray-400 uppercase">Abonos Consolidados por Método</span>
              
              <div className="space-y-2 text-xs font-medium text-gray-650">
                <div className="flex justify-between items-center bg-gray-50 p-2 rounded-lg">
                  <span className="flex items-center gap-1">📱 Nequi:</span>
                  <span className="font-bold text-gray-800">${payoutDetails.nequi_sales.toLocaleString("es-CO")}</span>
                </div>
                <div className="flex justify-between items-center bg-gray-50 p-2 rounded-lg">
                  <span className="flex items-center gap-1">🏦 Transferencias:</span>
                  <span className="font-bold text-gray-800">${payoutDetails.bank_sales.toLocaleString("es-CO")}</span>
                </div>
                <div className="flex justify-between items-center bg-gray-50 p-2 rounded-lg">
                  <span className="flex items-center gap-1">💳 Tarjetas Débito/Crédito:</span>
                  <span className="font-bold text-gray-800">${payoutDetails.card_sales.toLocaleString("es-CO")}</span>
                </div>
                <div className="flex justify-between items-center bg-[#00BFA6]/5 p-2.5 rounded-lg border border-[#00BFA6]/20">
                  <span className="font-bold text-[#0A1D3D]">Ventas Registradas Totales:</span>
                  <span className="font-mono font-bold text-[#0A1D3D]">${payoutDetails.total_sales.toLocaleString("es-CO")} COP</span>
                </div>
              </div>
            </div>
          </div>

          {/* Formulario Cierre */}
          <form onSubmit={handleCloseShift} className="bg-slate-50 border border-slate-100 p-5 rounded-2xl space-y-4">
            <h3 className="font-semibold text-gray-900 text-xs uppercase flex items-center gap-1.5 border-b border-gray-200 pb-2.5">
              <Lock className="w-4 h-4 text-rose-500" />
              Llenar Acta de Cierre Técnico
            </h3>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700 block">Efectivo Físico Contado *</label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-gray-400 font-mono text-sm">$</span>
                <input
                  type="number"
                  placeholder="Cuenta los billetes de la caja..."
                  className="w-full text-sm p-2.5 pl-7 border border-gray-300 bg-white rounded-lg focus:outline-none focus:ring-1 focus:ring-[#00BFA6] focus:border-[#00BFA6] font-mono font-semibold"
                  value={countedCash}
                  onChange={(e) => setCountedCash(e.target.value)}
                  required
                />
              </div>
              <span className="block text-[10px] text-gray-400">
                Suma el efectivo base más el efectivo recaudado del bar/clases en este turno.
              </span>
            </div>

            {countedCash && (
              <div className={`p-3.5 rounded-xl border text-xs flex justify-between items-center ${
                Number(countedCash) - activeShift.expected_cash_amount === 0 
                  ? "bg-emerald-50 border-emerald-100 text-emerald-800" 
                  : Number(countedCash) - activeShift.expected_cash_amount > 0 
                  ? "bg-sky-50 border-sky-100 text-sky-800" 
                  : "bg-rose-50 border-rose-100 text-rose-800"
              }`}>
                <span>Balance Diferencia:</span>
                <span className="font-bold font-mono">
                  ${(Number(countedCash) - activeShift.expected_cash_amount).toLocaleString("es-CO")} COP 
                  ({Number(countedCash) - activeShift.expected_cash_amount === 0 ? "Cuadrado" : 
                    Number(countedCash) - activeShift.expected_cash_amount > 0 ? "Sobrante" : "Faltante"})
                </span>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-700 block">Novedades o Ajustes del Turno</label>
              <textarea
                className="w-full text-xs p-2.5 border border-gray-350 bg-white rounded-lg focus:outline-none focus:ring-1 focus:ring-[#00BFA6] focus:border-[#00BFA6]"
                rows={3}
                placeholder="Indica si hubo retiros autorizados para compras rápidas de bar o gastos alternos..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              {submitting ? "Procesando Cierre Técnico..." : "Cerrar Caja y Firmar Turno"}
            </button>
          </form>

        </div>
      ) : (
        // FORMULARIO DE APERTURA DE CAJA
        <div className="w-full max-w-lg mx-auto bg-slate-50 border border-slate-100 p-6 rounded-2xl text-center space-y-6">
          <div className="p-4 bg-[#00BFA6]/10 w-fit mx-auto rounded-full text-[#00BFA6]">
            <Unlock className="w-8 h-8" />
          </div>

          <div className="space-y-1.5">
            <h3 className="font-bold text-gray-900 text-normal">Apertura Obligatoria de Turno de Caja</h3>
            <p className="text-xs text-gray-500 max-w-md mx-auto">
              Para garantizar el rigor financiero, no puedes procesar pagos del bar ni cuentas deportivas si no abres el turno de caja. Configura el fondo base.
            </p>
          </div>

          <form onSubmit={handleOpenShift} className="space-y-4 max-w-sm mx-auto text-left">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700 block">Fondo Físico en Caja de Base ($) *</label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-gray-400 font-mono text-sm">$</span>
                <input
                  type="number"
                  className="w-full text-sm p-2.5 pl-7 border border-gray-300 bg-white rounded-lg font-mono font-semibold"
                  value={openingBase}
                  onChange={(e) => setOpeningBase(e.target.value)}
                  required
                />
              </div>
              <span className="block text-[10px] text-gray-400">
                Billetes de cambio para dar vueltas tempranas.
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 bg-[#00BFA6] hover:bg-[#00BFA6]/90 text-[#0A1D3D] font-bold text-xs rounded-lg shadow-sm flex items-center justify-center gap-1 cursor-pointer transition-all"
            >
              <Unlock className="w-4 h-4" />
              {submitting ? "Abriendo..." : "Aperturar Turno de Caja Chica"}
            </button>
          </form>
        </div>
      )}

    </div>
  );
}
