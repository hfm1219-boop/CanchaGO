export enum UserRole {
  ADMIN = "admin",
  RECEPTION = "reception",
  BAR = "bar"
}

export enum CourtStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
  MAINTENANCE = "maintenance"
}

export enum ReservationStatus {
  PENDING = "pending",
  CONFIRMED = "confirmed",
  IN_PROGRESS = "in_progress",
  FINISHED = "finished",
  CANCELLED = "cancelled",
  NO_SHOW = "no_show"
}

export enum AccountStatus {
  OPEN = "open",
  COLLECTING = "collecting",
  PAID = "paid",
  CLOSED = "closed",
  CANCELLED = "cancelled"
}

export enum PaymentMethod {
  CASH = "cash",
  NEQUI = "nequi",
  BANK_TRANSFER = "bank_transfer",
  DEBIT_CARD = "debit_card",
  CREDIT_CARD = "credit_card",
  OTHER = "other"
}

export enum LineType {
  COURT_SERVICE = "court_service",
  BAR_PRODUCT = "bar_product",
  STORE_PRODUCT = "store_product",
  RENTAL = "rental",
  DISCOUNT = "discount",
  ADJUSTMENT = "adjustment"
}

export enum ProductType {
  PRODUCT = "product",
  SERVICE = "service",
  RENTAL = "rental"
}

export enum InventoryMovementType {
  PURCHASE_ENTRY = "purchase_entry",
  SALE_EXIT = "sale_exit",
  MANUAL_ADJUSTMENT = "manual_adjustment",
  CANCELLATION_REVERSAL = "cancellation_reversal"
}

export interface Club {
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

export interface User {
  id: string;
  club_id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface Court {
  id: string;
  club_id: string;
  name: string;
  sport_type: string;
  status: CourtStatus;
  base_price_60: number;
  base_price_90: number;
}

export interface BusinessHour {
  id: string;
  club_id: string;
  day_of_week: number;
  opens_at: string;
  closes_at: string;
  is_closed: boolean;
}

export interface Customer {
  id: string;
  club_id: string;
  name: string;
  phone: string;
  email?: string;
  document_number?: string;
  notes?: string;
  is_active: boolean;
  created_at: string;
}

export interface Reservation {
  id: string;
  club_id: string;
  court_id: string;
  customer_id: string;
  start_time: string;
  end_time: string;
  duration_minutes: 60 | 90;
  status: ReservationStatus;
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

export interface AccountLine {
  id: string;
  account_id: string;
  product_id?: string | null;
  line_type: LineType;
  description: string;
  quantity: number;
  unit_price: number;
  estimated_unit_cost: number;
  total: number;
  created_by_user_id: string;
  created_at: string;
}

export interface AccountParticipant {
  id: string;
  account_id: string;
  customer_id?: string | null;
  name: string;
  assigned_amount: number;
  paid_amount: number;
  balance_due: number;
}

export interface Account {
  id: string;
  club_id: string;
  reservation_id?: string | null;
  customer_id?: string | null;
  court_id?: string | null;
  visible_name: string;
  status: AccountStatus;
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

export interface Payment {
  id: string;
  club_id: string;
  account_id: string;
  participant_id?: string | null;
  cash_shift_id: string;
  received_by_user_id: string;
  amount: number;
  payment_method: PaymentMethod;
  reference?: string;
  received_at: string;
  notes?: string;
}

export interface CashShift {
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

export interface InventoryStock {
  id: string;
  club_id: string;
  product_id: string;
  quantity_on_hand: number;
  minimum_quantity: number;
  updated_at: string;
  // Propiedades enriquecidas en API
  product_name?: string;
  sale_price?: number;
  estimated_cost?: number;
  is_alcoholic?: boolean;
}

export interface InventoryMovement {
  id: string;
  club_id: string;
  product_id: string;
  movement_type: InventoryMovementType;
  quantity: number;
  unit_cost?: number | null;
  account_id?: string | null;
  reason?: string | null;
  created_by_user_id: string;
  created_at: string;
}

export interface Receipt {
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

export interface ProductCategory {
  id: string;
  club_id: string;
  name: string;
  slug: string;
}

export interface Product {
  id: string;
  club_id: string;
  category_id: string;
  name: string;
  product_type: ProductType;
  sale_price: number;
  estimated_cost: number;
  tracks_inventory: boolean;
  is_alcoholic: boolean;
  is_active: boolean;
  created_at: string;
}

export interface OwnerDashboardData {
  total_sales: number;
  court_sales: number;
  bar_sales: number;
  open_accounts_count: number;
  closed_accounts_count: number;
  reservations_today: number;
  occupancy_percentage: number;
  top_products: Array<{ name: string, qty: number, total: number }>;
}
