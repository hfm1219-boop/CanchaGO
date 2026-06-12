import React, { useState, useEffect } from "react";
import { api } from "../api";
import { Club, BusinessHour, Court } from "../types";
import { 
  Calendar as CalendarIcon, Clock, MapPin, Phone, Mail, 
  ChevronRight, ArrowLeft, User, Info, CheckCircle, 
  AlertTriangle, Loader2, Sparkles, Share2, Shield, Heart
} from "lucide-react";

interface PublicPortalProps {
  clubSlug: string;
}

export default function PublicPortal({ clubSlug }: PublicPortalProps) {
  const [club, setClub] = useState<Club | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Ruteo interno del Portal: 'profile' (Ver club) | 'book' (Flujo reserva) | 'success' (Resumen recibido)
  const [view, setView] = useState<'profile' | 'book' | 'success'>('profile');
  
  // Formulario y proceso de reserva
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [selectedDuration, setSelectedDuration] = useState<60 | 90>(60);
  const [availability, setAvailability] = useState<any>(null);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  
  // Selección de slot y cancha
  const [selectedSlot, setSelectedSlot] = useState<{
    court_id: string;
    court_name: string;
    start_time: string;
    end_time: string;
    price: number;
  } | null>(null);
  
  // Datos del cliente final (sin cuenta)
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successData, setSuccessData] = useState<any>(null);

  // Cargar info del club inicial
  useEffect(() => {
    const loadClub = async () => {
      try {
        setLoading(true);
        setError(null);
        // Intentar leer la url o href para detectar si el usuario ingresó directamente en la subruta de reserva
        const isBookingPath = window.location.pathname.endsWith("/book");
        
        const data = await api.getPublicClub(clubSlug);
        setClub(data);
        
        if (isBookingPath) {
          setView('book');
        }
      } catch (err: any) {
        setError(err.message || "No pudimos conectar con el club solicitado.");
      } finally {
        setLoading(false);
      }
    };
    loadClub();
  }, [clubSlug]);

  // Cargar disponibilidad al cambiar fecha o duración
  useEffect(() => {
    if (view === 'book' && club) {
      loadAvailability();
    }
  }, [view, selectedDate, selectedDuration, club]);

  const loadAvailability = async () => {
    try {
      setLoadingAvailability(true);
      setSelectedSlot(null); // Limpiar selección previa
      const data = await api.getPublicAvailability(clubSlug, selectedDate, selectedDuration);
      setAvailability(data);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoadingAvailability(false);
    }
  };

  // Generar próximos 7 días a partir de hoy
  const getNextDays = () => {
    const arr = [];
    const weekdays = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
    const now = new Date();
    
    for (let i = 0; i < 8; i++) {
      const d = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
      const isToday = i === 0;
      arr.push({
        dateStr: d.toISOString().split("T")[0],
        dayName: isToday ? "Hoy" : weekdays[d.getDay()],
        dayNum: d.getDate(),
        month: d.toLocaleString('es-ES', { month: 'short' }).replace(".", "")
      });
    }
    return arr;
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot || !club) return;
    
    if (phone.trim().length < 7) {
      alert("Por favor ingrese un número de teléfono de contacto válido.");
      return;
    }

    try {
      setSubmitting(true);
      const result = await api.createPublicReservationRequest(clubSlug, {
        court_id: selectedSlot.court_id,
        start_time: selectedSlot.start_time,
        duration_minutes: selectedDuration,
        customer_name: name.trim(),
        customer_phone: phone.trim(),
        customer_email: email.trim() || undefined,
        notes: notes.trim() || undefined
      });
      
      setSuccessData(result);
      setView('success');
      // Subir la pantalla para ver el comprobante
      window.scrollTo(0, 0);
    } catch (err: any) {
      alert(err.message || "No se pudo agendar la solicitud.");
    } finally {
      setSubmitting(false);
    }
  };

  const formatPrice = (p: number) => {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(p);
  };

  const formatDateLabel = (isoStr: string) => {
    const d = new Date(isoStr);
    return d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  };

  const formatTimeLabel = (isoStr: string) => {
    const d = new Date(isoStr);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center font-sans p-4 text-center">
        <Loader2 className="w-10 h-10 text-[#00BFA6] animate-spin mb-3" />
        <p className="text-slate-600 text-sm font-semibold">Cargando portal deportivo...</p>
      </div>
    );
  }

  if (error || !club) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center font-sans p-6 text-center max-w-md mx-auto">
        <AlertTriangle className="w-12 h-12 text-rose-500 mb-4" />
        <h3 className="text-lg font-bold text-[#0A1D3D] mb-1">Enlace No Válido</h3>
        <p className="text-slate-500 text-xs mb-6 leading-relaxed">
          {error || "El club de deportes consultado no existe o no se encuentra disponible públicamente."}
        </p>
        <button 
          onClick={() => window.location.href = "/"}
          className="px-5 py-2.5 bg-[#00BFA6] text-[#0A1D3D] text-xs font-bold rounded-xl"
        >
          Volver a la Sede Administrativa
        </button>
      </div>
    );
  }

  // --- COMPONENTE RENDER: 1. PERFIL PÚBLICO DEL CLUB ---
  if (view === 'profile') {
    return (
      <div className="min-h-screen bg-slate-50 font-sans pb-32" id="public-profile-screen">
        {/* Banner de Portada */}
        <div className="h-56 w-full relative overflow-hidden bg-slate-900">
          <img 
            src={club.public_cover_image_url || "https://images.unsplash.com/photo-1554068865-24bccd4e34b8?auto=format&fit=crop&q=80&w=800"} 
            alt="Portada" 
            className="w-full h-full object-cover opacity-60"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent"></div>
        </div>

        <div className="max-w-md mx-auto px-4 -mt-16 relative z-10 space-y-6">
          {/* Tarjeta de Identidad Principal */}
          <div className="bg-white rounded-3xl p-6 shadow-md border border-slate-100 flex flex-col items-center text-center space-y-4">
            
            {/* Foto del Logo */}
            <div className="w-24 h-24 rounded-2xl overflow-hidden bg-white border-4 border-white shadow-md relative -mt-16 flex items-center justify-center">
              {club.public_logo_url ? (
                <img 
                  src={club.public_logo_url} 
                  alt="Logo Club" 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full bg-white flex items-center justify-center p-1">
                  <svg viewBox="0 0 100 100" className="w-full h-full text-black" xmlns="http://www.w3.org/2000/svg">
                    {/* Circle in center */}
                    <circle cx="50" cy="50" r="34" fill="black" />
                    
                    {/* Stem of P (from Y=30 to 70, X=36) */}
                    <path d="M34 28 v44" stroke="black" strokeWidth="6" strokeLinecap="round" fill="none" />
                    <path d="M34 28 v44" stroke="white" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                    
                    {/* Loop of P */}
                    <path d="M34 28 H46 C56 28, 56 48, 46 48 H34" stroke="black" strokeWidth="6" strokeLinecap="round" fill="none" strokeLinejoin="round" />
                    <path d="M34 28 H46 C56 28, 56 48, 46 48 H34" stroke="white" strokeWidth="2.5" strokeLinecap="round" fill="none" strokeLinejoin="round" />

                    {/* Letter C */}
                    <path d="M66 34 C61 24, 48 24, 45 34 C41 46, 44 60, 56 61 C64 62, 69 52, 67 44" stroke="black" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                    <path d="M66 34 C61 24, 48 24, 45 34 C41 46, 44 60, 56 61 C64 62, 69 52, 67 44" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  </svg>
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-center gap-2">
                <h1 className="text-xl font-bold text-[#0A1D3D] tracking-tight">{club.name}</h1>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" title="Club Activo"></span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono tracking-wider uppercase inline-block mt-0.5">PÁDEL & MULTIDEPORTES · {club.city}</span>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed max-w-xs">{club.public_description}</p>

            <div className="w-full h-[1px] bg-slate-100"></div>

            {/* Acceso rápido a características */}
            <div className="grid grid-cols-2 w-full gap-3 text-left">
              <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-2xl">
                <MapPin className="w-4 h-4 text-[#00BFA6] shrink-0" />
                <div className="leading-tight minimum-0">
                  <span className="block text-[10px] text-slate-400 font-bold uppercase">Ubicación</span>
                  <span className="text-[11px] text-[#0A1D3D] font-medium truncate block">{club.address}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-2xl">
                <Shield className="w-4 h-4 text-[#00BFA6] shrink-0" />
                <div className="leading-tight">
                  <span className="block text-[10px] text-slate-400 font-bold uppercase">Seguridad</span>
                  <span className="text-[11px] text-[#0A1D3D] font-medium block">Reserva Avalada</span>
                </div>
              </div>
            </div>
          </div>

          {/* Información de Contacto Adicional */}
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 space-y-4">
            <h3 className="text-xs font-bold text-[#0A1D3D] uppercase tracking-wider flex items-center gap-2">
              <Info className="w-4 h-4 text-[#00BFA6]" /> Datos de Contacto
            </h3>
            
            <div className="space-y-3 text-xs text-slate-600">
              <a href={`tel:${club.phone}`} className="flex items-center gap-3 p-1.5 hover:bg-slate-50 rounded-xl transition-colors">
                <Phone className="w-4 h-4 text-emerald-500 shrink-0" />
                <div className="leading-normal">
                  <span className="block text-[9px] font-bold text-slate-400 uppercase">Teléfono / WhatsApp</span>
                  <span className="text-slate-700 font-mono font-medium">{club.phone}</span>
                </div>
              </a>
              <a href={`mailto:${club.email}`} className="flex items-center gap-3 p-1.5 hover:bg-slate-50 rounded-xl transition-colors">
                <Mail className="w-4 h-4 text-blue-500 shrink-0" />
                <div className="leading-normal">
                  <span className="block text-[9px] font-bold text-slate-400 uppercase">Correo de Atención</span>
                  <span className="text-slate-700 font-mono font-medium">{club.email}</span>
                </div>
              </a>
            </div>
          </div>

          {/* Horarios Oficiales de Operación */}
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 space-y-4">
            <h3 className="text-xs font-bold text-[#0A1D3D] uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#00BFA6]" /> Horario Semanal de Disponibilidad
            </h3>
            
            <div className="divide-y divide-slate-100 text-xs">
              {["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"].map((day, idx) => {
                const hour = club.business_hours?.find(h => h.day_of_week === idx);
                const isToday = new Date().getDay() === idx;
                
                return (
                  <div key={day} className={`flex justify-between py-2 items-center ${isToday ? "bg-[#00BFA6]/5 -mx-3 px-3 rounded-xl font-bold text-[#0A1D3D]" : "text-slate-600"}`}>
                    <span className="flex items-center gap-1.5">
                      {day}
                      {isToday && <span className="text-[8px] bg-[#00BFA6]/20 text-[#0A1D3D] font-extrabold px-1.5 rounded-full uppercase">Hoy</span>}
                    </span>
                    <span className="font-mono">
                      {hour ? (hour.is_closed ? "Cerrado" : `${hour.opens_at} - ${hour.closes_at}`) : "Sin horario"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          
          <div className="text-center text-[10px] text-slate-400 py-3 font-sans space-y-1">
            <div className="flex items-center justify-center gap-1">
              <Heart className="w-3 h-3 text-rose-400 fill-rose-400" />
              <span>Garantía de Reservas CanchaGo</span>
            </div>
            <p>Todos los pagos por concepto de alquiler de cancha se realizan directamente en la recepción física del club.</p>
          </div>
        </div>

        {/* Botón Flotante de Compra (CTA) */}
        {club.accepts_public_reservations ? (
          <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/80 backdrop-blur-md border-t border-slate-100 z-50 shadow-lg flex justify-center">
            <button
              onClick={() => {
                setView('book');
                window.history.pushState({}, "", window.location.pathname + "/book");
              }}
              className="w-full max-w-sm py-4 bg-[#0A1D3D] hover:bg-[#081730] text-white rounded-2xl text-[13px] font-bold shadow-lg shadow-[#081730]/10 flex items-center justify-center gap-2 transform active:scale-98 transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#00BFA6]" />
              Reservar Cancha en 60 Segundos
            </button>
          </div>
        ) : (
          <div className="fixed bottom-0 left-0 right-0 p-4 bg-amber-50 border-t border-amber-100 z-50 text-center text-xs text-amber-800 font-semibold">
            Este club tiene deshabilitadas las solicitudes públicas momentáneamente.
          </div>
        )}
      </div>
    );
  }

  // --- COMPONENTE RENDER: 2. FLUJO DE RESERVAS ---
  if (view === 'book') {
    return (
      <div className="min-h-screen bg-slate-50 font-sans pb-32" id="public-booking-screen">
        {/* Cabecera */}
        <div className="bg-[#0A1D3D] text-white py-4 px-4 sticky top-0 z-30 shadow-md">
          <div className="max-w-md mx-auto flex items-center justify-between">
            <button 
              onClick={() => {
                setView('profile');
                // Quitar '/book' del path
                const cleanPath = window.location.pathname.replace("/book", "");
                window.history.pushState({}, "", cleanPath);
              }}
              className="p-1 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold flex items-center gap-1 text-xs"
            >
              <ArrowLeft className="w-4 h-4" /> Perfil
            </button>
            <div className="text-center leading-none">
              <span className="text-[12px] font-bold text-white block">Reservar Cancha</span>
              <span className="text-[9.5px] text-teal-400 font-semibold block">{club.name}</span>
            </div>
            <div className="w-12"></div> {/* Equilibrador visual */}
          </div>
        </div>

        <div className="max-w-md mx-auto px-4 mt-6 space-y-6">
          
          {/* Paso 1: Seleccionar Fecha por Carrusel horizontal */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#0A1D3D] uppercase tracking-wider block">1. Selecciona el Día</label>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none -mx-4 px-4 snap-x">
              {getNextDays().map((d) => {
                const isActive = selectedDate === d.dateStr;
                return (
                  <button
                    key={d.dateStr}
                    onClick={() => setSelectedDate(d.dateStr)}
                    className={`snap-center flex-shrink-0 w-14 h-20 rounded-2xl flex flex-col justify-center items-center cursor-pointer transition-all ${
                      isActive ? "bg-[#00BFA6] text-[#0A1D3D] font-bold shadow-md scale-102" : "bg-white text-slate-500 border border-slate-100"
                    }`}
                  >
                    <span className="text-[10px] uppercase font-bold tracking-tight">{d.dayName}</span>
                    <span className="text-lg font-extrabold my-0.5">{d.dayNum}</span>
                    <span className="text-[9px] font-medium lowercase leading-tight">{d.month}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Paso 2: Seleccionar Duración */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#0A1D3D] uppercase tracking-wider block">2. Elige Duración del Bloque</label>
            <div className="grid grid-cols-2 gap-3">
              {[60, 90].map((dur) => {
                const isActive = selectedDuration === dur;
                return (
                  <button
                    key={dur}
                    onClick={() => setSelectedDuration(dur as 60 | 90)}
                    className={`py-3.5 rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all border ${
                      isActive ? "bg-[#0A1D3D] border-[#0A1D3D] text-white font-bold shadow-md" : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    <span className="text-lg font-extrabold tracking-tight">{dur} <span className="text-xs font-normal">minutos</span></span>
                    <span className="text-[9px] text-slate-400 mt-0.5 font-sans">Bloque Estándar</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Paso 3: Selección de Horas Disponibles */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-[#0A1D3D] uppercase tracking-wider block">3. Turnos Disponibles para {selectedDuration} min</label>
              <button onClick={loadAvailability} className="text-[10px] uppercase font-mono text-[#00BFA6] font-bold underline">Actualizar</button>
            </div>

            {loadingAvailability ? (
              <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100 flex flex-col items-center justify-center text-center">
                <Loader2 className="w-8 h-8 text-[#00BFA6] animate-spin mb-2" />
                <p className="text-xs text-slate-500 font-semibold">Consultando grilla en tiempo real...</p>
              </div>
            ) : availability && availability.courts && availability.courts.some((c: any) => c.available_slots.length > 0) ? (
              <div className="space-y-4">
                {availability.courts.map((court: any) => {
                  if (court.available_slots.length === 0) return null;
                  
                  return (
                    <div key={court.court_id} className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100 space-y-3">
                      <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                        <span className="text-xs font-bold text-[#0A1D3D]">{court.court_name}</span>
                        <span className="text-[9px] uppercase font-mono px-2 py-0.5 bg-slate-100 rounded-full font-bold text-slate-500">{court.sport_type}</span>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {court.available_slots.map((slot: any, sIdx: number) => {
                          const startHM = formatTimeLabel(slot.start_time);
                          const endHM = formatTimeLabel(slot.end_time);
                          const isSelected = selectedSlot?.court_id === court.court_id && selectedSlot?.start_time === slot.start_time;
                          
                          return (
                            <button
                              key={sIdx}
                              onClick={() => setSelectedSlot({
                                court_id: court.court_id,
                                court_name: court.court_name,
                                start_time: slot.start_time,
                                end_time: slot.end_time,
                                price: slot.price
                              })}
                              className={`py-2 px-1 rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all border text-center ${
                                isSelected 
                                  ? "bg-[#00BFA6] border-[#00BFA6] text-[#0A1D3D] font-bold shadow-md"
                                  : "bg-slate-50 border-transparent text-slate-700 hover:bg-slate-100 hover:border-slate-300"
                              }`}
                            >
                              <span className="text-xs font-extrabold">{startHM}</span>
                              <span className="text-[8px] text-slate-400 font-medium block mt-0.5">{formatPrice(slot.price)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 text-center space-y-2">
                <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
                <h4 className="text-xs font-bold text-[#0A1D3D] uppercase">Sin Horarios Libres</h4>
                <p className="text-[11px] text-slate-400 max-w-xs mx-auto leading-relaxed">
                  No hay turnos libres de {selectedDuration} minutos para este día. Por favor, intente con otra fecha en el selector superior.
                </p>
              </div>
            )}
          </div>

          {/* Formulario de Datos del Cliente (Aparece una vez seleccionado el Slot) */}
          {selectedSlot && (
            <div className="bg-white rounded-3xl p-5 shadow-md border-2 border-[#00BFA6]/40 space-y-4">
              <div className="flex items-center gap-2 text-[#0A1D3D] border-b border-slate-100 pb-2.5">
                <User className="w-4 h-4 text-[#00BFA6]" />
                <span className="text-xs font-extrabold uppercase tracking-wider">4. Tus Datos de Reserva</span>
              </div>

              {/* Tarjeta de Resumen Rápido Slot */}
              <div className="p-3.5 bg-slate-50 rounded-2xl space-y-1 text-slate-650 text-xs">
                <div className="flex justify-between font-bold text-[#0A1D3D]">
                  <span>{selectedSlot.court_name}</span>
                  <span className="text-emerald-600">{formatPrice(selectedSlot.price)}</span>
                </div>
                <div className="text-[11px] text-slate-500 font-medium">
                  {formatDateLabel(selectedSlot.start_time)} · {formatTimeLabel(selectedSlot.start_time)} a {formatTimeLabel(selectedSlot.end_time)}
                </div>
              </div>

              <form onSubmit={handleCreateRequest} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-450 uppercase block">Nombre Completo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Juan Pérez"
                    className="w-full text-xs p-3 bg-slate-55 bg-slate-50 border border-slate-200 focus:border-[#00BFA6] rounded-xl text-slate-800 focus:outline-none"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-450 uppercase block">Celular de Contacto *</label>
                  <input
                    type="tel"
                    required
                    maxLength={13}
                    placeholder="Ej. 311 234 5678"
                    className="w-full text-xs p-3 bg-slate-55 bg-slate-50 border border-slate-200 focus:border-[#00BFA6] rounded-xl text-slate-800 font-mono focus:outline-none"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-450 uppercase block">Email (Opcional, para comprobación)</label>
                  <input
                    type="email"
                    placeholder="Ej. juan@correo.com"
                    className="w-full text-xs p-3 bg-slate-55 bg-slate-50 border border-slate-200 focus:border-[#00BFA6] rounded-xl text-slate-800 focus:outline-none"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-450 uppercase block">Notas Adicionales (Opcional)</label>
                  <textarea
                    rows={2}
                    placeholder="Ej. Requiero alquilar una pala bullpadel en recepción."
                    className="w-full text-xs p-3 bg-slate-55 bg-slate-50 border border-slate-200 focus:border-[#00BFA6] rounded-xl text-slate-800 focus:outline-none"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 bg-[#0A1D3D] hover:bg-[#07152b] disabled:bg-slate-400 text-white rounded-2xl text-[12px] font-bold shadow-md hover:scale-101 transform transition-all cursor-pointer select-none flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Procesando Solicitud...
                    </>
                  ) : (
                    <>
                      Enviar Solicitud de Reserva
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

        </div>
      </div>
    );
  }

  // --- COMPONENTE RENDER: 3. CASO DE ÉXITO ---
  if (view === 'success' && successData) {
    const summary = successData.reservation_summary;
    return (
      <div className="min-h-screen bg-slate-50 font-sans pb-16" id="public-booking-success">
        <div className="max-w-md mx-auto px-4 pt-10 space-y-6">
          
          {/* Tarjeta de Éxito Principal */}
          <div className="bg-white rounded-3xl p-6 shadow-md border border-slate-100 text-center flex flex-col items-center space-y-4">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center">
              <CheckCircle className="w-10 h-10 shrink-0" />
            </div>

            <div className="space-y-1">
              <h1 className="text-lg font-extrabold text-[#0A1D3D]">¡Solicitud Enviada!</h1>
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">ESTADO: PENDIENTE DE CONFIRMACIÓN STAFF</p>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed max-w-xs">
              Tu solicitud de reserva ha quedado registrada correctamente en el sistema. El personal del club la evaluará y responderá por celular a la brevedad.
            </p>

            {/* Código de Solicitud de Reserva */}
            <div className="bg-slate-50 border border-slate-200/60 p-3 rounded-2xl w-full flex items-center justify-between font-mono">
              <div className="text-left leading-normal">
                <span className="block text-[8.5px] font-bold text-slate-400 uppercase tracking-widest font-sans">Token de Seguimiento</span>
                <span className="text-xs text-[#0A1D3D] font-extrabold uppercase">{summary.public_request_token}</span>
              </div>
              <span className="text-[10px] bg-amber-100 text-amber-800 font-bold p-1 px-2.5 rounded-full uppercase tracking-wider font-sans shrink-0">Pendiente</span>
            </div>
          </div>

          {/* Tarjeta Resumen de Cancha */}
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 space-y-4">
            <h3 className="text-xs font-bold text-[#0A1D3D] uppercase tracking-wider border-b border-slate-100 pb-2">Resumen del Alquiler</h3>
            
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-dashed border-slate-100">
                <span className="text-slate-400">Club Deportivo</span>
                <span className="font-bold text-[#0A1D3D]">{summary.club_name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-dashed border-slate-100">
                <span className="text-slate-400">Cancha Seleccionada</span>
                <span className="font-bold text-[#0A1D3D]">{summary.court_name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-dashed border-slate-100">
                <span className="text-slate-400">Fecha del Alquiler</span>
                <span className="font-medium text-slate-700">{formatDateLabel(selectedSlot!.start_time)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-dashed border-slate-100">
                <span className="text-slate-400">Hora del Turno</span>
                <span className="font-mono font-bold text-slate-700">{summary.start_time} - {summary.end_time}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-dashed border-slate-100">
                <span className="text-slate-400">Duración del Bloque</span>
                <span className="font-medium text-slate-700">{summary.duration_minutes} Minutos</span>
              </div>
              <div className="flex justify-between py-1 border-b border-dashed border-slate-100">
                <span className="text-slate-400">Precio de Cancha</span>
                <span className="font-extrabold text-[#0A1D3D]">{formatPrice(summary.price)}</span>
              </div>
              <div className="flex justify-between py-1 text-[11px] bg-slate-50 p-2 rounded-xl border border-dashed border-slate-200 mt-2">
                <span className="text-slate-500">Forma de Pago</span>
                <span className="font-bold text-slate-700 uppercase">Pago Presencial en Recepción</span>
              </div>
            </div>
          </div>

          {/* Tarjeta de Solicitante */}
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 space-y-4">
            <h3 className="text-xs font-bold text-[#0A1D3D] uppercase tracking-wider border-b border-slate-100 pb-2">Información del Solicitante</h3>
            
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-0.5">
                <span className="text-slate-400">Nombre</span>
                <span className="font-medium text-slate-700">{summary.customer_name}</span>
              </div>
              <div className="flex justify-between py-0.5">
                <span className="text-slate-400">Celular</span>
                <span className="font-mono text-slate-700 font-medium">{summary.customer_phone}</span>
              </div>
            </div>
          </div>

          {/* Botón de Retorno */}
          <button
            onClick={() => {
              setView('profile');
              // Quitar '/book' del path por ruteo virtual
              const cleanPath = window.location.pathname.replace("/book", "");
              window.history.pushState({}, "", cleanPath);
            }}
            className="w-full py-4 bg-[#0A1D3D] hover:bg-[#07152b] text-white rounded-3xl text-xs font-bold shadow-md text-center inline-block cursor-pointer"
          >
            Volver al Inicio del Club
          </button>
        </div>
      </div>
    );
  }

  return null;
}
