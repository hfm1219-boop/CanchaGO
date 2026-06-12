import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

// Health check for Render
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});


// -------------------------------------------------------------
// PERSISTENCIA DE DATOS (MOCK DATABASE RELACIONAL EN DISCO)
// -------------------------------------------------------------
const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Interfaces de Tipo de Entidades
interface Club {
  id: string;
  name: string;
  tax_id: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  is_active: boolean;
  slug: string;
  public_description: string;
  public_logo_url: string | null;
  public_cover_image_url: string | null;
  accepts_public_reservations: boolean;
}

interface User {
  id: string;
  club_id: string;
  name: string;
  email: string;
  password_hash: string;
  role: "admin" | "reception" | "bar";
  is_active: boolean;
  created_at: string;
}

interface Court {
  id: string;
  club_id: string;
  name: string;
  sport_type: string;
  status: "active" | "inactive" | "maintenance";
  base_price_60: number;
  base_price_90: number;
}

interface BusinessHour {
  id: string;
  club_id: string;
  day_of_week: number; // 0=Sunday, 6=Saturday
  opens_at: string; // HH:MM
  closes_at: string; // HH:MM
  is_closed: boolean;
}

interface Customer {
  id: string;
  club_id: string;
  name: string;
  phone: string; // Identificador principal
  email?: string;
  document_number?: string;
  notes?: string;
  is_active: boolean;
  created_at: string;
}

interface Reservation {
  id: string;
  club_id: string;
  court_id: string;
  customer_id: string;
  start_time: string; // ISOString
  end_time: string; // ISOString
  duration_minutes: 60 | 90;
  status: "pending" | "confirmed" | "in_progress" | "finished" | "cancelled" | "no_show";
  price: number;
  notes?: string;
  created_by_user_id: string;
  created_at: string;
  updated_at: string;
  source?: "internal" | "public_portal" | "whatsapp";
  public_request_token?: string | null;
  confirmation_status_reason?: string | null;
  requested_at?: string;
  confirmed_at?: string | null;
  confirmed_by_user_id?: string | null;
  rejected_at?: string | null;
  rejected_by_user_id?: string | null;
  rejection_reason?: string | null;
  public_created_ip?: string | null;
  public_user_agent?: string | null;
}

interface AccountLine {
  id: string;
  account_id: string;
  product_id?: string | null;
  line_type: "court_service" | "bar_product" | "store_product" | "rental" | "discount" | "adjustment";
  description: string;
  quantity: number;
  unit_price: number;
  estimated_unit_cost: number;
  total: number;
  created_by_user_id: string;
  created_at: string;
}

interface AccountParticipant {
  id: string;
  account_id: string;
  customer_id?: string | null;
  name: string;
  assigned_amount: number;
  paid_amount: number;
  balance_due: number;
}

interface Account {
  id: string;
  club_id: string;
  reservation_id?: string | null;
  customer_id?: string | null;
  court_id?: string | null;
  visible_name: string;
  status: "open" | "collecting" | "paid" | "closed" | "cancelled";
  subtotal: number;
  discount_total: number;
  total: number;
  paid_total: number;
  balance_due: number;
  opened_by_user_id: string;
  closed_by_user_id?: string | null;
  opened_at: string;
  closed_at?: string | null;
  cancellation_reason?: string | null;
  lines: AccountLine[];
  participants: AccountParticipant[];
}

interface Payment {
  id: string;
  club_id: string;
  account_id: string;
  participant_id?: string | null;
  cash_shift_id: string;
  received_by_user_id: string;
  amount: number;
  payment_method: "cash" | "nequi" | "bank_transfer" | "debit_card" | "credit_card" | "other";
  reference?: string;
  received_at: string;
  notes?: string;
}

interface CashShift {
  id: string;
  club_id: string;
  opened_by_user_id: string;
  closed_by_user_id?: string | null;
  opened_at: string;
  closed_at?: string | null;
  opening_cash_amount: number;
  expected_cash_amount: number;
  counted_cash_amount?: number | null;
  cash_difference?: number | null;
  status: "open" | "closed";
  notes?: string;
}

interface InventoryStock {
  id: string;
  club_id: string;
  product_id: string;
  quantity_on_hand: number;
  minimum_quantity: number;
  updated_at: string;
}

interface InventoryMovement {
  id: string;
  club_id: string;
  product_id: string;
  movement_type: "purchase_entry" | "sale_exit" | "manual_adjustment" | "cancellation_reversal";
  quantity: number;
  unit_cost?: number | null;
  account_id?: string | null;
  reason?: string | null;
  created_by_user_id: string;
  created_at: string;
}

interface Receipt {
  id: string;
  club_id: string;
  account_id: string;
  receipt_number: string;
  receipt_type: "digital" | "printed";
  generated_by_user_id: string;
  generated_at: string;
  printed_at?: string | null;
  print_count: number;
  status: "active" | "cancelled";
}

interface ProductCategory {
  id: string;
  club_id: string;
  name: string;
  slug: string;
}

interface Product {
  id: string;
  club_id: string;
  category_id: string;
  name: string;
  product_type: "product" | "service" | "rental";
  sale_price: number;
  estimated_cost: number;
  tracks_inventory: boolean;
  is_alcoholic: boolean;
  is_active: boolean;
  created_at: string;
}

interface DatabaseSchema {
  club: Club;
  users: User[];
  courts: Court[];
  business_hours: BusinessHour[];
  customers: Customer[];
  reservations: Reservation[];
  accounts: Account[];
  payments: Payment[];
  cash_shifts: CashShift[];
  product_categories: ProductCategory[];
  products: Product[];
  inventory_stocks: InventoryStock[];
  inventory_movements: InventoryMovement[];
  receipts: Receipt[];
}

// Inicialización de Datos por Defecto
const INITIAL_DATABASE: DatabaseSchema = {
  club: {
    id: "club-1",
    name: "Padel Club Cartagena",
    tax_id: "901.357.924-1",
    city: "Cartagena",
    address: "Km 1 Vía Mamonal, Sector Albornoz, Cartagena, Bolívar, Colombia",
    phone: "+57 300 852 9631",
    email: "contacto@padelclubcartagena.com",
    is_active: true,
    slug: "padel-club-cartagena",
    public_description: "Padel Club Cartagena es el primer e histórico club de pádel cubierto en Cartagena de Indias, Bolívar. Contamos con 2 canchas techadas con la mejor iluminación, clases personalizadas con entrenadores certificados, shop con equipamiento profesional, excelente zona social & bar y parqueadero privado vigilado. ¡La máxima experiencia de pádel caribeño!",
    public_logo_url: "",
    public_cover_image_url: "https://images.unsplash.com/photo-1554068865-24bccd4e34b8?auto=format&fit=crop&q=80&w=800",
    accepts_public_reservations: true
  },
  users: [
    {
      id: "user-admin",
      club_id: "club-1",
      name: "Camila Administradora",
      email: "admin@clubos.com",
      password_hash: "admin", // En MVP de fase 1 se compara texto plano simplificado para demo expedita
      role: "admin",
      is_active: true,
      created_at: new Date("2026-01-01T08:00:00Z").toISOString()
    },
    {
      id: "user-reception",
      club_id: "club-1",
      name: "Felipe Recepción",
      email: "caja@clubos.com",
      password_hash: "caja",
      role: "reception",
      is_active: true,
      created_at: new Date("2026-01-01T08:00:00Z").toISOString()
    },
    {
      id: "user-bar",
      club_id: "club-1",
      name: "Mateo Bar",
      email: "bar@clubos.com",
      password_hash: "bar",
      role: "bar",
      is_active: true,
      created_at: new Date("2026-01-01T08:00:00Z").toISOString()
    }
  ],
  courts: [
    {
      id: "court-1",
      club_id: "club-1",
      name: "Cancha Cristal 1",
      sport_type: "padel",
      status: "active",
      base_price_60: 80000,
      base_price_90: 120000
    },
    {
      id: "court-2",
      club_id: "club-1",
      name: "Cancha Cristal 2",
      sport_type: "padel",
      status: "active",
      base_price_60: 80000,
      base_price_90: 120000
    },
    {
      id: "court-3",
      club_id: "club-1",
      name: "Cancha Panorámica WPT 3",
      sport_type: "padel",
      status: "active",
      base_price_60: 90000,
      base_price_90: 135000
    },
    {
      id: "court-4",
      club_id: "club-1",
      name: "Cancha Single 4",
      sport_type: "padel",
      status: "maintenance",
      base_price_60: 50000,
      base_price_90: 75000
    }
  ],
  business_hours: Array.from({ length: 7 }, (_, i) => ({
    id: `hour-${i}`,
    club_id: "club-1",
    day_of_week: i,
    opens_at: "06:00",
    closes_at: "23:00",
    is_closed: false
  })),
  customers: [
    {
      id: "cust-1",
      club_id: "club-1",
      name: "Juan Carlos Gómez",
      phone: "3124567890",
      email: "jc.gomez@gmail.com",
      document_number: "1017123456",
      notes: "Jugador regular, prefiere cancha panorámica.",
      is_active: true,
      created_at: new Date("2026-02-15T14:30:00Z").toISOString()
    },
    {
      id: "cust-2",
      club_id: "club-1",
      name: "María Paula Restrepo",
      phone: "3159876543",
      email: "mp.restrepo@hotmail.com",
      document_number: "1036876543",
      notes: "Suele jugar los fines de semana en la mañana.",
      is_active: true,
      created_at: new Date("2026-03-01T09:15:00Z").toISOString()
    },
    {
      id: "cust-3",
      club_id: "club-1",
      name: "Santiago Aristizábal",
      phone: "3005554321",
      notes: "Organizador de torneos internos.",
      is_active: true,
      created_at: new Date("2026-04-10T11:00:00Z").toISOString()
    }
  ],
  reservations: [],
  accounts: [],
  payments: [],
  cash_shifts: [],
  product_categories: [
    { id: "cat-1", club_id: "club-1", name: "Servicios de Cancha", slug: "cancha" },
    { id: "cat-2", club_id: "club-1", name: "Agua de Mesa", slug: "agua" },
    { id: "cat-3", club_id: "club-1", name: "Hidratantes", slug: "hidratantes" },
    { id: "cat-4", club_id: "club-1", name: "Cervezas", slug: "cerveza" },
    { id: "cat-5", club_id: "club-1", name: "Snacks", slug: "snacks" },
    { id: "cat-6", club_id: "club-1", name: "Alquileres", slug: "alquileres" }
  ],
  products: [
    {
      id: "prod-gatorade",
      club_id: "club-1",
      category_id: "cat-3",
      name: "Gatorade Mandarina 500ml",
      product_type: "product",
      sale_price: 6000,
      estimated_cost: 3000,
      tracks_inventory: true,
      is_alcoholic: false,
      is_active: true,
      created_at: new Date("2026-01-10T10:00:00Z").toISOString()
    },
    {
      id: "prod-agua",
      club_id: "club-1",
      category_id: "cat-2",
      name: "Agua Brisa s/gas 600ml",
      product_type: "product",
      sale_price: 3500,
      estimated_cost: 1200,
      tracks_inventory: true,
      is_alcoholic: false,
      is_active: true,
      created_at: new Date("2026-01-10T10:00:00Z").toISOString()
    },
    {
      id: "prod-club",
      club_id: "club-1",
      category_id: "cat-4",
      name: "Cerveza Club Colombia Dorada",
      product_type: "product",
      sale_price: 7000,
      estimated_cost: 3500,
      tracks_inventory: true,
      is_alcoholic: true,
      is_active: true,
      created_at: new Date("2026-01-10T10:00:00Z").toISOString()
    },
    {
      id: "prod-corona",
      club_id: "club-1",
      category_id: "cat-4",
      name: "Cerveza Corona Extra 355ml",
      product_type: "product",
      sale_price: 9000,
      estimated_cost: 4500,
      tracks_inventory: true,
      is_alcoholic: true,
      is_active: true,
      created_at: new Date("2026-01-10T10:00:00Z").toISOString()
    },
    {
      id: "prod-papas",
      club_id: "club-1",
      category_id: "cat-5",
      name: "Papas Margarita Pollo Max",
      product_type: "product",
      sale_price: 4500,
      estimated_cost: 2200,
      tracks_inventory: true,
      is_alcoholic: false,
      is_active: true,
      created_at: new Date("2026-01-10T10:00:00Z").toISOString()
    },
    {
      id: "prod-pala",
      club_id: "club-1",
      category_id: "cat-6",
      name: "Alquiler Pala Bullpadel Avant",
      product_type: "rental",
      sale_price: 15000,
      estimated_cost: 0,
      tracks_inventory: false,
      is_alcoholic: false,
      is_active: true,
      created_at: new Date("2026-01-10T10:00:00Z").toISOString()
    }
  ],
  inventory_stocks: [
    { id: "st-1", club_id: "club-1", product_id: "prod-gatorade", quantity_on_hand: 25, minimum_quantity: 5, updated_at: new Date("2026-05-30T12:00:00Z").toISOString() },
    { id: "st-2", club_id: "club-1", product_id: "prod-agua", quantity_on_hand: 40, minimum_quantity: 10, updated_at: new Date("2026-05-30T12:00:00Z").toISOString() },
    { id: "st-3", club_id: "club-1", product_id: "prod-club", quantity_on_hand: 12, minimum_quantity: 8, updated_at: new Date("2026-05-30T12:00:00Z").toISOString() }, // Bajo mínimo para alerta
    { id: "st-4", club_id: "club-1", product_id: "prod-corona", quantity_on_hand: 30, minimum_quantity: 6, updated_at: new Date("2026-05-30T12:00:00Z").toISOString() },
    { id: "st-5", club_id: "club-1", product_id: "prod-papas", quantity_on_hand: 18, minimum_quantity: 4, updated_at: new Date("2026-05-30T12:00:00Z").toISOString() }
  ],
  inventory_movements: [],
  receipts: []
};

