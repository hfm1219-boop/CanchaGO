// Cliente API unificado para Club OS

const getHeaders = () => {
  const token = localStorage.getItem("clubos_token");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
};

export const api = {
  // Auth
  login: async (email: string, password_hash: string) => {
    const res = await fetch("/api/v1/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: password_hash }),
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || "Error al autenticar");
    }
    return res.json();
  },

  getMe: async () => {
    const res = await fetch("/api/v1/auth/me", {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Sesión no válida");
    return res.json();
  },

  // Club y Canchas
  getClub: async () => {
    const res = await fetch("/api/v1/clubs/active", { headers: getHeaders() });
    return res.json();
  },

  updateClub: async (data: any) => {
    const res = await fetch("/api/v1/clubs/active", {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return res.json();
  },

  getCourts: async () => {
    const res = await fetch("/api/v1/courts", { headers: getHeaders() });
    return res.json();
  },

  createCourt: async (data: any) => {
    const res = await fetch("/api/v1/courts", {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al crear la cancha");
    }
    return res.json();
  },

  updateCourt: async (id: string, data: any) => {
    const res = await fetch(`/api/v1/courts/${id}`, {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return res.json();
  },

  getBusinessHours: async () => {
    const res = await fetch("/api/v1/clubs/hours", { headers: getHeaders() });
    return res.json();
  },

  updateBusinessHours: async (hours: any[]) => {
    const res = await fetch("/api/v1/clubs/hours", {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify(hours),
    });
    return res.json();
  },

  // Reservas
  getReservations: async () => {
    const res = await fetch("/api/v1/reservations", { headers: getHeaders() });
    return res.json();
  },

  createReservation: async (data: any) => {
    const res = await fetch("/api/v1/reservations", {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al crear la reserva");
    }
    return res.json();
  },

  updateReservationStatus: async (id: string, status: string) => {
    const res = await fetch(`/api/v1/reservations/${id}/status`, {
      method: "PATCH",
      headers: getHeaders(),
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al cambiar estado");
    }
    return res.json();
  },

  // Clientes
  getCustomers: async (q?: string) => {
    const url = q ? `/api/v1/customers?q=${encodeURIComponent(q)}` : "/api/v1/customers";
    const res = await fetch(url, { headers: getHeaders() });
    return res.json();
  },

  createCustomer: async (data: any) => {
    const res = await fetch("/api/v1/customers", {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al crear el cliente rápido");
    }
    return res.json();
  },

  // Cuentas Abiertas
  getAccounts: async () => {
    const res = await fetch("/api/v1/accounts", { headers: getHeaders() });
    return res.json();
  },

  createAccount: async (data: any) => {
    const res = await fetch("/api/v1/accounts", {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al abrir la cuenta");
    }
    return res.json();
  },

  addAccountLine: async (accountId: string, data: any) => {
    const res = await fetch(`/api/v1/accounts/${accountId}/lines`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al agregar consumo");
    }
    return res.json();
  },

  deleteAccountLine: async (accountId: string, lineId: string) => {
    const res = await fetch(`/api/v1/accounts/${accountId}/lines/${lineId}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al eliminar consumo");
    }
    return res.json();
  },

  splitAccount: async (accountId: string, data: { participants_count: number; names: string[] }) => {
    const res = await fetch(`/api/v1/accounts/${accountId}/split`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al dividir la cuenta");
    }
    return res.json();
  },

  addPayment: async (accountId: string, data: any) => {
    const res = await fetch(`/api/v1/accounts/${accountId}/payments`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al procesar el pago");
    }
    return res.json();
  },

  closeAccount: async (accountId: string, userId: string) => {
    const res = await fetch(`/api/v1/accounts/${accountId}/close`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ closed_by_user_id: userId }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al liquidar cuenta");
    }
    return res.json();
  },

  cancelAccount: async (accountId: string, reason: string, userId: string) => {
    const res = await fetch(`/api/v1/accounts/${accountId}/cancel`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ cancellation_reason: reason, closed_by_user_id: userId }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al anular la cuenta");
    }
    return res.json();
  },

  // Caja y Control de Turnos
  getActiveShift: async () => {
    const res = await fetch("/api/v1/cash/shifts/active", { headers: getHeaders() });
    return res.json();
  },

  openShift: async (data: { opening_cash_amount: number; opened_by_user_id: string }) => {
    const res = await fetch("/api/v1/cash/shifts", {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al aperturar caja");
    }
    return res.json();
  },

  closeShift: async (data: { counted_cash_amount: number; closed_by_user_id: string; notes?: string }) => {
    const res = await fetch("/api/v1/cash/shifts/active/close", {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al cerrar turno");
    }
    return res.json();
  },

  // Inventario
  getStocks: async () => {
    const res = await fetch("/api/v1/inventory/stocks", { headers: getHeaders() });
    return res.json();
  },

  addMovement: async (data: any) => {
    const res = await fetch("/api/v1/inventory/movements", {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al guardar el ajuste");
    }
    return res.json();
  },

  getProducts: async () => {
    const res = await fetch("/api/v1/products", { headers: getHeaders() });
    return res.json();
  },

  getProductCategories: async () => {
    const res = await fetch("/api/v1/product-categories", { headers: getHeaders() });
    return res.json();
  },

  createProduct: async (data: any) => {
    const res = await fetch("/api/v1/products", {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al crear el producto");
    }
    return res.json();
  },

  updateProduct: async (id: string, data: any) => {
    const res = await fetch(`/api/v1/products/${id}`, {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return res.json();
  },

  // Usuarios Administrativos
  getAdminUsers: async () => {
    const res = await fetch("/api/v1/admin/users", { headers: getHeaders() });
    return res.json();
  },

  createAdminUser: async (data: any) => {
    const res = await fetch("/api/v1/admin/users", {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al registrar usuario");
    }
    return res.json();
  },

  updateAdminUser: async (id: string, data: any) => {
    const res = await fetch(`/api/v1/admin/users/${id}`, {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al modificar usuario");
    }
    return res.json();
  },

  // Dueño: Reportes Diarios
  getOwnerDashboard: async () => {
    const res = await fetch("/api/v1/reports/owner-dashboard", { headers: getHeaders() });
    return res.json();
  },

  // === FASE 3 NUEVO MÓDULO DE INVENTARIO Y REPORTES ===
  getLowStock: async () => {
    const res = await fetch("/api/v1/inventory/low-stock", { headers: getHeaders() });
    return res.json();
  },

  getMovements: async (params?: { product_id?: string; movement_type?: string; date_from?: string; date_to?: string }) => {
    let url = "/api/v1/inventory/movements";
    if (params) {
      const q = new URLSearchParams();
      if (params.product_id) q.set("product_id", params.product_id);
      if (params.movement_type) q.set("movement_type", params.movement_type);
      if (params.date_from) q.set("date_from", params.date_from);
      if (params.date_to) q.set("date_to", params.date_to);
      url += "?" + q.toString();
    }
    const res = await fetch(url, { headers: getHeaders() });
    return res.json();
  },

  addEntry: async (data: { product_id: string; quantity: number; unit_cost?: number | null; reason?: string; created_by_user_id: string }) => {
    const res = await fetch("/api/v1/inventory/entries", {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al registrar entrada de compra");
    }
    return res.json();
  },

  addAdjustment: async (data: { product_id: string; quantity: number; adjustment_type: "increase" | "decrease"; reason: string; created_by_user_id: string }) => {
    const res = await fetch("/api/v1/inventory/adjustments", {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al registrar ajuste manual");
    }
    return res.json();
  },

  updateMinimumStock: async (product_id: string, minimum_quantity: number) => {
    const res = await fetch(`/api/v1/inventory/stock/${product_id}/minimum`, {
      method: "PATCH",
      headers: getHeaders(),
      body: JSON.stringify({ minimum_quantity }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al modificar stock mínimo");
    }
    return res.json();
  },

  getInventoryValidation: async (accountId: string) => {
    const res = await fetch(`/api/v1/accounts/${accountId}/inventory-validation`, { headers: getHeaders() });
    return res.json();
  },

  getReceiptForAccount: async (accountId: string) => {
    const res = await fetch(`/api/v1/accounts/${accountId}/receipt`, { headers: getHeaders() });
    return res.json();
  },

  getReceiptPrintView: async (receiptId: string) => {
    const res = await fetch(`/api/v1/receipts/${receiptId}/print-view`, { headers: getHeaders() });
    return res.json();
  },

  markReceiptPrinted: async (receiptId: string) => {
    const res = await fetch(`/api/v1/receipts/${receiptId}/mark-printed`, {
      method: "POST",
      headers: getHeaders(),
    });
    return res.json();
  },

  getAlcoholSalesReport: async (params?: { cash_shift_id?: string; date?: string }) => {
    let url = "/api/v1/reports/alcohol-sales";
    if (params) {
      const q = new URLSearchParams();
      if (params.cash_shift_id) q.set("cash_shift_id", params.cash_shift_id);
      if (params.date) q.set("date", params.date);
      url += "?" + q.toString();
    }
    const res = await fetch(url, { headers: getHeaders() });
    return res.json();
  },

  getTopProductsReport: async () => {
    const res = await fetch("/api/v1/reports/top-products", { headers: getHeaders() });
    return res.json();
  },

  getProductMarginReport: async () => {
    const res = await fetch("/api/v1/reports/product-margin", { headers: getHeaders() });
    return res.json();
  },

  // === FASE 2 PORTAL PÚBLICO Y GESTIÓN DE SOLICITUDES ===
  getPublicClub: async (slug: string) => {
    const res = await fetch(`/api/v1/public/clubs/${slug}`);
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "No se pudo obtener información del club.");
    }
    return res.json();
  },

  getPublicAvailability: async (slug: string, date: string, duration_minutes: number) => {
    const res = await fetch(`/api/v1/public/clubs/${slug}/availability?date=${encodeURIComponent(date)}&duration_minutes=${duration_minutes}`);
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al consultar disponibilidad.");
    }
    return res.json();
  },

  createPublicReservationRequest: async (slug: string, data: {
    court_id: string;
    start_time: string;
    duration_minutes: number;
    customer_name: string;
    customer_phone: string;
    customer_email?: string;
    notes?: string;
  }) => {
    const res = await fetch(`/api/v1/public/clubs/${slug}/reservation-requests`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Error al solicitar reserva.");
    }
    return res.json();
  },

  confirmReservationRequest: async (id: string, userId: string) => {
    const res = await fetch(`/api/v1/reservations/${id}/confirm`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ user_id: userId }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "No se pudo confirmar la reserva.");
    }
    return res.json();
  },

  rejectReservationRequest: async (id: string, userId: string, rejectionReason: string) => {
    const res = await fetch(`/api/v1/reservations/${id}/reject`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ user_id: userId, rejection_reason: rejectionReason }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "No se pudo rechazar la reserva.");
    }
    return res.json();
  },

  patchReservation: async (id: string, data: any) => {
    const res = await fetch(`/api/v1/reservations/${id}`, {
      method: "PATCH",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "No se pudo modificar la reserva.");
    }
    return res.json();
  },

  getPendingPublicRequestsCount: async () => {
    const res = await fetch("/api/v1/dashboard/public-reservation-requests/count", { headers: getHeaders() });
    if (!res.ok) return { count: 0 };
    return res.json();
  },
};
