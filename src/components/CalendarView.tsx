import React, { useState, useEffect } from "react";
import { api } from "../api";
import { Court, Reservation, Customer, ReservationStatus, CourtStatus } from "../types";
import { Plus, Calendar, Clock, User, Check, Users, ShieldAlert, CheckCircle, Play, XCircle, AlertTriangle, Sparkles, Edit, Trash2 } from "lucide-react";

interface CalendarViewProps {
  onReservationCreated: () => void;
  currentUser: any;
}

export default function CalendarView({ onReservationCreated, currentUser }: CalendarViewProps) {
  const [courts, setCourts] = useState<Court[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Estados del Formulario de Reserva Nueva
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCourtId, setSelectedCourtId] = useState("");
  const [selectedStartTime, setSelectedStartTime] = useState("");
  const [selectedDuration, setSelectedDuration] = useState<60 | 90>(60);
  const [searchPhone, setSearchPhone] = useState("");
  const [customerSuggestions, setCustomerSuggestions] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [selectedCustomerName, setSelectedCustomerName] = useState("");
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");
  const [notes, setNotes] = useState("");
  
  // Estado para detalles/gestión de reserva existente al hacer click
  const [selectedRes, setSelectedRes] = useState<Reservation | null>(null);
  const [resCustomer, setResCustomer] = useState<Customer | null>(null);
  const [resCourt, setResCourt] = useState<Court | null>(null);

  // Estados de control temporal del día seleccionado
  const [viewDateStr, setViewDateStr] = useState(() => new Date().toISOString().split("T")[0]);

  // --- Estados de Gestión de Solicitudes Públicas (Fase 2) ---
  const [pendingPortalRequests, setPendingPortalRequests] = useState<Reservation[]>([]);
  const [showPortalRequestsPanel, setShowPortalRequestsPanel] = useState(false);
  const [rejectingResId, setRejectingResId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [editingRequest, setEditingRequest] = useState<Reservation | null>(null);
  const [editCourtId, setEditCourtId] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editStartTime, setEditStartTime] = useState("");
  const [editDuration, setEditDuration] = useState<60 | 90>(60);

  // Generar lista de horas para el render del calendario (06:00 a 23:00)
  const hoursOfOperation = Array.from({ length: 18 }, (_, i) => {
    const hr = i + 6;
    return `${hr.toString().padStart(2, "0")}:00`;
  });

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [courtsData, resData] = await Promise.all([
        api.getCourts(),
        api.getReservations(),
      ]);
      setCourts(courtsData);
      setReservations(resData);

      // Filtrar solicitudes públicas pendientes
      const pendingPublics = resData.filter(r => r.source === "public_portal" && r.status === "pending");
      setPendingPortalRequests(pendingPublics);
    } catch (err: any) {
      setError(err.message || "Error al conectar con la API de reservas.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPortalRequest = async (id: string) => {
    try {
      setError(null);
      await api.confirmReservationRequest(id, currentUser?.id || "user-reception");
      loadData();
      onReservationCreated();
    } catch (err: any) {
      setError(err.message || "Error al confirmar solicitud.");
    }
  };

  const handleRejectPortalRequest = async (id: string) => {
    if (!rejectionReason.trim()) {
      alert("Por favor describa el motivo del rechazo.");
      return;
    }
    try {
      setError(null);
      await api.rejectReservationRequest(id, currentUser?.id || "user-reception", rejectionReason.trim());
      setRejectingResId(null);
      setRejectionReason("");
      loadData();
      onReservationCreated();
    } catch (err: any) {
      setError(err.message || "Error al rechazar solicitud.");
    }
  };

  const handleOpenEditRequest = (req: Reservation) => {
    setEditingRequest(req);
    setEditCourtId(req.court_id);
    const datePart = req.start_time.split("T")[0];
    const timePart = req.start_time.split("T")[1].substring(0, 5);
    setEditDate(datePart);
    setEditStartTime(timePart);
    setEditDuration(req.duration_minutes);
  };

  const handleSaveEditRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRequest) return;
    try {
      setError(null);
      const startIso = new Date(`${editDate}T${editStartTime}:00`).toISOString();
      const court = courts.find(c => c.id === editCourtId);
      const price = editDuration === 60 ? court?.base_price_60 : court?.base_price_90;
      
      await api.patchReservation(editingRequest.id, {
        court_id: editCourtId,
        start_time: startIso,
        duration_minutes: editDuration,
        price
      });
      
      setEditingRequest(null);
      loadData();
    } catch (err: any) {
      setError(err.message || "Error al modificar solicitud.");
    }
  };

  useEffect(() => {
    loadData();
    // Cargar clientes iniciales para sugerencia
    api.getCustomers().then(setCustomers).catch(console.error);
  }, [viewDateStr]);

  const handleSearchPhoneChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchPhone(val);
    
    if (val.trim().length >= 3) {
      api.getCustomers(val).then(setCustomerSuggestions).catch(console.error);
    } else {
      setCustomerSuggestions([]);
    }
  };

  const handleSelectCustomer = (cust: Customer) => {
    setSelectedCustomerId(cust.id);
    setSelectedCustomerName(cust.name);
    setSearchPhone(cust.phone);
    setCustomerSuggestions([]);
  };

  const handleCreateReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      let finalCustomerId = selectedCustomerId;
      const phoneToUse = newCustomerPhone.trim() || searchPhone.trim();

      // Si no seleccionó un cliente pero escribió uno nuevo velozmente
      if (!finalCustomerId && newCustomerName.trim() && phoneToUse) {
        const newCust = await api.createCustomer({
          name: newCustomerName.trim(),
          phone: phoneToUse,
        });
        finalCustomerId = newCust.id;
        // Recargar clientes locales
        const updatedCusts = await api.getCustomers();
        setCustomers(updatedCusts);
      }

      if (!finalCustomerId) {
        throw new Error("Debe asociar un cliente existente o registrar uno nuevo rápidamente.");
      }

      // Validar fecha y hora
      if (!selectedStartTime) {
        throw new Error("Debe fijar una hora de inicio.");
      }

      const startTimeIso = new Date(`${viewDateStr}T${selectedStartTime}:00`);

      await api.createReservation({
        court_id: selectedCourtId,
        customer_id: finalCustomerId,
        start_time: startTimeIso.toISOString(),
        duration_minutes: selectedDuration,
        notes: notes,
        created_by_user_id: currentUser?.id,
      });

      // Limpieza formulario
      setIsModalOpen(false);
      setSelectedCourtId("");
      setSelectedStartTime("");
      setSelectedCustomerId("");
      setSelectedCustomerName("");
      setNewCustomerName("");
      setNewCustomerPhone("");
      setSearchPhone("");
      setNotes("");
      
      // Recargar datos
      loadData();
      onReservationCreated();
    } catch (err: any) {
      setError(err.message || "Error al guardar reserva.");
    }
  };

  const handleOpenNewResModal = (courtId: string, hourStr: string) => {
    setSelectedCourtId(courtId);
    setSelectedStartTime(hourStr);
    setSelectedDuration(60);
    setSearchPhone("");
    setCustomerSuggestions([]);
    setSelectedCustomerId("");
    setSelectedCustomerName("");
    setNewCustomerName("");
    setNewCustomerPhone("");
    setNotes("");
    setIsModalOpen(true);
    setError(null);
  };

  const handleCourtResClick = (res: Reservation) => {
    setSelectedRes(res);
    const cust = customers.find(c => c.id === res.customer_id);
    const crt = courts.find(c => c.id === res.court_id);
    setResCustomer(cust || null);
    setResCourt(crt || null);
  };

  const handleUpdateStatus = async (status: string) => {
    if (!selectedRes) return;
    try {
      setError(null);
      await api.updateReservationStatus(selectedRes.id, status);
      setSelectedRes(null);
      loadData();
      onReservationCreated(); // Notifica para recargar POS
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Función de mapeo de color por estado de reserva (Paleta CanchaGo)
  const getStatusColor = (status: ReservationStatus) => {
    switch (status) {
      case "pending": // Pendiente de pago
        return "bg-lime-50 border-[#A6E22E] text-[#1A1F26] hover:bg-lime-100/60";
      case "confirmed": // Reservado / Confirmado
        return "bg-[#0A1D3D] border-[#0A1D3D] text-white hover:bg-[#0A1D3D]/90";
      case "in_progress": // En juego
        return "bg-[#0A1D3D] border-2 border-[#00BFA6] text-white font-semibold animate-pulse hover:bg-[#0A1D3D]/90";
      case "finished": // Pagado / Finalizado
        return "bg-[#00BFA6] border-[#00BFA6] text-[#0A1D3D] font-bold hover:bg-[#00BFA6]/90";
      case "cancelled": // Cancelada
        return "bg-[#F2F4F7] border-gray-200 text-gray-500 line-through opacity-70 hover:bg-gray-200";
      case "no_show": // Cerrado / No asistió
        return "bg-[#1A1F26] border-[#1A1F26] text-white italic hover:opacity-90";
      default:
        return "bg-[#F2F4F7] border-gray-200 text-[#1A1F26]";
    }
  };

  const getStatusLabelText = (status: ReservationStatus) => {
    switch (status) {
      case "pending": return "Pendiente Pago";
      case "confirmed": return "Confirmada";
      case "in_progress": return "En Juego";
      case "finished": return "Pagado (Finalizado)";
      case "cancelled": return "Cancelada";
      case "no_show": return "No asistió / Cerrado";
      default: return "";
    }
  };

  return (
    <div className="w-full bg-white rounded-2xl shadow-premium border border-gray-100 p-6 transition-card animate-fade-in-slide" id="calendar-module">
      {/* Cabecera del Calendario */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6" id="calendar-header">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 tracking-tight flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-600" />
            Agenda y Ocupación Diario
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Visualiza y programa las reservas internas del club. Haz click en una hora para reservar de inmediato.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="date"
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            value={viewDateStr}
            onChange={(e) => setViewDateStr(e.target.value)}
            id="calendar-date-picker"
          />
          <button
            onClick={loadData}
            className="px-3 py-2 text-xs font-semibold bg-gray-50 text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-100"
          >
            Refrescar
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 mb-5 bg-rose-50 border border-rose-150 rounded-xl flex items-start gap-2 text-rose-800 text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* SECCIÓN PORTAL RESERVAS FASE 2: ALERTA SOLICITUDES PENDIENTES */}
      {pendingPortalRequests.length > 0 && (
        <div className="mb-6 p-4 bg-[#0A1D3D] text-white rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg shadow-[#0A1D3D]/10 border border-[#00BFA6]/20 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#00BFA6]/15 flex items-center justify-center text-[#00BFA6] font-extrabold animate-pulse">
              {pendingPortalRequests.length}
            </div>
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#00BFA6]" /> Solicitudes Pendientes del Portal Público
              </h4>
              <p className="text-[11px] text-teal-300">Tienes reservas registradas por clientes desde la web esperando aprobación.</p>
            </div>
          </div>
          <button
            onClick={() => setShowPortalRequestsPanel(!showPortalRequestsPanel)}
            className="px-4 py-2 bg-[#00BFA6] hover:bg-[#00BFA6]/90 text-[#0A1D3D] text-xs font-bold rounded-xl shadow transition-all cursor-pointer"
          >
            {showPortalRequestsPanel ? "Ocultar Bandeja" : "Ver Bandeja de Peticiones"}
          </button>
        </div>
      )}

      {/* BANDEJA DESPLEGABLE DE PETICIONES PÚBLICAS */}
      {showPortalRequestsPanel && pendingPortalRequests.length > 0 && (
        <div className="mb-8 p-5 bg-slate-50 rounded-3xl border border-gray-200 shadow-inner space-y-4 animate-in fade-in slide-in-from-top-2">
          <div className="flex justify-between items-center border-b border-gray-250 pb-2.5">
            <h3 className="text-xs font-extrabold text-[#0A1D3D] uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#00BFA6]" /> Solicitudes Petición Web ({pendingPortalRequests.length})
            </h3>
            <span className="text-[10px] text-slate-500 font-medium">Bandeja Compartida Realtime</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingPortalRequests.map((req) => {
              const cust = customers.find(c => c.id === req.customer_id);
              const court = courts.find(c => c.id === req.court_id);
              const formattedDate = new Date(req.start_time).toLocaleDateString("es-ES", { weekday: 'short', day: 'numeric', month: 'short' });
              const startHM = new Date(req.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              const endHM = new Date(req.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              
              const isRejecting = rejectingResId === req.id;
              const isEditing = editingRequest?.id === req.id;

              return (
                <div key={req.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 relative overflow-hidden flex flex-col justify-between">
                  <div className="space-y-3">
                    {/* Tarjeta del cliente */}
                    <div className="flex justify-between items-start">
                      <div className="minimum-0">
                        <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider">Cliente de la Web</span>
                        <span className="text-xs font-extrabold text-slate-900 block truncate">{cust?.name || "Invitado Web"}</span>
                        <span className="text-[10px] text-slate-500 font-mono block mt-0.5">{cust?.phone}</span>
                      </div>
                      <span className="text-[9px] font-mono font-bold bg-[#00BFA6]/10 text-[#0A1D3D] px-2 py-0.5 rounded-full uppercase shrink-0">
                        Token: {req.public_request_token || "N/A"}
                      </span>
                    </div>

                    <div className="h-[1px] bg-slate-100"></div>

                    {/* Detalle del Alquiler */}
                    <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-650">
                      <div>
                        <span className="block text-[8px] text-slate-400 font-bold uppercase">Cancha</span>
                        <span className="font-bold text-[#0A1D3D]">{court?.name || "Cancha"}</span>
                      </div>
                      <div>
                        <span className="block text-[8px] text-slate-400 font-bold uppercase">Fecha / Hora</span>
                        <span className="font-medium text-slate-700">{formattedDate} · {startHM} a {endHM}</span>
                      </div>
                      <div>
                        <span className="block text-[8px] text-slate-400 font-bold uppercase">Duración</span>
                        <span className="font-medium text-slate-700">{req.duration_minutes} Minutos</span>
                      </div>
                      <div>
                        <span className="block text-[8px] text-slate-400 font-bold uppercase">Precio</span>
                        <span className="font-bold text-emerald-600">${req.price.toLocaleString("es-CO")} COP</span>
                      </div>
                    </div>

                    {req.notes && (
                      <div className="p-2 bg-amber-50 rounded-lg text-[10px] text-amber-800 border border-amber-100 italic">
                        <strong>Notas cliente:</strong> "{req.notes}"
                      </div>
                    )}
                  </div>

                  {/* FORMULARIO DE RECHAZO INLINE */}
                  {isRejecting && (
                    <div className="mt-3.5 pt-3.5 border-t border-slate-100 space-y-2">
                      <label className="block text-[9px] font-bold text-rose-700 uppercase">Motivo del Rechazo *</label>
                      <input
                        type="text"
                        placeholder="Escribe por qué se rechaza la reserva..."
                        className="w-full text-xs p-2 border border-rose-250 bg-rose-50/20 rounded-lg focus:outline-none"
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setRejectingResId(null);
                            setRejectionReason("");
                          }}
                          className="px-2 py-1.5 text-[10px] bg-slate-100 text-slate-600 rounded-lg"
                        >
                          Cancelar
                        </button>
                        <button
                          onClick={() => handleRejectPortalRequest(req.id)}
                          className="flex-1 px-3 py-1.5 text-[10px] bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg"
                        >
                          Confirmar Rechazo
                        </button>
                      </div>
                    </div>
                  )}

                  {/* FORMULARIO DE EDICIÓN INLINE (Antes de Confirmar) */}
                  {isEditing && (
                    <form onSubmit={handleSaveEditRequest} className="mt-3.5 pt-3.5 border-t border-slate-100 space-y-3">
                      <span className="block text-[9.5px] font-bold text-indigo-700 uppercase flex items-center gap-1">
                        <Edit className="w-3.5 h-3.5" /> Reprogramar Turno Público
                      </span>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[8px] font-bold text-slate-405 block uppercase text-slate-400">Cancha</label>
                          <select
                            className="w-full p-2 text-xs border border-slate-200 rounded-lg"
                            value={editCourtId}
                            onChange={(e) => setEditCourtId(e.target.value)}
                          >
                            {courts.map(c => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="text-[8px] font-bold text-slate-405 block uppercase text-slate-400">Fecha</label>
                          <input
                            type="date"
                            className="w-full p-2 text-xs border border-slate-200 rounded-lg"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                          />
                        </div>

                        <div>
                          <label className="text-[8px] font-bold text-slate-405 block uppercase text-slate-400">Hora de Inicio</label>
                          <input
                            type="text"
                            maxLength={5}
                            placeholder="Ej: 08:30"
                            className="w-full p-2 text-xs border border-slate-200 rounded-lg font-mono"
                            value={editStartTime}
                            onChange={(e) => setEditStartTime(e.target.value)}
                          />
                        </div>

                        <div>
                          <label className="text-[8px] font-bold text-slate-405 block uppercase text-slate-400">Duración</label>
                          <select
                            className="w-full p-2 text-xs border border-slate-200 rounded-lg"
                            value={editDuration}
                            onChange={(e) => setEditDuration(Number(e.target.value) as 60 | 90)}
                          >
                            <option value={60}>60 minutos</option>
                            <option value={90}>90 minutos</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingRequest(null)}
                          className="px-2 py-1.5 text-[10px] bg-slate-100 text-slate-600 rounded-lg"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="flex-1 px-3 py-1.5 text-[10px] bg-indigo-600 hover:bg-indigo-750 text-white font-bold rounded-lg"
                        >
                          Guardar Cambios
                        </button>
                      </div>
                    </form>
                  )}

                  {/* ACCIONES INICIALES DE BANDEJA */}
                  {!isRejecting && !isEditing && (
                    <div className="mt-4 pt-3 border-t border-slate-100 flex gap-1.5">
                      <button
                        onClick={() => handleConfirmPortalRequest(req.id)}
                        className="flex-1 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[10.5px] rounded-xl flex items-center justify-center gap-1 cursor-pointer transition-colors"
                      >
                        <Check className="w-4 h-4" /> Confirmar
                      </button>
                      
                      <button
                        onClick={() => handleOpenEditRequest(req)}
                        className="p-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
                        title="Editar / Reprogramar"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      
                      <button
                        onClick={() => setRejectingResId(req.id)}
                        className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
                        title="Rechazar"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-gray-500 text-sm">
          Cargando estructura y horarios del Club...
        </div>
      ) : (
        <div className="overflow-x-auto border border-gray-100 rounded-xl" id="calendar-grid-container">
          <div className="min-w-[800px] grid grid-cols-5 bg-gray-50 border-b border-gray-100 py-3 font-semibold text-center text-xs text-gray-600">
            <div className="col-span-1 border-r border-gray-100 flex items-center justify-center gap-1.5 py-1">
              <Clock className="w-3.5 h-3.5 text-gray-400" />
              Hora
            </div>
            
            {courts.map((court) => (
              <div 
                key={court.id} 
                className="col-span-1 flex flex-col items-center justify-center border-r border-gray-100 last:border-0"
              >
                <span className="font-semibold text-gray-900">{court.name}</span>
                <span className={`text-[9px] mt-0.5 px-2 py-0.5 rounded-full ${
                  court.status === "active" ? "bg-emerald-50 text-emerald-700" :
                  court.status === "maintenance" ? "bg-amber-50 text-amber-700 animate-pulse" :
                  "bg-rose-50 text-rose-700"
                }`}>
                  {court.status === "active" ? "Disponible" :
                   court.status === "maintenance" ? "Mantenimiento" : "Inactiva"}
                </span>
              </div>
            ))}
          </div>

          <div className="min-w-[800px] divide-y divide-gray-100 bg-white">
            {hoursOfOperation.map((hour) => {
              return (
                <div key={hour} className="grid grid-cols-5 min-h-[56px] hover:bg-slate-50/30 transition-colors">
                  {/* Celda Hora */}
                  <div className="col-span-1 border-r border-gray-100 flex items-center justify-center text-xs font-semibold text-gray-500 bg-gray-50/50 py-2">
                    {hour}
                  </div>

                  {/* Celdas Canchas */}
                  {courts.map((court) => {
                    // Buscar si hay una reserva para este horario y de esta cancha
                    const rStartLimit = new Date(`${viewDateStr}T${hour}:00`).getTime();
                    
                    const cellReservation = reservations.find((r) => {
                      if (r.court_id !== court.id) return false;
                      // No mostrar canceladas de fondo en el grid
                      if (r.status === "cancelled" || r.status === "no_show") return false;
                      
                      const resStart = new Date(r.start_time).getTime();
                      const resEnd = new Date(r.end_time).getTime();
                      
                      // Si la hora de esta renglón se sitúa dentro de la reserva
                      return rStartLimit >= resStart && rStartLimit < resEnd;
                    });

                    // Si esta celda es justamente el "inicio" de la reserva (para renderizar la tarjeta una sola vez)
                    const isStartOfRes = cellReservation && 
                      new Date(cellReservation.start_time).toTimeString().substring(0, 5) === hour;

                    if (cellReservation) {
                      if (isStartOfRes) {
                        const durationHrs = cellReservation.duration_minutes / 60;
                        const rowSpan = durationHrs === 1.5 ? "row-span-1.5" : "row-span-1";
                        const cust = customers.find(c => c.id === cellReservation.customer_id);

                        return (
                          <div 
                            key={`${court.id}-${hour}`}
                            className="col-span-1 border-r border-gray-100 relative p-1"
                            style={{ 
                              minHeight: durationHrs === 1.5 ? "84px" : "56px",
                              backgroundColor: "transparent"
                            }}
                          >
                            <button
                              onClick={() => handleCourtResClick(cellReservation)}
                              className={`w-full h-full text-left p-1.5 rounded-lg border text-xs flex flex-col justify-between shadow-xs transition-all ${getStatusColor(cellReservation.status)}`}
                            >
                              <div className="font-semibold truncate flex items-center justify-between">
                                <span className="truncate">{cust ? cust.name : "Cargando..."}</span>
                                <span className="text-[9px] font-bold">
                                  {cellReservation.duration_minutes}m
                                </span>
                              </div>
                              <div className="flex items-center gap-1 mt-1 text-[9.5px]">
                                <Clock className="w-3 h-3 text-current uppercase opacity-75" />
                                <span>
                                  {new Date(cellReservation.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                              
                              <div className="text-[8.5px] mt-1 font-medium capitalize flex items-center gap-1">
                                <span className="inline-block w-1.5 h-1.5 rounded-full bg-current"></span>
                                {getStatusLabelText(cellReservation.status)}
                              </div>
                            </button>
                          </div>
                        );
                      } else {
                        // Es la celda continuación de una reserva de 90m. No renderizar nada (el anterior la cubre gráficamente o visualmente)
                        return (
                          <div 
                            key={`${court.id}-${hour}`} 
                            className="col-span-1 border-r border-gray-100 bg-indigo-50/5 opacity-5 hover:bg-slate-50"
                          />
                        );
                      }
                    }

                    // Celda libre
                    return (
                      <div 
                        key={`${court.id}-${hour}`} 
                        className="col-span-1 border-r border-[#F2F4F7] group relative flex items-center justify-center hover:bg-[#00BFA6]/5 active:bg-[#00BFA6]/10 transition-colors"
                      >
                        {court.status === "active" ? (
                          <button
                            onClick={() => handleOpenNewResModal(court.id, hour)}
                            className="absolute inset-0 opacity-0 group-hover:opacity-100 flex items-center justify-center bg-[#00BFA6]/5 text-[#00BFA6] font-bold text-[10px] gap-1 transition-opacity cursor-pointer border border-[#00BFA6]/40 rounded"
                          >
                            <Plus className="w-3 h-3 text-[#00BFA6]" />
                            Reservar {hour}
                          </button>
                        ) : (
                          <span className="text-[9px] text-gray-400 font-medium">Bloqueado</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODAL CREAR RESERVA RÁPIDA (META: <30 SEGUNDOS) */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-gray-150 overflow-hidden animate-in fade-in-50 zoom-in-95">
            <div className="p-5 border-b border-[#00BFA6]/20 bg-[#0A1D3D] flex justify-between items-center text-white">
              <h3 className="font-bold text-sm tracking-tight flex items-center gap-1.5 text-white">
                <Plus className="w-5 h-5 text-[#00BFA6]" />
                Nueva Reserva CanchaGo
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-slate-300 hover:text-white font-bold text-xs px-2 py-1 bg-white/10 rounded-lg hover:bg-white/20 transition-all cursor-pointer"
              >
                Cerrar
              </button>
            </div>

            <form onSubmit={handleCreateReservation} className="p-5 space-y-4">
              {/* Información Prefijada */}
              <div className="grid grid-cols-2 gap-3 bg-[#F2F4F7] p-3 rounded-xl text-xs text-gray-700 border border-gray-200/50">
                <div>
                  <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider">Cancha</span>
                  <span className="font-extrabold text-[#011D3D] text-[#0A1D3D]">
                    {courts.find(c => c.id === selectedCourtId)?.name}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider">Inicio</span>
                  <span className="font-extrabold text-[#0A1D3D] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#00BFA6]" />
                    {selectedStartTime} ({viewDateStr})
                  </span>
                </div>
              </div>

              {/* Registro de Cliente Rápido */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-gray-700">Asociar Cliente *</label>
                
                {/* Visualización de Cliente Seleccionado */}
                {selectedCustomerId ? (
                  <div className="flex justify-between items-center p-3 bg-[#00BFA6]/10 border border-[#00BFA6]/30 rounded-xl text-xs font-semibold text-[#0A1D3D]">
                    <span className="flex items-center gap-1.5 font-bold">
                      <User className="w-3.5 h-3.5 text-[#00BFA6] font-bold" />
                      {selectedCustomerName} ({searchPhone})
                    </span>
                    <button 
                      type="button" 
                      onClick={() => {
                        setSelectedCustomerId("");
                        setSelectedCustomerName("");
                      }}
                      className="text-xs text-rose-600 font-bold hover:underline"
                    >
                      Remover
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <input
                      type="text"
                      className="w-full text-xs p-2.5 bg-[#F2F4F7] border border-gray-200 rounded-lg focus:border-[#00BFA6] focus:outline-none focus:ring-1 focus:ring-[#00BFA6]"
                      placeholder="Buscar cliente por nombre o celular..."
                      value={searchPhone}
                      onChange={handleSearchPhoneChange}
                    />

                    {customerSuggestions.length > 0 && (
                      <div className="border border-gray-150 rounded-lg max-h-32 overflow-y-auto divide-y divide-gray-100 bg-white shadow-md">
                        {customerSuggestions.map((cust) => (
                          <button
                            key={cust.id}
                            type="button"
                            onClick={() => handleSelectCustomer(cust)}
                            className="w-full text-left p-2.5 hover:bg-[#00BFA6]/5 text-xs flex justify-between items-center cursor-pointer transition-colors"
                          >
                            <span className="font-bold text-[#1A1F26]">{cust.name}</span>
                            <span className="text-[#00BFA6] font-mono text-[10.5px] font-semibold">{cust.phone}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Formulario Rápido de Cliente Nuevo */}
                    {!selectedCustomerId && searchPhone.length >= 3 && (
                      <div className="p-3 bg-amber-50/50 border border-amber-200 rounded-xl space-y-2.5 animate-fade-in">
                        <span className="text-[10px] uppercase font-bold text-amber-700 flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          Nuevo Registro Rápido
                        </span>
                        <div>
                          <input
                            type="text"
                            placeholder="Nombre y Apellido del Cliente..."
                            className="w-full text-xs p-2.5 border border-gray-200 bg-white rounded-lg focus:outline-none focus:border-[#00BFA6] focus:ring-1 focus:ring-[#00BFA6]"
                            value={newCustomerName}
                            onChange={(e) => setNewCustomerName(e.target.value)}
                            required
                          />
                        </div>
                        <div>
                          <input
                            type="text"
                            placeholder="Celular (ej: 3124567890) *"
                            className="w-full text-xs p-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#00BFA6] focus:ring-1 focus:ring-[#00BFA6]"
                            value={newCustomerPhone || searchPhone}
                            onChange={(e) => setNewCustomerPhone(e.target.value)}
                            required
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Duración de la Reserva (60 o 90 min únicamente) */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-700">Duración de la Reserva *</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedDuration(60)}
                    className={`p-2.5 text-xs font-bold rounded-xl border text-center transition-all cursor-pointer ${
                      selectedDuration === 60 
                        ? "bg-[#00BFA6] border-[#00BFA6] text-[#0A1D3D] shadow-sm transform scale-[1.02]" 
                        : "bg-white border-gray-200 text-gray-700 hover:bg-[#F2F4F7]"
                    }`}
                  >
                    60 Minutitos
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDuration(90)}
                    className={`p-2.5 text-xs font-bold rounded-xl border text-center transition-all cursor-pointer ${
                      selectedDuration === 90 
                        ? "bg-[#00BFA6] border-[#00BFA6] text-[#0A1D3D] shadow-sm transform scale-[1.02]" 
                        : "bg-white border-gray-200 text-gray-700 hover:bg-[#F2F4F7]"
                    }`}
                  >
                    90 Minutitos
                  </button>
                </div>
              </div>

              {/* Notas */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Notas / Observaciones</label>
                <textarea
                  className="w-full text-xs p-2.5 border border-gray-200 rounded-lg focus:border-[#00BFA6] focus:ring-1 focus:ring-[#00BFA6] focus:outline-none"
                  rows={2}
                  placeholder="Ej: Requiere alquiler de palas o bolas..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              {/* Centralizar Error en el Modal para mejorar el UX */}
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Acciones */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="w-1/2 p-2.5 bg-[#F2F4F7] hover:bg-slate-205 text-xs font-bold text-[#1A1F26] rounded-xl text-center cursor-pointer transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="w-1/2 p-2.5 bg-[#00BFA6] hover:bg-[#00BFA6]/95 text-xs font-bold text-[#0A1D3D] rounded-xl text-center shadow-md hover:shadow-cyan-500/10 cursor-pointer transition-all"
                >
                  Crear Reserva
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP DE GESTIÓN DE RESERVA EXISTENTE */}
      {selectedRes && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-gray-150 overflow-hidden animate-in fade-in-50 zoom-in-95">
            <div className="p-5 border-b border-[#00BFA6]/20 bg-[#0A1D3D] flex justify-between items-center text-white">
              <h3 className="font-bold text-sm tracking-tight flex items-center gap-1.5 text-white">
                <Calendar className="w-5 h-5 text-[#00BFA6]" />
                Control de Reserva
              </h3>
              <button 
                onClick={() => setSelectedRes(null)}
                className="text-slate-300 hover:text-white font-bold text-xs px-2 py-1 bg-white/10 rounded-lg hover:bg-white/20 transition-all cursor-pointer"
              >
                Cerrar
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-2 bg-[#F2F4F7] p-4 rounded-xl border border-gray-200/50">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-[#00BFA6]" />
                  <span className="font-extrabold text-[#0A1D3D] text-sm">{resCustomer?.name || "Invitado"}</span>
                </div>
                <div className="text-xs text-[#1A1F26] space-y-1.5 font-semibold pl-6">
                  <p>Celular: {resCustomer?.phone}</p>
                  <p>Cancha: {resCourt?.name}</p>
                  <p>Tarifa de Reserva: <strong className="text-[#0A1D3D]">${selectedRes.price.toLocaleString("es-CO")} COP</strong></p>
                  <p>Horario: {new Date(selectedRes.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} a {new Date(selectedRes.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                  <p>Origen de Reserva: <strong className="uppercase font-mono text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full text-[9px]">{selectedRes.source === "public_portal" ? "Portal Público Web" : "Interna (Recepción)"}</strong></p>
                  {selectedRes.notes && <p className="italic text-[#00BFA6] bg-[#00BFA6]/5 p-2 rounded border border-[#00BFA6]/20 mt-1">Notas: "{selectedRes.notes}"</p>}
                </div>
              </div>

              {selectedRes.status === "pending" || selectedRes.status === "confirmed" ? (
                <div className="pt-3 border-t border-gray-100 space-y-2.5">
                  <span className="block text-[11px] uppercase font-extrabold text-gray-400">Acciones del Recepcionista</span>
                  
                  <div className="grid grid-cols-2 gap-2.5">
                    {/* CONFIRMAR */}
                    {selectedRes.status === "pending" && (
                      <button
                        onClick={() => handleUpdateStatus("confirmed")}
                        className="p-2.5 bg-sky-50 border border-sky-100 text-sky-700 hover:bg-sky-100 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Confirmar
                      </button>
                    )}

                    {/* EN JUEGO (Dispara Apertura automática de Cuenta POS) */}
                    <button
                      onClick={() => handleUpdateStatus("in_progress")}
                      className="p-3 bg-[#0A1D3D] text-white hover:bg-[#0A1D3D]/90 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 col-span-2 shadow-md cursor-pointer transition-all"
                    >
                      <Play className="w-4 h-4 fill-current text-[#00BFA6]" />
                      Marcar En Juego (Abrir Cuenta POS)
                    </button>
                  </div>

                  {/* CANCELAR O NO SHOW */}
                  <div className="grid grid-cols-2 gap-2.5 pt-2">
                    <button
                      onClick={() => handleUpdateStatus("cancelled")}
                      className="p-2 bg-rose-50 border border-rose-100 text-rose-600 hover:bg-rose-100 text-xs font-bold rounded-xl flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Anular
                    </button>
                    <button
                      onClick={() => handleUpdateStatus("no_show")}
                      className="p-2 bg-[#F2F4F7] border border-gray-250 text-[#1A1F26] hover:bg-slate-205 text-xs font-bold rounded-xl flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      No asistió
                    </button>
                  </div>
                </div>
              ) : selectedRes.status === "in_progress" ? (
                <div className="pt-3 border-t border-gray-100 space-y-2 text-center">
                  <span className="block text-[11px] uppercase font-extrabold text-[#00BFA6] animate-pulse">● Cuchillas en juego</span>
                  <p className="text-xs text-[#1A1F26] font-medium">
                    La cuenta de POS está activa en el panel lateral. Agrega cervezas, agua, etc.
                  </p>
                  <button
                    onClick={() => handleUpdateStatus("finished")}
                    className="w-full p-3 mt-2 bg-[#00BFA6] text-[#0A1D3D] hover:bg-[#00BFA6]/90 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Finalizar juego y facturar
                  </button>
                </div>
              ) : (
                <div className="pt-3 border-t border-gray-100 text-center text-xs text-slate-500 py-1">
                  Esta reserva se conserva en estado <strong className="text-gray-700 uppercase">'{selectedRes.status}'</strong>.
                  {!["cancelled", "no_show"].includes(selectedRes.status) && (
                    <p className="mt-1">Los consumos y canchas se liquidaron en cuentas POS.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