// Cargar o Inicializar DB
function getDB(): DatabaseSchema {
  try {
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH, "utf8");
      const db = JSON.parse(data) as DatabaseSchema;
      // Asegurar transicion suave de la Fase 2 en la base existente
      if (db.club) {
        if (db.club.slug === undefined) db.club.slug = "padel-club-cartagena";
        if (db.club.public_description === undefined) db.club.public_description = "Padel Club Cartagena es el primer e histórico club de pádel cubierto en Cartagena de Indias, Bolívar. Contamos con 2 canchas techadas con la mejor iluminación, clases personalizadas con entrenadores certificados, shop con equipamiento profesional, excelente zona social & bar y parqueadero privado vigilado. ¡La máxima experiencia de pádel caribeño!";
        if (db.club.public_logo_url === undefined) db.club.public_logo_url = "";
        if (db.club.public_cover_image_url === undefined) db.club.public_cover_image_url = "https://images.unsplash.com/photo-1554068865-24bccd4e34b8?auto=format&fit=crop&q=80&w=800";
        if (db.club.accepts_public_reservations === undefined) db.club.accepts_public_reservations = true;
      }
      return db;
    }
  } catch (err) {
    console.error("Error leyendo db.json, reinicializando...", err);
  }
  
  // Si no existe, escribir la inicial
  saveDB(INITIAL_DATABASE);
  return INITIAL_DATABASE;
}

function saveDB(db: DatabaseSchema) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf8");
  } catch (err) {
    console.error("Error guardando base de datos", err);
  }
}

// Inicializar datos del día de hoy en la primera carga para que el usuario interactúe sin pantalla vacía
function populateDemoData() {
  const db = getDB();
  const todayStr = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
  
  // Solo poblar si no hay reservas pre-cargadas
  if (db.reservations.length === 0) {
    console.log("Poblando datos de demostración en la base de datos...");
    
    // 1. Crear un Turno Abierto para el día de hoy
    const openedAt = new Date();
    openedAt.setHours(6, 0, 0, 0);
    const activeShift: CashShift = {
      id: "demo-shift-1",
      club_id: "club-1",
      opened_by_user_id: "user-reception",
      opened_at: openedAt.toISOString(),
      opening_cash_amount: 150000, // $150,000 mil pesos colombianos de base inicial
      expected_cash_amount: 150000,
      status: "open"
    };
    db.cash_shifts.push(activeShift);

    // 2. Crear Reservas para hoy
    // Reserva 1: Terminada y pagada temprano
    const r1Start = new Date();
    r1Start.setHours(8, 30, 0, 0);
    const r1End = new Date();
    r1End.setHours(10, 0, 0, 0);
    
    const res1: Reservation = {
      id: "res-demo-1",
      club_id: "club-1",
      court_id: "court-1",
      customer_id: "cust-1", // Juan Carlos Gómez
      start_time: r1Start.toISOString(),
      end_time: r1End.toISOString(),
      duration_minutes: 90,
      status: "finished",
      price: 120000, // Precio base Cancha 1 90m
      notes: "Entrenamiento matutino doble",
      created_by_user_id: "user-reception",
      created_at: new Date(r1Start.getTime() - 86400000).toISOString(),
      updated_at: new Date().toISOString()
    };
    db.reservations.push(res1);

    // Reserva 2: Confirmada o En Juego para el mediodía
    const r2Start = new Date();
    r2Start.setHours(11, 0, 0, 0);
    const r2End = new Date();
    r2End.setHours(12, 0, 0, 0);
    
    const res2: Reservation = {
      id: "res-demo-2",
      club_id: "club-1",
      court_id: "court-2",
      customer_id: "cust-2", // María Paula Restrepo
      start_time: r2Start.toISOString(),
      end_time: r2End.toISOString(),
      duration_minutes: 60,
      status: "confirmed",
      price: 80000, // Precio base Cancha 2 60m
      notes: "Clase particular",
      created_by_user_id: "user-reception",
      created_at: new Date(r2Start.getTime() - 86400000).toISOString(),
      updated_at: new Date().toISOString()
    };
    db.reservations.push(res2);

    // Reserva 3: Programada para la noche
    const r3Start = new Date();
    r3Start.setHours(19, 0, 0, 0);
    const r3End = new Date();
    r3End.setHours(20, 30, 0, 0);
    
    const res3: Reservation = {
      id: "res-demo-3",
      club_id: "club-1",
      court_id: "court-3", // Cancha Panorámica
      customer_id: "cust-3", // Santiago Aristizábal
      start_time: r3Start.toISOString(),
      end_time: r3End.toISOString(),
      duration_minutes: 90,
      status: "pending",
      price: 135000, // Precio base Cancha 3 90m
      notes: "Torneo de fin de mes",
      created_by_user_id: "user-reception",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    db.reservations.push(res3);

    // 3. Crear Cuentas asociadas
    // Cuenta para Reserva 1: Ya pagada y cerrada (Servicio cancha + Gatorades)
    const acc1Id = "acc-demo-1";
    const linecancha: AccountLine = {
      id: "line-1",
      account_id: acc1Id,
      line_type: "court_service",
      description: "Servicio Cancha Cristal 1 (90 min)",
      quantity: 1,
      unit_price: 120000,
      estimated_unit_cost: 0,
      total: 120000,
      created_by_user_id: "user-reception",
      created_at: r1Start.toISOString()
    };
    const linegatorade: AccountLine = {
      id: "line-2",
      account_id: acc1Id,
      product_id: "prod-gatorade",
      line_type: "bar_product",
      description: "Gatorade Mandarina 500ml",
      quantity: 2,
      unit_price: 6000,
      estimated_unit_cost: 3000,
      total: 12000,
      created_by_user_id: "user-bar",
      created_at: r1Start.toISOString()
    };
    const linerental: AccountLine = {
      id: "line-3",
      account_id: acc1Id,
      product_id: "prod-pala",
      line_type: "rental",
      description: "Alquiler Pala Bullpadel Avant",
      quantity: 1,
      unit_price: 15000,
      estimated_unit_cost: 0,
      total: 15000,
      created_by_user_id: "user-reception",
      created_at: r1Start.toISOString()
    };

    const acc1Total = 120000 + 12000 + 15000;
    const acc1ClosedAt = new Date();
    acc1ClosedAt.setHours(10, 15, 0, 0);

    const acc1: Account = {
      id: acc1Id,
      club_id: "club-1",
      reservation_id: "res-demo-1",
      customer_id: "cust-1",
      court_id: "court-1",
      visible_name: "Cancha 1 - Juan Carlos",
      status: "closed",
      subtotal: acc1Total,
      discount_total: 0,
      total: acc1Total,
      paid_total: acc1Total,
      balance_due: 0,
      opened_by_user_id: "user-reception",
      closed_by_user_id: "user-reception",
      opened_at: r1Start.toISOString(),
      closed_at: acc1ClosedAt.toISOString(),
      lines: [linecancha, linegatorade, linerental],
      participants: []
    };
    db.accounts.push(acc1);

    // Registrar Pago de la Reserva 1 en el turno
    const payment1: Payment = {
      id: "pay-1",
      club_id: "club-1",
      account_id: acc1Id,
      cash_shift_id: "demo-shift-1",
      received_by_user_id: "user-reception",
      amount: acc1Total,
      payment_method: "bank_transfer",
      reference: "TRANS-88192",
      received_at: acc1ClosedAt.toISOString(),
      notes: "Pago completo transferencia bancaria."
    };
    db.payments.push(payment1);

    // Descontar inventario de Gatorades por venta de la Reserva 1 (2 unidades)
    const stockGatorade = db.inventory_stocks.find(s => s.product_id === "prod-gatorade");
    if (stockGatorade) {
      stockGatorade.quantity_on_hand -= 2;
      stockGatorade.updated_at = acc1ClosedAt.toISOString();
    }
    db.inventory_movements.push({
      id: "mv-demo-1",
      club_id: "club-1",
      product_id: "prod-gatorade",
      movement_type: "sale_exit",
      quantity: -2,
      unit_cost: 3000,
      account_id: acc1Id,
      created_by_user_id: "user-reception",
      created_at: acc1ClosedAt.toISOString()
    });

    // 4. Actualizar el saldo esperado del turno de caja de hoy
    // Solo el efectivo impacta al saldo de caja física directamente (aunque registramos todos los métodos)
    activeShift.expected_cash_amount = 150000; // Transferencia no aumenta "cash física", pero registramos total

    // Cuenta 2: Abierta del Bar (Mesa Terraza 2)
    const acc2Id = "acc-demo-2";
    const lineBeer: AccountLine = {
      id: "line-4",
      account_id: acc2Id,
      product_id: "prod-corona",
      line_type: "bar_product",
      description: "Cerveza Corona Extra 355ml",
      quantity: 4,
      unit_price: 9000,
      estimated_unit_cost: 4500,
      total: 36000,
      created_by_user_id: "user-bar",
      created_at: new Date().toISOString()
    };
    const lineSnack: AccountLine = {
      id: "line-5",
      account_id: acc2Id,
      product_id: "prod-papas",
      line_type: "bar_product",
      description: "Papas Margarita Pollo Max",
      quantity: 1,
      unit_price: 4500,
      estimated_unit_cost: 2200,
      total: 4500,
      created_by_user_id: "user-bar",
      created_at: new Date().toISOString()
    };
    
    const acc2Total = 36000 + 4500;
    const acc2: Account = {
      id: acc2Id,
      club_id: "club-1",
      reservation_id: null,
      customer_id: null,
      court_id: null,
      visible_name: "Mesa Terraza 2",
      status: "open",
      subtotal: acc2Total,
      discount_total: 0,
      total: acc2Total,
      paid_total: 0,
      balance_due: acc2Total,
      opened_by_user_id: "user-bar",
      opened_at: new Date().toISOString(),
      lines: [lineBeer, lineSnack],
      participants: []
    };
    db.accounts.push(acc2);

    saveDB(db);
  }
}

populateDemoData();

// -------------------------------------------------------------
// ENDPOINTS REST - API V1
// -------------------------------------------------------------

// 1. AUTENTICACIÓN
app.post("/api/v1/auth/login", (req, res) => {
  const { email, password } = req.body;
  const db = getDB();
  const user = db.users.find(u => u.email === email && u.password_hash === password);
  
  if (!user) {
    return res.status(401).json({ message: "Credenciales de acceso incorrectas" });
  }
  
  if (!user.is_active) {
    return res.status(403).json({ message: "Usuario inactivo en el sistema" });
  }
  
  // En MVP simplificado devolvemos perfil y datos sin generar JWT real
  res.json({
    token: `jwt-token-simulado-${user.role}-${user.id}`,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      club_id: user.club_id
    }
  });
});

app.get("/api/v1/auth/me", (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No autorizado" });
  }
  
  const token = authHeader.split(" ")[1];
  const db = getDB();
  
  // Buscar basado en token simulado
  const regex = /jwt-token-simulado-(admin|reception|bar)-(.+)/;
  const match = token.match(regex);
  if (!match) {
    return res.status(401).json({ message: "Token inválido o expirado" });
  }
  
  const userId = match[2];
  const user = db.users.find(u => u.id === userId);
  
  if (!user) {
    return res.status(404).json({ message: "Usuario no encontrado" });
  }
  
  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    club_id: user.club_id
  });
});

// 2. CONFIGURACIÓN DEL CLUB Y CANCHAS
app.get("/api/v1/clubs/active", (req, res) => {
  const db = getDB();
  res.json(db.club);
});

app.put("/api/v1/clubs/active", (req, res) => {
  const db = getDB();
  db.club = { ...db.club, ...req.body };
  saveDB(db);
  res.json(db.club);
});

app.get("/api/v1/courts", (req, res) => {
  const db = getDB();
  res.json(db.courts);
});

app.post("/api/v1/courts", (req, res) => {
  const db = getDB();
  const newCourt: Court = {
    id: `court-${Date.now()}`,
    club_id: "club-1",
    name: req.body.name,
    sport_type: req.body.sport_type || "padel",
    status: req.body.status || "active",
    base_price_60: Number(req.body.base_price_60),
    base_price_90: Number(req.body.base_price_90)
  };
  
  db.courts.push(newCourt);
  saveDB(db);
  res.status(201).json(newCourt);
});

app.put("/api/v1/courts/:id", (req, res) => {
  const db = getDB();
  const index = db.courts.findIndex(c => c.id === req.params.id);
  if (index === -1) return res.status(404).json({ message: "Cancha no encontrada" });
  
  db.courts[index] = {
    ...db.courts[index],
    name: req.body.name,
    status: req.body.status,
    base_price_60: Number(req.body.base_price_60),
    base_price_90: Number(req.body.base_price_90)
  };
  saveDB(db);
  res.json(db.courts[index]);
});

// USER ADMIN CRUD
app.get("/api/v1/admin/users", (req, res) => {
  const db = getDB();
  res.json(db.users.map(u => ({ id: u.id, name: u.name, email: u.email, role: u.role, is_active: u.is_active })));
});

app.post("/api/v1/admin/users", (req, res) => {
  const db = getDB();
  const { name, email, password, role } = req.body;
  
  if (db.users.some(u => u.email === email)) {
    return res.status(400).json({ message: "El correo electrónico ya está registrado" });
  }
  
  const newUser: User = {
    id: `user-${Date.now()}`,
    club_id: "club-1",
    name,
    email,
    password_hash: password,
    role,
    is_active: true,
    created_at: new Date().toISOString()
  };
  
  db.users.push(newUser);
  saveDB(db);
  res.status(201).json({ id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role, is_active: true });
});

app.put("/api/v1/admin/users/:id", (req, res) => {
  const db = getDB();
  const index = db.users.findIndex(u => u.id === req.params.id);
  if (index === -1) return res.status(404).json({ message: "Usuario no encontrado" });
  
  db.users[index] = {
    ...db.users[index],
    name: req.body.name || db.users[index].name,
    role: req.body.role || db.users[index].role,
    is_active: req.body.is_active !== undefined ? req.body.is_active : db.users[index].is_active
  };
  
  if (req.body.password) {
    db.users[index].password_hash = req.body.password;
  }
  
  saveDB(db);
  res.json({ id: db.users[index].id, name: db.users[index].name, email: db.users[index].email, role: db.users[index].role, is_active: db.users[index].is_active });
});

// HORARIOS DEL CLUB
app.get("/api/v1/clubs/hours", (req, res) => {
  const db = getDB();
  res.json(db.business_hours);
});

app.put("/api/v1/clubs/hours", (req, res) => {
  const db = getDB();
  const hours = req.body; // Array de business hours
  db.business_hours = hours;
  saveDB(db);
  res.json(db.business_hours);
});

// 3. RESERVAS INTERNAS Y PÚBLICAS (FASE 2)
app.get("/api/v1/reservations", (req, res) => {
  const db = getDB();
  let list = db.reservations;
  if (req.query.status) {
    list = list.filter(r => r.status === req.query.status);
  }
  if (req.query.source) {
    list = list.filter(r => r.source === req.query.source);
  }
  res.json(list);
});

// --- METADATA Y MIDDLEWARE DE SEGURIDAD PARA PORTAL PÚBLICO (FASE 2) ---
const publicRateLimitCache = new Map<string, { count: number; resetAt: number }>();

function publicRateLimiter(req: any, res: any, next: any) {
  const ip = req.ip || req.headers["x-forwarded-for"] || "unknown-ip";
  const now = Date.now();
  const limitWindowMs = 60000; // 1 minuto
  const maxRequests = 45; // Max 45 peticiones por minuto por IP
  
  const record = publicRateLimitCache.get(ip);
  if (!record || now > record.resetAt) {
    publicRateLimitCache.set(ip, { count: 1, resetAt: now + limitWindowMs });
    return next();
  }
  
  record.count += 1;
  if (record.count > maxRequests) {
    return res.status(429).json({ message: "Demasiadas peticiones. Por favor, intente más tarde (Límite de seguridad alcanzado)." });
  }
  
  next();
}

// ENDPOINTS PÚBLICOS (SOPORTADOS TANTO EN /api/v1/public COMO EN /public PARA COMPATIBILIDAD MÁXIMA)

// GET /api/v1/public/clubs/:club_slug
const getPublicClubHandler = (req: any, res: any) => {
  const db = getDB();
  const slug = req.params.club_slug;
  
  if (db.club.slug !== slug || !db.club.is_active) {
    return res.status(404).json({ message: "Club no encontrado o inactivo." });
  }
  
  const hours = db.business_hours;
  res.json({
    club_id: db.club.id,
    name: db.club.name,
    slug: db.club.slug,
    city: db.club.city,
    address: db.club.address,
    phone: db.club.phone,
    public_description: db.club.public_description,
    public_logo_url: db.club.public_logo_url,
    public_cover_image_url: db.club.public_cover_image_url,
    business_hours: hours,
    accepts_public_reservations: db.club.accepts_public_reservations
  });
};

app.get("/api/v1/public/clubs/:club_slug", publicRateLimiter, getPublicClubHandler);
app.get("/public/clubs/:club_slug", publicRateLimiter, getPublicClubHandler);

// Helper para parsear formato HH:MM
function parseHM(timeStr: string): number {
  const [h, m] = timeStr.split(":").map(Number);
  return h * 60 + m;
}

// GET /api/v1/public/clubs/:club_slug/availability
const getPublicAvailabilityHandler = (req: any, res: any) => {
  const db = getDB();
  const slug = req.params.club_slug;
  const { date, duration_minutes } = req.query;
  const duration = Number(duration_minutes);
  
  if (db.club.slug !== slug || !db.club.is_active) {
    return res.status(404).json({ message: "Club no encontrado o inactivo." });
  }
  
  if (!db.club.accepts_public_reservations) {
    return res.status(400).json({ message: "Este club deportivo no tiene habilitadas las reservas públicas actualmente." });
  }
  
  if (!date) {
    return res.status(400).json({ message: "Debe especificar una fecha válida (YYYY-MM-DD)." });
  }
  
  if (duration !== 60 && duration !== 90) {
    return res.status(400).json({ message: "La duración de la reserva pública solo puede ser de 60 o 90 minutos." });
  }
  
  // Validar fecha en el pasado
  const todayStr = new Date().toISOString().split("T")[0];
  if (date < todayStr) {
    return res.status(400).json({ message: "No se puede consultar disponibilidad en fechas pasadas." });
  }
  
  // Obtener día de la semana coherente con el huso horario local de la fecha dada
  const dateObj = new Date(`${date}T00:00:00`);
  const dayOfWeek = dateObj.getDay();
  const businessHour = db.business_hours.find(h => h.day_of_week === dayOfWeek);
  
  if (!businessHour || businessHour.is_closed) {
    return res.json({ date, duration_minutes: duration, courts: [] });
  }
  
  const activeCourts = db.courts.filter(c => c.status === "active");
  const resultCourts = activeCourts.map(court => {
    const available_slots: any[] = [];
    const opensMin = parseHM(businessHour.opens_at);
    const closesMin = parseHM(businessHour.closes_at);
    
    // Generar intervalos cada 30 minutos
    for (let min = opensMin; min + duration <= closesMin; min += 30) {
      const startH = Math.floor(min / 60).toString().padStart(2, "0");
      const startM = (min % 60).toString().padStart(2, "0");
      const hourStr = `${startH}:${startM}`;
      
      const slotStart = new Date(`${date}T${hourStr}:00`);
      const slotEnd = new Date(slotStart.getTime() + duration * 60000);
      
      // Control de tiempo pasado para el día actual
      const now = new Date();
      if (slotStart.getTime() < now.getTime()) {
        continue;
      }
      
      // Validar overlap
      const hasOverlap = db.reservations.some((r: any) => {
        if (r.court_id !== court.id) return false;
        if (r.status === "cancelled" || r.status === "no_show") return false;
        
        const existStart = new Date(r.start_time).getTime();
        const existEnd = new Date(r.end_time).getTime();
        const reqStart = slotStart.getTime();
        const reqEnd = slotEnd.getTime();
        
        return reqStart < existEnd && reqEnd > existStart;
      });
      
      if (!hasOverlap) {
        const price = duration === 60 ? court.base_price_60 : court.base_price_90;
        available_slots.push({
          start_time: slotStart.toISOString(),
          end_time: slotEnd.toISOString(),
          price
        });
      }
    }
    
    return {
      court_id: court.id,
      court_name: court.name,
      sport_type: court.sport_type,
      available_slots
    };
  });
  
  res.json({
    date,
    duration_minutes: duration,
    courts: resultCourts
  });
};

app.get("/api/v1/public/clubs/:club_slug/availability", publicRateLimiter, getPublicAvailabilityHandler);
app.get("/public/clubs/:club_slug/availability", publicRateLimiter, getPublicAvailabilityHandler);


// POST /api/v1/public/clubs/:club_slug/reservation-requests (Crear solicitud de reserva de cliente final)
const createPublicReservationRequestHandler = (req: any, res: any) => {
  const db = getDB();
  const slug = req.params.club_slug;
  const { court_id, start_time, duration_minutes, customer_name, customer_phone, customer_email, notes } = req.body;
  const duration = Number(duration_minutes);
  
  if (db.club.slug !== slug || !db.club.is_active) {
    return res.status(404).json({ message: "Club no encontrado." });
  }
  
  if (!db.club.accepts_public_reservations) {
    return res.status(400).json({ message: "Las solicitudes de reserva pública están deshabilitadas en este momento." });
  }
  
  if (!court_id || !start_time || (duration !== 60 && duration !== 90) || !customer_name || !customer_phone) {
    return res.status(400).json({ message: "Faltan parámetros obligatorios para procesar la reserva pública." });
  }
  
  const court = db.courts.find(c => c.id === court_id);
  if (!court || court.status !== "active") {
    return res.status(400).json({ message: "La cancha seleccionada no está disponible o está en mantenimiento." });
  }
  
  const slotStart = new Date(start_time);
  const slotEnd = new Date(slotStart.getTime() + duration * 60000);
  const now = new Date();
  
  // No en el pasado
  if (slotStart.getTime() < now.getTime()) {
    return res.status(400).json({ message: "No se puede solicitar una reserva en un horario o fecha pasada." });
  }
  
  // Validar límites de apertura del club
  const dayOfWeek = slotStart.getDay();
  const businessHour = db.business_hours.find(h => h.day_of_week === dayOfWeek);
  if (businessHour) {
    if (businessHour.is_closed) {
      return res.status(400).json({ message: "El club deportivo se encuentra cerrado en el día solicitado." });
    }
    
    const slotStartHM = slotStart.toTimeString().split(" ")[0].substring(0, 5);
    const slotEndHM = slotEnd.toTimeString().split(" ")[0].substring(0, 5);
    
    if (slotStartHM < businessHour.opens_at || slotEndHM > businessHour.closes_at) {
      return res.status(400).json({ message: `La hora seleccionada está fuera del horario de operación (${businessHour.opens_at} - ${businessHour.closes_at}).` });
    }
  }
  
  // Validar solapamiento programático para evitar DOBLE RESERVA (Safe Transaction Lock)
  const hasOverlap = db.reservations.some((r: any) => {
    if (r.court_id !== court.id) return false;
    if (r.status === "cancelled" || r.status === "no_show") return false;
    
    const existStart = new Date(r.start_time).getTime();
    const existEnd = new Date(r.end_time).getTime();
    const reqStart = slotStart.getTime();
    const reqEnd = slotEnd.getTime();
    
    return reqStart < existEnd && reqEnd > existStart;
  });
  
  if (hasOverlap) {
    return res.status(400).json({ message: "Horario ocupado: Ya se ha registrado otra reserva en ese intervalo temporal coincidente." });
  }
  
  // Resolver Cliente por Celular
  let customer = db.customers.find(c => c.phone === customer_phone);
  if (customer) {
    customer.name = customer_name;
    if (customer_email) customer.email = customer_email;
  } else {
    customer = {
      id: `cust-${Date.now()}`,
      club_id: db.club.id,
      name: customer_name,
      phone: customer_phone,
      email: customer_email || undefined,
      is_active: true,
      created_at: new Date().toISOString()
    };
    db.customers.push(customer);
  }
  
  const price = duration === 60 ? court.base_price_60 : court.base_price_90;
  const requestedToken = `req_${Math.random().toString(36).substring(2, 11).toUpperCase()}`;
  
  const newRes: Reservation = {
    id: `res-${Date.now()}`,
    club_id: db.club.id,
    court_id: court.id,
    customer_id: customer.id,
    start_time: slotStart.toISOString(),
    end_time: slotEnd.toISOString(),
    duration_minutes: duration as 60 | 90,
    status: "pending", // Queda pendiente de confirmacion manual
    price,
    notes,
    created_by_user_id: "public_portal",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    source: "public_portal",
    public_request_token: requestedToken,
    requested_at: new Date().toISOString(),
    public_created_ip: req.ip || req.headers["x-forwarded-for"] || "unknown",
    public_user_agent: req.headers["user-agent"] || "unknown"
  };
  
  db.reservations.push(newRes);
  saveDB(db);
  
  res.status(201).json({
    reservation_id: newRes.id,
    status: "pending",
    message: "Tu solicitud de reserva fue recibida con éxito. El staff administrativo la responderá pronto.",
    reservation_summary: {
      club_name: db.club.name,
      court_name: court.name,
      date: start_time.split("T")[0],
      start_time: slotStart.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
      end_time: slotEnd.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
      duration_minutes: duration,
      price,
      customer_name,
      customer_phone,
      public_request_token: requestedToken
    }
  });
};

app.post("/api/v1/public/clubs/:club_slug/reservation-requests", publicRateLimiter, createPublicReservationRequestHandler);
app.post("/public/clubs/:club_slug/reservation-requests", publicRateLimiter, createPublicReservationRequestHandler);


// --- ENDPOINTS ADMINISTRATIVOS ADICIONALES PARA GESTIÓN DE SOLICITUDES PÚBLICAS (FASE 2) ---

// Confirmar solicitud pública
app.post("/api/v1/reservations/:id/confirm", (req, res) => {
  const db = getDB();
  const { user_id } = req.body;
  const resIndex = db.reservations.findIndex(r => r.id === req.params.id);
  
  if (resIndex === -1) {
    return res.status(404).json({ message: "Reserva no encontrada." });
  }
  
  const reservation = db.reservations[resIndex];
  if (reservation.status !== "pending") {
    return res.status(400).json({ message: "Esta reserva ya no está en estado pendiente para confirmar." });
  }
  
  // Validar solapamiento final
  const hasOverlap = db.reservations.some((r: any) => {
    if (r.id === reservation.id) return false;
    if (r.court_id !== reservation.court_id) return false;
    if (r.status === "cancelled" || r.status === "no_show") return false;
    
    const existStart = new Date(r.start_time).getTime();
    const existEnd = new Date(r.end_time).getTime();
    const reqStart = new Date(reservation.start_time).getTime();
    const reqEnd = new Date(reservation.end_time).getTime();
    
    return reqStart < existEnd && reqEnd > existStart;
  });
  
  if (hasOverlap) {
    return res.status(400).json({ message: "No se puede confirmar: Ya existe otra reserva de cancha activa en ese mismo huso horario." });
  }
  
  reservation.status = "confirmed";
  reservation.confirmed_at = new Date().toISOString();
  reservation.confirmed_by_user_id = user_id || "user-reception";
  reservation.updated_at = new Date().toISOString();
  
  saveDB(db);
  res.json(reservation);
});

// Rechazar solicitud pública con motivo
app.post("/api/v1/reservations/:id/reject", (req, res) => {
  const db = getDB();
  const { user_id, rejection_reason } = req.body;
  const resIndex = db.reservations.findIndex(r => r.id === req.params.id);
  
  if (resIndex === -1) {
    return res.status(404).json({ message: "Reserva no encontrada." });
  }
  
  const reservation = db.reservations[resIndex];
  
  reservation.status = "cancelled";
  reservation.rejected_at = new Date().toISOString();
  reservation.rejected_by_user_id = user_id || "user-reception";
  reservation.rejection_reason = rejection_reason || "Rechazada por control operativo del club.";
  reservation.updated_at = new Date().toISOString();
  
  saveDB(db);
  res.json(reservation);
});

// Modificar/Editar reserva (duración, hora, cancha) antes de confirmar o reprogramar
app.patch("/api/v1/reservations/:id", (req, res) => {
  const db = getDB();
  const { court_id, start_time, duration_minutes, notes, status, price } = req.body;
  const resIndex = db.reservations.findIndex(r => r.id === req.params.id);
  
  if (resIndex === -1) {
    return res.status(404).json({ message: "Reserva no encontrada." });
  }
  
  const reservation = db.reservations[resIndex];
  
  if (court_id) reservation.court_id = court_id;
  if (start_time) {
    reservation.start_time = start_time;
    if (duration_minutes) {
      reservation.duration_minutes = Number(duration_minutes) as 60 | 90;
      const end = new Date(new Date(start_time).getTime() + Number(duration_minutes) * 60000);
      reservation.end_time = end.toISOString();
    } else {
      const end = new Date(new Date(start_time).getTime() + reservation.duration_minutes * 60000);
      reservation.end_time = end.toISOString();
    }
  } else if (duration_minutes) {
    reservation.duration_minutes = Number(duration_minutes) as 60 | 90;
    const end = new Date(new Date(reservation.start_time).getTime() + Number(duration_minutes) * 60000);
    reservation.end_time = end.toISOString();
  }
  
  if (price !== undefined) reservation.price = Number(price);
  if (notes !== undefined) reservation.notes = notes;
  if (status) reservation.status = status;
  
  reservation.updated_at = new Date().toISOString();
  
  // Validar solapamiento si se cambió horario o cancha
  const hasOverlap = db.reservations.some((r: any) => {
    if (r.id === reservation.id) return false;
    if (r.court_id !== reservation.court_id) return false;
    if (r.status === "cancelled" || r.status === "no_show") return false;
    
    const existStart = new Date(r.start_time).getTime();
    const existEnd = new Date(r.end_time).getTime();
    const reqStart = new Date(reservation.start_time).getTime();
    const reqEnd = new Date(reservation.end_time).getTime();
    
    return reqStart < existEnd && reqEnd > existStart;
  });
  
  if (hasOverlap) {
    return res.status(400).json({ message: "Conflicto: El cambio choca con una reserva existente en el calendario." });
  }
  
  saveDB(db);
  res.json(reservation);
});

// Conteo de solicitudes pendientes para notificaciones badge
app.get("/api/v1/dashboard/public-reservation-requests/count", (req, res) => {
  const db = getDB();
  const count = db.reservations.filter(r => r.status === "pending" && r.source === "public_portal").length;
  res.json({ count });
});

app.post("/api/v1/reservations", (req, res) => {
  const db = getDB();
  const { court_id, customer_id, start_time, duration_minutes, notes, created_by_user_id } = req.body;
  const duration = Number(duration_minutes);
  
  // Validaciones
  if (duration !== 60 && duration !== 90) {
    return res.status(400).json({ message: "La duración de la reserva solo puede ser de 60 o 90 minutos." });
  }
  
  const court = db.courts.find(c => c.id === court_id);
  if (!court) {
    return res.status(404).json({ message: "La cancha seleccionada no existe." });
  }
  
  if (court.status !== "active") {
    return res.status(400).json({ message: "No se permiten reservar en canchas inactivas o en mantenimiento." });
  }
  
  const rStart = new Date(start_time);
  const rEnd = new Date(rStart.getTime() + duration * 60000);
  
  // Validar límites de horas del club
  const dayOfWeek = rStart.getDay();
  const businessHour = db.business_hours.find(h => h.day_of_week === dayOfWeek);
  if (businessHour) {
    if (businessHour.is_closed) {
      return res.status(400).json({ message: "El club se encuentra cerrado este día del calendario." });
    }
    
    // Obtener HH:MM de la reserva
    const rStartHM = rStart.toTimeString().split(" ")[0].substring(0, 5);
    const rEndHM = rEnd.toTimeString().split(" ")[0].substring(0, 5);
    
    if (rStartHM < businessHour.opens_at || rEndHM > businessHour.closes_at) {
      return res.status(400).json({ message: `La reserva está fuera de las horas laborables de apertura (${businessHour.opens_at} - ${businessHour.closes_at}).` });
    }
  }
  
  // Validar cruce de horarios para la cancha (evitar reservas duplicadas)
  const isOverlapping = db.reservations.some(r => {
    if (r.court_id !== court_id) return false;
    if (r.status === "cancelled" || r.status === "no_show") return false;
    
    const existStart = new Date(r.start_time).getTime();
    const existEnd = new Date(r.end_time).getTime();
    const reqStart = rStart.getTime();
    const reqEnd = rEnd.getTime();
    
    return reqStart < existEnd && reqEnd > existStart;
  });
  
  if (isOverlapping) {
    return res.status(400).json({ message: "Error: Ya existe otra reserva para esta misma cancha y horario." });
  }
  
  const price = duration === 60 ? court.base_price_60 : court.base_price_90;
  
  const newRes: Reservation = {
    id: `res-${Date.now()}`,
    club_id: "club-1",
    court_id,
    customer_id,
    start_time: rStart.toISOString(),
    end_time: rEnd.toISOString(),
    duration_minutes: duration as 60 | 90,
    status: "pending",
    price,
    notes,
    created_by_user_id: created_by_user_id || "user-reception",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  
  db.reservations.push(newRes);
  saveDB(db);
  res.status(201).json(newRes);
});

app.patch("/api/v1/reservations/:id/status", (req, res) => {
  const { status } = req.body;
  const db = getDB();
  const index = db.reservations.findIndex(r => r.id === req.params.id);
  if (index === -1) return res.status(404).json({ message: "Reserva no encontrada" });
  
  const oldStatus = db.reservations[index].status;
  db.reservations[index].status = status;
  db.reservations[index].updated_at = new Date().toISOString();
  
  // Lógica: Si pasa a in_progress o finished, y requiere abrir cuenta asociada automáticamente
  if ((status === "in_progress" || status === "finished") && oldStatus === "pending" || oldStatus === "confirmed") {
    // Verificar si ya tiene cuenta
    const hasAccount = db.accounts.some(a => a.reservation_id === req.params.id);
    if (!hasAccount) {
      const reservation = db.reservations[index];
      const customer = db.customers.find(c => c.id === reservation.customer_id);
      const court = db.courts.find(c => c.id === reservation.court_id);
      
      const accId = `acc-${Date.now()}`;
      const descriptionLine = `Servicio ${court?.name || 'Cancha'} (${reservation.duration_minutes} min)`;
      
      // Añadir la primera línea de la cuenta (el servicio de la cancha)
      const courtLine: AccountLine = {
        id: `line-${Date.now()}`,
        account_id: accId,
        line_type: "court_service",
        description: descriptionLine,
        quantity: 1,
        unit_price: reservation.price,
        estimated_unit_cost: 0,
        total: reservation.price,
        created_by_user_id: reservation.created_by_user_id,
        created_at: new Date().toISOString()
      };
      
      const newAcc: Account = {
        id: accId,
        club_id: "club-1",
        reservation_id: reservation.id,
        customer_id: reservation.customer_id,
        court_id: reservation.court_id,
        visible_name: `${court?.name || 'Cancha'} - ${customer?.name || 'Invitado'}`,
        status: "open",
        subtotal: reservation.price,
        discount_total: 0,
        total: reservation.price,
        paid_total: 0,
        balance_due: reservation.price,
        opened_by_user_id: reservation.created_by_user_id,
        opened_at: new Date().toISOString(),
        lines: [courtLine],
        participants: []
      };
      db.accounts.push(newAcc);
    }
  }
  
  saveDB(db);
  res.json(db.reservations[index]);
});

// 4. CLIENTES
app.get("/api/v1/customers", (req, res) => {
  const db = getDB();
  const query = (req.query.q || "").toString().toLowerCase();
  
  if (query) {
    const list = db.customers.filter(c => 
      c.name.toLowerCase().includes(query) || 
      c.phone.includes(query) || 
      (c.document_number && c.document_number.includes(query))
    );
    return res.json(list);
  }
  
  res.json(db.customers);
});

app.post("/api/v1/customers", (req, res) => {
  const db = getDB();
  const { name, phone, email, document_number, notes } = req.body;
  
  if (!name || !phone) {
    return res.status(400).json({ message: "Nombre y teléfono son campos operativos obligatorios" });
  }
  
  // Validar si ya existe el teléfono
  const exists = db.customers.find(c => c.phone === phone);
  if (exists) {
    return res.status(400).json({ message: `Ya existe un cliente con el teléfono ${phone}: ${exists.name}` });
  }
  
  const newCustomer: Customer = {
    id: `cust-${Date.now()}`,
    club_id: "club-1",
    name,
    phone,
    email,
    document_number,
    notes,
    is_active: true,
    created_at: new Date().toISOString()
  };
  
  db.customers.push(newCustomer);
  saveDB(db);
  res.status(201).json(newCustomer);
});

// 5. CUENTAS ABIERTAS (POS TERMINAL)
app.get("/api/v1/accounts", (req, res) => {
  const db = getDB();
  res.json(db.accounts);
});

app.post("/api/v1/accounts", (req, res) => {
  const db = getDB();
  const { opened_by_user_id, visible_name, customer_id, court_id, reservation_id } = req.body;
  
  if (!visible_name) {
    return res.status(400).json({ message: "El campo Nombre Visible de la cuenta es requerido." });
  }
  
  const newAcc: Account = {
    id: `acc-${Date.now()}`,
    club_id: "club-1",
    reservation_id: reservation_id || null,
    customer_id: customer_id || null,
    court_id: court_id || null,
    visible_name,
    status: "open",
    subtotal: 0,
    discount_total: 0,
    total: 0,
    paid_total: 0,
    balance_due: 0,
    opened_by_user_id: opened_by_user_id || "user-bar",
    opened_at: new Date().toISOString(),
    lines: [],
    participants: []
  };
  
  db.accounts.push(newAcc);
  saveDB(db);
  res.status(201).json(newAcc);
});

// LÍNEAS DE CUENTA
app.post("/api/v1/accounts/:id/lines", (req, res) => {
  const { product_id, line_type, description, quantity, unit_price, created_by_user_id } = req.body;
  const db = getDB();
  const index = db.accounts.findIndex(a => a.id === req.params.id);
  if (index === -1) return res.status(404).json({ message: "Cuenta no encontrada" });
  
  const account = db.accounts[index];
  if (account.status === "closed" || account.status === "cancelled") {
    return res.status(400).json({ message: "No se puede modificar las líneas de una cuenta cerrada o anulada." });
  }

  let finalCost = 0;
  if (product_id) {
    const product = db.products.find(p => p.id === product_id);
    if (product) finalCost = product.estimated_cost;
  }
  
  const itemTotal = Number(quantity) * Number(unit_price);
  const newLine: AccountLine = {
    id: `line-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    account_id: account.id,
    product_id: product_id || null,
    line_type,
    description,
    quantity: Number(quantity),
    unit_price: Number(unit_price),
    estimated_unit_cost: finalCost,
    total: itemTotal,
    created_by_user_id: created_by_user_id || "user-reception",
    created_at: new Date().toISOString()
  };
  
  account.lines.push(newLine);
  
  // Recalcular Totales
  const subtotal = account.lines.reduce((sum, l) => sum + l.total, 0);
  account.subtotal = subtotal;
  account.total = subtotal - account.discount_total;
  account.balance_due = account.total - account.paid_total;
  
  // Limpiar división asimétrica anterior si se añaden consumos nuevos
  if (account.participants.length > 0) {
    account.participants = [];
    account.status = "open";
  }
  
  saveDB(db);
  res.status(201).json(account);
});

// ELIMINAR LÍNEA ANTES DE CERRAR
app.delete("/api/v1/accounts/:id/lines/:lineId", (req, res) => {
  const db = getDB();
  const accIndex = db.accounts.findIndex(a => a.id === req.params.id);
  if (accIndex === -1) return res.status(404).json({ message: "Cuenta no encontrada" });
  
  const account = db.accounts[accIndex];
  if (account.status === "closed" || account.status === "cancelled") {
    return res.status(400).json({ message: "No se permiten cambios de consumos en cuentas cerradas." });
  }
  
  const origLength = account.lines.length;
  account.lines = account.lines.filter(l => l.id !== req.params.lineId);
  if (account.lines.length === origLength) {
    return res.status(404).json({ message: "Línea de cuenta no encontrada." });
  }
  
  // Recalcular Totales
  const subtotal = account.lines.reduce((sum, l) => sum + l.total, 0);
  account.subtotal = subtotal;
  account.total = subtotal - account.discount_total;
  account.balance_due = account.total - account.paid_total;
  
  // Limpiar partición temporal anterior
  if (account.participants.length > 0) {
    account.participants = [];
    account.status = "open";
  }
  
  saveDB(db);
  res.json(account);
});

// DIVISION SIMPLE DE CUENTAS EN PARTES IGUALES
app.post("/api/v1/accounts/:id/split", (req, res) => {
  const { participants_count, names } = req.body; // names es array, ej: ["Cdor 1", "Cdor 2"]
  const db = getDB();
  const index = db.accounts.findIndex(a => a.id === req.params.id);
  if (index === -1) return res.status(404).json({ message: "Cuenta no encontrada" });
  
  const account = db.accounts[index];
  if (account.status === "closed" || account.status === "cancelled") {
    return res.status(400).json({ message: "No es posible dividir una cuenta no activa o cerrada." });
  }
  
  const count = Number(participants_count);
  if (count <= 1) {
    return res.status(400).json({ message: "La cantidad de partes a dividir debe ser de al menos 2." });
  }
  
  const individualAmtUnrounded = account.total / count;
  // Redondeo controlado a unidades (sin centavos de peso)
  const individualAmt = Math.round(individualAmtUnrounded);
  
  account.participants = [];
  
  for (let i = 0; i < count; i++) {
    // Ajustar diferencia de redondeo en el último participante
    let assigned = individualAmt;
    if (i === count - 1) {
      const sumAssignExceptLast = individualAmt * (count - 1);
      assigned = account.total - sumAssignExceptLast;
    }
    
    account.participants.push({
      id: `part-${Date.now()}-${i}`,
      account_id: account.id,
      name: names[i] || `Jugador ${i + 1}`,
      assigned_amount: assigned,
      paid_amount: 0,
      balance_due: assigned
    });
  }
  
  account.status = "collecting";
  saveDB(db);
  res.json(account);
});

// REGISTRO DE PAGOS (CON CAJA ACTIVA REQUERIDA)
app.post("/api/v1/accounts/:id/payments", (req, res) => {
  const { amount, payment_method, reference, participant_id, received_by_user_id, notes } = req.body;
  const db = getDB();
  
  const cashShift = db.cash_shifts.find(s => s.status === "open");
  if (!cashShift) {
    return res.status(400).json({ message: "Es mandatorio abrir primero un turno de caja para procesar pagos corporativos." });
  }
  
  const accIndex = db.accounts.findIndex(a => a.id === req.params.id);
  if (accIndex === -1) return res.status(404).json({ message: "Cuenta no encontrada" });
  
  const account = db.accounts[accIndex];
  const pAmt = Number(amount);
  
  if (pAmt <= 0) {
    return res.status(400).json({ message: "El valor del abono debe ser mayor a cero." });
  }
  
  if (pAmt > account.balance_due + 0.5) { // Tolerancia redondeo decimales
    return res.status(400).json({ message: `No se permite abonos superiores al balance debido ($${account.balance_due}).` });
  }
  
  // Crear Pago
  const paymentId = `pay-${Date.now()}`;
  const newPayment: Payment = {
    id: paymentId,
    club_id: "club-1",
    account_id: account.id,
    participant_id: participant_id || null,
    cash_shift_id: cashShift.id,
    received_by_user_id: received_by_user_id || "user-reception",
    amount: pAmt,
    payment_method,
    reference,
    received_at: new Date().toISOString(),
    notes
  };
  
  db.payments.push(newPayment);
  
  // Actualizar totales de cuenta
  account.paid_total = Number((account.paid_total + pAmt).toFixed(2));
  account.balance_due = Number((account.total - account.paid_total).toFixed(2));
  
  if (account.balance_due <= 1) { // Menos de 1 COP se toma como pagado por redondeo
    account.status = "paid";
    account.balance_due = 0;
  }
  
  // Si fue pago por participante
  if (participant_id) {
    const partIndex = account.participants.findIndex(p => p.id === participant_id);
    if (partIndex !== -1) {
      const p = account.participants[partIndex];
      p.paid_amount = Number((p.paid_amount + pAmt).toFixed(2));
      p.balance_due = Number((p.assigned_amount - p.paid_amount).toFixed(2));
      if (p.balance_due <= 1) p.balance_due = 0;
    }
  }
  
  // Actualizar el acumulado esperado del turno de caja
  if (payment_method === "cash") {
    cashShift.expected_cash_amount += pAmt;
  }
  
  saveDB(db);
  res.status(201).json(account);
});

// CIERRE DE CUENTAS (DESCUENTO DIFERIDO DE INVENTARIO) CON VALIDACIÓN DE STOCK
app.post("/api/v1/accounts/:id/close", (req, res) => {
  const { closed_by_user_id } = req.body;
  const db = getDB();
  const index = db.accounts.findIndex(a => a.id === req.params.id);
  if (index === -1) return res.status(404).json({ message: "Cuenta no encontrada" });
  
  const account = db.accounts[index];
  
  // 1. Validar que la caja por turno esté abierta
  const hasActiveShift = db.cash_shifts.some(s => s.status === "open");
  if (!hasActiveShift) {
    return res.status(400).json({ message: "No se puede cerrar la cuenta si no hay un turno de caja abierto." });
  }

  // 2. Validar que la cuenta no esté cerrada ni anulada
  if (account.status === "closed" || account.status === "cancelled") {
    return res.status(400).json({ message: "La cuenta ya se encuentra cerrada o anulada." });
  }

  // 3. Validar saldo pendiente
  if (account.balance_due > 0) {
    return res.status(400).json({ message: `No se permite cerrar una cuenta con saldo pendiente de cobros ($${account.balance_due} COP).` });
  }

  // 4. Agrupar cantidades por producto que manejan stock (tracks_inventory = true)
  const productQuantities: Record<string, number> = {};
  account.lines.forEach(line => {
    if (line.product_id) {
      const prod = db.products.find(p => p.id === line.product_id);
      if (prod && prod.tracks_inventory) {
        if (!productQuantities[line.product_id]) {
          productQuantities[line.product_id] = 0;
        }
        productQuantities[line.product_id] += line.quantity;
      }
    }
  });

  // 5. Validar stock suficiente antes de aplicar cualquier descuento
  const insufficientStockItems: string[] = [];
  Object.entries(productQuantities).forEach(([productId, requiredQty]) => {
    const prod = db.products.find(p => p.id === productId);
    const stockItem = db.inventory_stocks.find(s => s.product_id === productId);
    const availableQty = stockItem ? stockItem.quantity_on_hand : 0;
    if (availableQty < requiredQty) {
      insufficientStockItems.push(`${prod ? prod.name : "Producto ID " + productId} (Disponible: ${availableQty}, Requerido: ${requiredQty})`);
    }
  });

  if (insufficientStockItems.length > 0) {
    return res.status(400).json({ 
      message: `No se puede cerrar la cuenta por stock insuficiente. Por favor ajuste el inventario antes de cerrar: ${insufficientStockItems.join(", ")}.`
    });
  }

  // 6. Si hay stock suficiente, descontar inventario y crear movimientos sale_exit
  Object.entries(productQuantities).forEach(([productId, requiredQty]) => {
    const stockItem = db.inventory_stocks.find(s => s.product_id === productId);
    const prod = db.products.find(p => p.id === productId);
    if (stockItem) {
      stockItem.quantity_on_hand -= requiredQty;
      stockItem.updated_at = new Date().toISOString();

      // Registrar movimiento de salida por venta
      const movement: InventoryMovement = {
        id: `mv-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        club_id: "club-1",
        product_id: productId,
        movement_type: "sale_exit",
        quantity: -requiredQty,
        unit_cost: prod ? prod.estimated_cost : 0,
        account_id: account.id,
        created_by_user_id: closed_by_user_id || "user-reception",
        created_at: new Date().toISOString()
      };
      db.inventory_movements.push(movement);
    }
  });

  account.status = "closed";
  account.closed_by_user_id = closed_by_user_id || "user-reception";
  account.closed_at = new Date().toISOString();

  // 7. Generar el recibo digital de la venta
  const receiptNum = `RC-${1100 + db.receipts.length}`;
  const newReceipt: Receipt = {
    id: `rcpt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    club_id: "club-1",
    account_id: account.id,
    receipt_number: receiptNum,
    receipt_type: "digital",
    generated_by_user_id: closed_by_user_id || "user-reception",
    generated_at: new Date().toISOString(),
    print_count: 0,
    status: "active"
  };
  db.receipts.push(newReceipt);

  // Si tiene reserva asociada, marcarla como terminada (finished)
  if (account.reservation_id) {
    const resIndex = db.reservations.findIndex(r => r.id === account.reservation_id);
    if (resIndex !== -1) {
      db.reservations[resIndex].status = "finished";
      db.reservations[resIndex].updated_at = new Date().toISOString();
    }
  }

  saveDB(db);
  res.json({ account, receipt: newReceipt });
});

// ANULAR CUENTA (ADMINS ÚNICAMENTE) CON REVERSIÓN DE INVENTARIO Y CANCELACIÓN DE RECIBO
app.post("/api/v1/accounts/:id/cancel", (req, res) => {
  const { cancellation_reason, closed_by_user_id } = req.body;
  const db = getDB();
  const index = db.accounts.findIndex(a => a.id === req.params.id);
  if (index === -1) return res.status(404).json({ message: "Cuenta no encontrada" });
  
  if (!cancellation_reason) {
    return res.status(400).json({ message: "Mándatorio justificar con un motivo la anulación de la cuenta." });
  }
  
  const account = db.accounts[index];
  const oldStatus = account.status;

  if (oldStatus === "cancelled") {
    return res.status(400).json({ message: "La cuenta ya se encuentra anulada." });
  }
  
  account.status = "cancelled";
  account.cancellation_reason = cancellation_reason;
  account.closed_by_user_id = closed_by_user_id || "user-admin";
  account.closed_at = new Date().toISOString();
  
  // Reversar inventario si la cuenta ya estaba cerrada
  if (oldStatus === "closed") {
    const activeMovements = db.inventory_movements.filter(mv => mv.account_id === account.id && mv.movement_type === "sale_exit");
    
    activeMovements.forEach(mv => {
      const stockItem = db.inventory_stocks.find(s => s.product_id === mv.product_id);
      if (stockItem) {
        stockItem.quantity_on_hand += Math.abs(mv.quantity);
        stockItem.updated_at = new Date().toISOString();
      }
      
      // Movimiento compensatorio de reversión (cancellation_reversal)
      db.inventory_movements.push({
        id: `mv-rev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        club_id: "club-1",
        product_id: mv.product_id,
        movement_type: "cancellation_reversal",
        quantity: Math.abs(mv.quantity),
        reason: `Reversión por anulación: ${cancellation_reason}`,
        created_by_user_id: closed_by_user_id || "user-admin",
        created_at: new Date().toISOString()
      });
    });

    // Cancelar recibo asociado
    const rcpt = db.receipts.find(r => r.account_id === account.id);
    if (rcpt) {
      rcpt.status = "cancelled";
    }
  }
  
  // Liberar reserva si está amarrada
  if (account.reservation_id) {
    const resIndex = db.reservations.findIndex(r => r.id === account.reservation_id);
    if (resIndex !== -1) {
      db.reservations[resIndex].status = "cancelled";
    }
  }
  
  saveDB(db);
  res.json(account);
});

// VALIDACIÓN DE INVENTARIO Y DE RECIBOS DIGITALES/IMPRESOS (FASE 3)
app.get("/api/v1/accounts/:id/inventory-validation", (req, res) => {
  const { id } = req.params;
  const db = getDB();
  const account = db.accounts.find(a => a.id === id);
  if (!account) return res.status(404).json({ message: "Cuenta no encontrada" });

  const errors: string[] = [];
  const missing_items: any[] = [];
  const productQuantities: Record<string, number> = {};

  account.lines.forEach(line => {
    if (line.product_id) {
      const prod = db.products.find(p => p.id === line.product_id);
      if (prod && prod.tracks_inventory) {
        if (!productQuantities[line.product_id]) {
          productQuantities[line.product_id] = 0;
        }
        productQuantities[line.product_id] += line.quantity;
      }
    }
  });

  Object.entries(productQuantities).forEach(([productId, requiredQty]) => {
    const prod = db.products.find(p => p.id === productId);
    const stockItem = db.inventory_stocks.find(s => s.product_id === productId);
    const availableQty = stockItem ? stockItem.quantity_on_hand : 0;
    if (availableQty < requiredQty) {
      missing_items.push({
        product_id: productId,
        name: prod ? prod.name : "Producto ID " + productId,
        available: availableQty,
        required: requiredQty
      });
      errors.push(`Stock insuficiente de ${prod ? prod.name : productId}. Disponible: ${availableQty}, Requerido: ${requiredQty}.`);
    }
  });

  res.json({
    can_close: errors.length === 0,
    errors,
    missing_items
  });
});

app.get("/api/v1/accounts/:id/receipt", (req, res) => {
  const { id } = req.params;
  const db = getDB();
  const account = db.accounts.find(a => a.id === id);
  if (!account) return res.status(404).json({ message: "Cuenta no encontrada" });

  let rcpt = db.receipts.find(r => r.account_id === id);
  if (!rcpt) {
    // Generar recibo dinámicamente si la cuenta ya está cerrada/pagada pero no tenía recibo asociado
    rcpt = {
      id: `rcpt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      club_id: "club-1",
      account_id: account.id,
      receipt_number: `RC-${1100 + db.receipts.length}`,
      receipt_type: "digital",
      generated_by_user_id: account.closed_by_user_id || "user-reception",
      generated_at: account.closed_at || new Date().toISOString(),
      print_count: 0,
      status: account.status === "cancelled" ? "cancelled" : "active"
    };
    db.receipts.push(rcpt);
    saveDB(db);
  }
  res.json(rcpt);
});

app.get("/api/v1/receipts/:id/print-view", (req, res) => {
  const { id } = req.params;
  const db = getDB();
  const receipt = db.receipts.find(r => r.id === id);
  if (!receipt) return res.status(404).json({ message: "Recibo no encontrado" });

  const account = db.accounts.find(a => a.id === receipt.account_id);
  res.json({
    receipt,
    account,
    club: db.club
  });
});

app.post("/api/v1/receipts/:id/mark-printed", (req, res) => {
  const { id } = req.params;
  const db = getDB();
  const rcptIndex = db.receipts.findIndex(r => r.id === id);
  if (rcptIndex === -1) return res.status(404).json({ message: "Recibo no encontrado" });

  db.receipts[rcptIndex].print_count += 1;
  db.receipts[rcptIndex].printed_at = new Date().toISOString();
  db.receipts[rcptIndex].receipt_type = "printed";

  saveDB(db);
  res.json(db.receipts[rcptIndex]);
});

// 6. CAJA POR TURNO (CASH CONTROL)
app.get("/api/v1/cash/shifts/active", (req, res) => {
  const db = getDB();
  const activeShift = db.cash_shifts.find(s => s.status === "open");
  if (!activeShift) {
    return res.status(200).json(null);
  }
  res.json(activeShift);
});

app.post("/api/v1/cash/shifts", (req, res) => {
  const { opening_cash_amount, opened_by_user_id } = req.body;
  const db = getDB();
  
  const alreadyOpen = db.cash_shifts.some(s => s.status === "open");
  if (alreadyOpen) {
    return res.status(400).json({ message: "Ya existe un turno de caja abierto en funcionamiento." });
  }
  
  const newShift: CashShift = {
    id: `shift-${Date.now()}`,
    club_id: "club-1",
    opened_by_user_id: opened_by_user_id || "user-reception",
    opened_at: new Date().toISOString(),
    opening_cash_amount: Number(opening_cash_amount),
    expected_cash_amount: Number(opening_cash_amount),
    status: "open"
  };
  
  db.cash_shifts.push(newShift);
  saveDB(db);
  res.status(201).json(newShift);
});

app.post("/api/v1/cash/shifts/active/close", (req, res) => {
  const { counted_cash_amount, closed_by_user_id, notes } = req.body;
  const db = getDB();
  
  const shiftIndex = db.cash_shifts.findIndex(s => s.status === "open");
  if (shiftIndex === -1) {
    return res.status(404).json({ message: "No se encontró ningún turno abierto activo para cerrar." });
  }
  
  const shift = db.cash_shifts[shiftIndex];
  const counted = Number(counted_cash_amount);
  const difference = counted - shift.expected_cash_amount;
  
  shift.status = "closed";
  shift.closed_by_user_id = closed_by_user_id || "user-reception";
  shift.closed_at = new Date().toISOString();
  shift.counted_cash_amount = counted;
  shift.cash_difference = difference;
  shift.notes = notes;
  
  saveDB(db);
  res.json(shift);
});

// 7. INVENTARIO BÁSICO (AMPLIADO FASE 3)
app.get("/api/v1/inventory/stocks", (req, res) => {
  const db = getDB();
  const richStocks = db.inventory_stocks.map(st => {
    const prod = db.products.find(p => p.id === st.product_id);
    return {
      ...st,
      product_name: prod ? prod.name : "Producto Desconocido",
      sale_price: prod ? prod.sale_price : 0,
      estimated_cost: prod ? prod.estimated_cost : 0,
      is_alcoholic: prod ? prod.is_alcoholic : false
    };
  });
  res.json(richStocks);
});

app.get("/api/v1/inventory/low-stock", (req, res) => {
  const db = getDB();
  const lowStockList = db.inventory_stocks
    .filter(st => {
      const prod = db.products.find(p => p.id === st.product_id);
      return prod && prod.tracks_inventory && st.quantity_on_hand <= st.minimum_quantity;
    })
    .map(st => {
      const prod = db.products.find(p => p.id === st.product_id);
      const cat = db.product_categories.find(c => c.id === prod?.category_id);
      return {
        product_id: st.product_id,
        product_name: prod ? prod.name : "Producto Desconocido",
        category_id: prod ? prod.category_id : null,
        category_name: cat ? cat.name : "Sin Categoría",
        quantity_on_hand: st.quantity_on_hand,
        minimum_quantity: st.minimum_quantity,
        status: st.quantity_on_hand <= 0 ? "out_of_stock" : "low_stock"
      };
    });
  res.json(lowStockList);
});

app.get("/api/v1/inventory/movements", (req, res) => {
  const db = getDB();
  const { product_id, movement_type, date_from, date_to } = req.query;
  let list = db.inventory_movements;
  
  if (product_id) {
    list = list.filter(mv => mv.product_id === product_id);
  }
  if (movement_type) {
    list = list.filter(mv => mv.movement_type === movement_type);
  }
  if (date_from) {
    list = list.filter(mv => {
      return new Date(mv.created_at) >= new Date(date_from as string);
    });
  }
  if (date_to) {
    list = list.filter(mv => {
      return new Date(mv.created_at) <= new Date(date_to as string);
    });
  }
  
  const sorted = [...list].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  
  const enriched = sorted.map(mv => {
    const prod = db.products.find(p => p.id === mv.product_id);
    const user = db.users.find(u => u.id === mv.created_by_user_id);
    return {
      ...mv,
      product_name: prod ? prod.name : "Producto Desconocido",
      user_name: user ? user.name : "Sistema"
    };
  });
  
  res.json(enriched);
});

app.post("/api/v1/inventory/entries", (req, res) => {
  const { product_id, quantity, unit_cost, reason, created_by_user_id } = req.body;
  const db = getDB();
  
  const qty = Number(quantity);
  if (qty <= 0) {
    return res.status(400).json({ message: "La cantidad de entrada debe ser estrictamente superior a cero." });
  }
  
  const prod = db.products.find(p => p.id === product_id);
  if (!prod) {
    return res.status(404).json({ message: "El producto seleccionado no existe en el catálogo." });
  }
  if (!prod.tracks_inventory) {
    return res.status(400).json({ message: "Este producto no está configurado para controlar stock en tiempo real." });
  }
  
  let stockItem = db.inventory_stocks.find(s => s.product_id === product_id);
  if (!stockItem) {
    stockItem = {
      id: `st-${Date.now()}`,
      club_id: "club-1",
      product_id,
      quantity_on_hand: 0,
      minimum_quantity: 5,
      updated_at: new Date().toISOString()
    };
    db.inventory_stocks.push(stockItem);
  }
  
  stockItem.quantity_on_hand += qty;
  stockItem.updated_at = new Date().toISOString();
  
  const movement: InventoryMovement = {
    id: `mv-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    club_id: "club-1",
    product_id,
    movement_type: "purchase_entry",
    quantity: qty,
    unit_cost: unit_cost ? Number(unit_cost) : (prod.estimated_cost || 0),
    reason: reason || "Entrada manual por compra de stock",
    created_by_user_id: created_by_user_id || "user-admin",
    created_at: new Date().toISOString()
  };
  
  db.inventory_movements.push(movement);
  saveDB(db);
  
  res.status(201).json({ stock: stockItem, movement });
});

app.post("/api/v1/inventory/adjustments", (req, res) => {
  const { product_id, quantity, adjustment_type, reason, created_by_user_id } = req.body;
  const db = getDB();
  
  const qty = Number(quantity);
  if (qty <= 0) {
    return res.status(400).json({ message: "La cantidad a ajustar debe ser mayor que cero." });
  }
  if (!reason || !reason.trim()) {
    return res.status(400).json({ message: "El motivo de la justificación de auditoría es mándatorio para ajustes manuales." });
  }
  
  const prod = db.products.find(p => p.id === product_id);
  if (!prod) {
    return res.status(404).json({ message: "El producto seleccionado no existe en el catálogo." });
  }
  if (!prod.tracks_inventory) {
    return res.status(400).json({ message: "Este producto no controla stock. No se le puede aplicar un ajuste manual." });
  }
  
  let stockItem = db.inventory_stocks.find(s => s.product_id === product_id);
  if (!stockItem) {
    stockItem = {
      id: `st-${Date.now()}`,
      club_id: "club-1",
      product_id,
      quantity_on_hand: 0,
      minimum_quantity: 5,
      updated_at: new Date().toISOString()
    };
    db.inventory_stocks.push(stockItem);
  }
  
  const actualQtyChange = adjustment_type === "decrease" ? -qty : qty;
  
  // No permitir stock negativo por defecto
  if (adjustment_type === "decrease" && stockItem.quantity_on_hand < qty) {
    return res.status(400).json({ 
      message: `No se permite stock negativo por defecto. Stock disponible para ${prod.name}: ${stockItem.quantity_on_hand}. Resta solicitada: ${qty}.` 
    });
  }
  
  stockItem.quantity_on_hand += actualQtyChange;
  stockItem.updated_at = new Date().toISOString();
  
  const movement: InventoryMovement = {
    id: `mv-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    club_id: "club-1",
    product_id,
    movement_type: "manual_adjustment",
    quantity: actualQtyChange,
    unit_cost: prod.estimated_cost || 0,
    reason: reason,
    created_by_user_id: created_by_user_id || "user-admin",
    created_at: new Date().toISOString()
  };
  
  db.inventory_movements.push(movement);
  saveDB(db);
  
  res.status(201).json({ stock: stockItem, movement });
});

app.patch("/api/v1/inventory/stock/:product_id/minimum", (req, res) => {
  const { minimum_quantity } = req.body;
  const { product_id } = req.params;
  const db = getDB();
  
  const stockItem = db.inventory_stocks.find(s => s.product_id === product_id);
  if (!stockItem) {
    return res.status(404).json({ message: "El producto no posee ficha de inventario configurada." });
  }
  
  stockItem.minimum_quantity = Number(minimum_quantity);
  stockItem.updated_at = new Date().toISOString();
  
  saveDB(db);
  res.json(stockItem);
});

// CATEGORÍAS Y PRODUCTOS INICIALES
app.get("/api/v1/products", (req, res) => {
  const db = getDB();
  res.json(db.products);
});

app.post("/api/v1/products", (req, res) => {
  const db = getDB();
  const { name, category_id, product_type, sale_price, estimated_cost, tracks_inventory, is_alcoholic, initial_stock, minimum_quantity } = req.body;
  
  const newProd: Product = {
    id: `prod-${Date.now()}`,
    club_id: "club-1",
    category_id,
    name,
    product_type: product_type || "product",
    sale_price: Number(sale_price),
    estimated_cost: Number(estimated_cost || 0),
    tracks_inventory: !!tracks_inventory,
    is_alcoholic: !!is_alcoholic,
    is_active: true,
    created_at: new Date().toISOString()
  };
  
  db.products.push(newProd);
  
  if (newProd.tracks_inventory) {
    db.inventory_stocks.push({
      id: `st-${Date.now()}`,
      club_id: "club-1",
      product_id: newProd.id,
      quantity_on_hand: Number(initial_stock || 0),
      minimum_quantity: Number(minimum_quantity || 5),
      updated_at: new Date().toISOString()
    });
    
    if (Number(initial_stock) > 0) {
      db.inventory_movements.push({
        id: `mv-${Date.now()}`,
        club_id: "club-1",
        product_id: newProd.id,
        movement_type: "purchase_entry",
        quantity: Number(initial_stock),
        unit_cost: Number(estimated_cost || 0),
        reason: "Carga inicial de inventario nuevo producto",
        created_by_user_id: "user-admin",
        created_at: new Date().toISOString()
      });
    }
  }
  
  saveDB(db);
  res.status(201).json(newProd);
});

app.put("/api/v1/products/:id", (req, res) => {
  const db = getDB();
  const index = db.products.findIndex(p => p.id === req.params.id);
  if (index === -1) return res.status(404).json({ message: "Producto no encontrado" });
  
  db.products[index] = {
    ...db.products[index],
    name: req.body.name,
    sale_price: Number(req.body.sale_price),
    estimated_cost: Number(req.body.estimated_cost),
    is_active: req.body.is_active !== undefined ? req.body.is_active : db.products[index].is_active
  };
  
  saveDB(db);
  res.json(db.products[index]);
});

app.get("/api/v1/product-categories", (req, res) => {
  const db = getDB();
  res.json(db.product_categories);
});

// REPORTES DE INVENTARIO Y ALCOHOL AVANZADOS (FASE 3)
app.get("/api/v1/reports/alcohol-sales", (req, res) => {
  const db = getDB();
  const { cash_shift_id, date } = req.query;
  
  // Filtrar cuentas cerradas o pagadas
  let closedAccts = db.accounts.filter(a => a.status === "closed" || a.status === "paid");
  
  if (cash_shift_id) {
    const paymentsInShift = db.payments.filter(p => p.cash_shift_id === cash_shift_id);
    const shiftAccountIds = new Set(paymentsInShift.map(p => p.account_id));
    closedAccts = closedAccts.filter(a => shiftAccountIds.has(a.id));
  } else if (date) {
    const filterDateStr = date as string; // YYYY-MM-DD
    closedAccts = closedAccts.filter(a => {
      if (!a.closed_at) return false;
      return a.closed_at.startsWith(filterDateStr);
    });
  } else {
    // Hoy por defecto
    const todayStr = new Date().toISOString().split("T")[0];
    closedAccts = closedAccts.filter(a => {
      if (!a.closed_at) return false;
      return a.closed_at.startsWith(todayStr);
    });
  }
  
  let total_alcohol_sales = 0;
  let units_sold = 0;
  const productsMap: Record<string, { product_id: string, product_name: string, quantity_sold: number, total_sales: number }> = {};
  
  closedAccts.forEach(a => {
    a.lines.forEach(line => {
      if (line.product_id) {
        const prod = db.products.find(p => p.id === line.product_id);
        if (prod && prod.is_alcoholic) {
          total_alcohol_sales += line.total;
          units_sold += line.quantity;
          
          if (!productsMap[line.product_id]) {
            productsMap[line.product_id] = {
              product_id: line.product_id,
              product_name: prod.name,
              quantity_sold: 0,
              total_sales: 0
            };
          }
          productsMap[line.product_id].quantity_sold += line.quantity;
          productsMap[line.product_id].total_sales += line.total;
        }
      }
    });
  });
  
  res.json({
    total_alcohol_sales,
    units_sold,
    products: Object.values(productsMap)
  });
});

app.get("/api/v1/reports/top-products", (req, res) => {
  const db = getDB();
  const productQuantities: Record<string, { name: string, qty: number, total: number }> = {};
  
  db.accounts.forEach(a => {
    if (a.status === "closed" || a.status === "paid") {
      a.lines.forEach(l => {
        if (l.product_id) {
          if (!productQuantities[l.product_id]) {
            const p = db.products.find(prod => prod.id === l.product_id);
            productQuantities[l.product_id] = { name: p ? p.name : l.description, qty: 0, total: 0 };
          }
          productQuantities[l.product_id].qty += l.quantity;
          productQuantities[l.product_id].total += l.total;
        }
      });
    }
  });
  
  const sorted = Object.values(productQuantities)
    .sort((a,b) => b.qty - a.qty);
    
  res.json(sorted);
});

app.get("/api/v1/reports/product-margin", (req, res) => {
  const db = getDB();
  const metrics: Record<string, { product_id: string, product_name: string, quantity_sold: number, total_sales: number, estimated_cost_total: number, estimated_gross_margin: number, estimated_gross_margin_percentage: number }> = {};
  
  db.accounts.forEach(a => {
    if (a.status === "closed" || a.status === "paid") {
      a.lines.forEach(l => {
        if (l.product_id) {
          const prod = db.products.find(p => p.id === l.product_id);
          if (prod && prod.tracks_inventory) {
            if (!metrics[l.product_id]) {
              metrics[l.product_id] = {
                product_id: l.product_id,
                product_name: prod.name,
                quantity_sold: 0,
                total_sales: 0,
                estimated_cost_total: 0,
                estimated_gross_margin: 0,
                estimated_gross_margin_percentage: 0
              };
            }
            const item = metrics[l.product_id];
            item.quantity_sold += l.quantity;
            item.total_sales += l.total;
            item.estimated_cost_total += l.quantity * (prod.estimated_cost || 0);
          }
        }
      });
    }
  });
  
  const list = Object.values(metrics).map(m => {
    m.estimated_gross_margin = m.total_sales - m.estimated_cost_total;
    m.estimated_gross_margin_percentage = m.total_sales > 0 
      ? Math.round((m.estimated_gross_margin / m.total_sales) * 100)
      : 0;
    return m;
  });
  
  res.json(list);
});

// 8. REPORTES BÁSICOS (KPIs DIARIOS PARA EL DUEÑO)
app.get("/api/v1/reports/owner-dashboard", (req, res) => {
  const db = getDB();
  
  // Ventas totales del día de hoy
  const todayStart = new Date();
  todayStart.setHours(0,0,0,0);
  const todayEnd = new Date();
  todayEnd.setHours(23,59,59,999);
  
  // Pagos recibidos hoy
  const todayPayments = db.payments.filter(p => {
    const receivedAt = new Date(p.received_at);
    return receivedAt >= todayStart && receivedAt <= todayEnd;
  });
  
  const total_sales = todayPayments.reduce((sum, p) => sum + p.amount, 0);
  
  // Separar canchas y bar de pagos hoy analizando las líneas de sus cuentas vinculadas
  let court_sales = 0;
  let bar_sales = 0;
  
  todayPayments.forEach(p => {
    const acc = db.accounts.find(a => a.id === p.account_id);
    if (acc) {
      // Proporcionalidad del pago para simplificar
      const pctValue = p.amount / (acc.total || 1);
      
      acc.lines.forEach(l => {
        const lineValFraction = l.total * pctValue;
        if (l.line_type === "court_service") {
          court_sales += lineValFraction;
        } else if (l.line_type === "bar_product" || l.line_type === "store_product") {
          bar_sales += lineValFraction;
        } else {
          // Alquileres, ajustes, etc. divididos proporcionalmente
          bar_sales += lineValFraction;
        }
      });
    }
  });

  court_sales = Math.round(court_sales);
  bar_sales = Math.round(bar_sales);
  
  // Cuentas del día
  const todayAccounts = db.accounts.filter(a => {
    const openedAt = new Date(a.opened_at);
    return openedAt >= todayStart && openedAt <= todayEnd;
  });
  
  const open_accounts_count = todayAccounts.filter(a => a.status === "open" || a.status === "collecting").length;
  const closed_accounts_count = todayAccounts.filter(a => a.status === "closed" || a.status === "paid").length;
  
  // Reservas del día
  const todayReservations = db.reservations.filter(r => {
    const start = new Date(r.start_time);
    return start >= todayStart && start <= todayEnd;
  });
  
  const reservations_today = todayReservations.filter(r => r.status !== "cancelled").length;
  
  // Porcentaje de ocupación
  // Asumiendo horario de 06:00 a 23:00 = 17 horas disponibles por cancha
  // 4 canchas = 68 horas totales disponibles del club por día
  const total_hours_available = db.courts.filter(c => c.status === "active").length * 17;
  
  const activeReservations = todayReservations.filter(r => r.status === "confirmed" || r.status === "in_progress" || r.status === "finished");
  const total_minutes_sold = activeReservations.reduce((sum, r) => sum + r.duration_minutes, 0);
  const total_hours_sold = total_minutes_sold / 60;
  
  const occupancy_percentage = total_hours_available > 0 
    ? Math.round((total_hours_sold / total_hours_available) * 100) 
    : 0;
    
  // Productos más vendidos
  const productQuantities: Record<string, { name: string, qty: number, total: number }> = {};
  
  // Recorrer todas las cuentas cerradas del día
  db.accounts.forEach(a => {
    const openedAt = new Date(a.opened_at);
    if (openedAt >= todayStart && openedAt <= todayEnd && (a.status === "closed" || a.status === "paid")) {
      a.lines.forEach(l => {
        if (l.product_id) {
          if (!productQuantities[l.product_id]) {
            productQuantities[l.product_id] = { name: l.description, qty: 0, total: 0 };
          }
          productQuantities[l.product_id].qty += l.quantity;
          productQuantities[l.product_id].total += l.total;
        }
      });
    }
  });
  
  const top_products = Object.values(productQuantities)
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);
  
  res.json({
    total_sales,
    court_sales,
    bar_sales,
    open_accounts_count,
    closed_accounts_count,
    reservations_today,
    occupancy_percentage,
    top_products
  });
});

// -------------------------------------------------------------
// VITE MIDDLEWARE SETUP PARA DESARROLLO Y PRODUCCIÓN
// -------------------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Club OS backend de simulación activo en el puerto ${PORT}`);
  });
}

startServer();
