# Arquitectura Técnica - Club OS (Fase 1 MVP)

Este documento detalla el diseño de arquitectura y la especificación técnica para la Fase 1 del MVP de **Club OS**, el sistema operativo interno para clubes deportivos y administración de POS/reservas.

---

## 1. Arquitectura Técnica Recomendada

Para un SaaS multi-club en el futuro, pero operado inicialmente como mono-sede interna, se propone una **arquitectura desacoplada de 3 capas** con alta cohesión y bajo acoplamiento:

```
[  Capa de Presentación  ]  -->  React (TS) + Tailwind CSS (Mobile-First / POS Tablet)
            | (HTTPS / REST API)
[    Capa de Aplicación  ]  -->  FastAPI (Python) o Express (TS) (Controladores, Servicios, Auth JWT)
            | (SQLAlchemy / ORM)
[     Capa de Datos      ]  -->  PostgreSQL (Relacional con soporte ACID para cuentas y caja)
```

### Justificación de Tecnología en Producción:
* **FastAPI + PostgreSQL**: FastAPI ofrece alto rendimiento asíncrono, documentación automática con OpenAPI/Swagger, y tipado estricto con Pydantic coincidente con los tipos de TypeScript. PostgreSQL garantiza transacciones ACID necesarias para divisiones de cuentas (minimiza condiciones de carrera en pagos) e inventario.
* **Integración del Entorno de Desarrollo local**: Para el entorno de previsualización web interactivo continuo de AI Studio, implementamos un backend **Full-Stack Express (TypeScript) con persistencia relacional/JSON semi-relacional** que simula exactamente la lógica y endpoints del diseño final en Python, permitiendo al usuario operar el club 100% en vivo desde el iframe.

---

## 2. Estructura de Carpetas

### Backend (SaaS Multi-Club Ready en FastAPI)
```
backend/
├── app/
│   ├── core/
│   │   ├── config.py         # Configuración del entorno
│   │   ├── security.py       # Utilidades de hashing y JWT
│   │   └── database.py       # Conexión SQLAlchemy y Sesión DB
│   ├── models/               # Clases SQLAlchemy ORM
│   │   ├── base.py
│   │   ├── club.py
│   │   ├── user.py
│   │   ├── reservation.py
│   │   ├── account.py
│   │   ├── inventory.py
│   │   └── cash_shift.py
│   ├── schemas/              # Validaciones y DTOs con Pydantic
│   │   ├── user.py
│   │   ├── reservation.py
│   │   ├── account.py
│   │   └── cash_shift.py
│   ├── api/                  # Controladores REST por versiones
│   │   └── v1/
│   │       ├── auth.py
│   │       ├── clubs.py
│   │       ├── courts.py
│   │       ├── reservations.py
│   │       ├── accounts.py
│   │       ├── inventory.py
│   │       ├── cash.py
│   │       └── reports.py
│   ├── services/             # Lógica de negocio (Cuentas, Descuento Inventario, Turnos)
│   │   ├── reservation_service.py
│   │   ├── account_service.py
│   │   └── inventory_service.py
│   └── main.py               # Punto de entrada FastAPI
├── tests/                    # Pruebas unitarias y de integración
├── alembic.ini               # Configuración de migraciones
└── requirements.txt
```

### Frontend (React + TypeScript con Tailwind)
```
src/
├── components/               # Componentes UI reutilizables
│   ├── ui/                   # Botones, selectores, inputs pulidos
│   ├── CalendarView.tsx      # Calendario interactivo de reservas
│   ├── PosTerminal.tsx       # Interfaz de bar/caja
│   └── ReceiptModal.tsx      # Previsualización del recibo digital PDF
├── contexts/                 # Contextos globales de estado
│   ├── AuthContext.tsx       # Sesión y Roles (Admin, Recepción, Bar)
│   └── ShiftContext.tsx      # Control de caja por turno abierto
├── hooks/                    # Hooks de react compartidos
├── types/                    # Definiciones TypeScript de entidades
│   └── index.ts
├── views/                    # Pantallas principales de la SPA
│   ├── Login.tsx
│   ├── Dashboard.tsx
│   ├── Reservations.tsx
│   ├── Accounts.tsx
│   ├── Inventory.tsx
│   ├── CashShift.tsx
│   ├── Reports.tsx
│   └── AdminSettings.tsx
├── App.tsx                   # Ruteo y organización estructural
├── index.css                 # Importación Tailwind
└── main.tsx                  # Punto de entrada
```

---

## 3. Modelo Entidad-Relación Textual (Relacional ACID)

Toda entidad posee `club_id` para garantizar el aislamiento multi-club en el futuro.

1. **Club (`clubs`):**
   * Llave primaria: `id` (UUID)
   * Atributos: `name`, `tax_id`, `city`, `address`, `phone`, `email`, `is_active`, `created_at`

2. **User (`users`):**
   * Llave primaria: `id` (UUID)
   * Llaves foráneas: `club_id` -> `clubs(id)`
   * Atributos: `name`, `email`, `password_hash`, `role` (ENUM: admin, reception, bar), `is_active`, `created_at`

3. **Court (`courts`):**
   * Llave primaria: `id` (UUID)
   * Llaves foráneas: `club_id` -> `clubs(id)`
   * Atributos: `name`, `sport_type` (pádel, etc.), `status` (active, inactive, maintenance), `base_price_60`, `base_price_90`

4. **BusinessHour (`business_hours`):**
   * Llave primaria: `id` (UUID)
   * Llaves foráneas: `club_id` -> `clubs(id)`
   * Atributos: `day_of_week` (0-6), `opens_at` (TIME), `closes_at` (TIME), `is_closed` (BOOLEAN)

5. **Customer (`customers`):**
   * Llave primaria: `id` (UUID)
   * Llaves foráneas: `club_id` -> `clubs(id)`
   * Atributos: `name`, `phone` (UK/Identificador operativo), `email` (null), `document_number`, `notes`, `is_active`, `created_at`

6. **Reservation (`reservations`):**
   * Llave primaria: `id` (UUID)
   * Llaves foráneas: `club_id` -> `clubs(id)`, `court_id` -> `courts(id)`, `customer_id` -> `customers(id)`, `created_by_user_id` -> `users(id)`
   * Atributos: `start_time` (TIMESTAMP), `end_time` (TIMESTAMP), `duration_minutes` (60 o 90), `price` (DECIMAL), `status` (pending, confirmed, in_progress, finished, cancelled, no_show), `notes`, `created_at`, `updated_at`

7. **Account (`accounts`):**
   * Llave primaria: `id` (UUID)
   * Llaves foráneas: `club_id` -> `clubs(id)`, `reservation_id` -> `reservations(id)` (nullable), `customer_id` -> `customers(id)` (nullable), `court_id` -> `courts(id)` (nullable), `opened_by_user_id` -> `users(id)`, `closed_by_user_id` -> `users(id)` (nullable)
   * Atributos: `visible_name`, `status` (open, collecting, paid, closed, cancelled), `subtotal`, `discount_total`, `total`, `paid_total`, `balance_due`, `opened_at`, `closed_at`, `cancellation_reason` (nullable)

8. **AccountLine (`account_lines`):**
   * Llave primaria: `id` (UUID)
   * Llaves foráneas: `account_id` -> `accounts(id)`, `product_id` -> `products(id)` (nullable), `created_by_user_id` -> `users(id)`
   * Atributos: `line_type` (court_service, bar_product, store_product, rental, discount, adjustment), `description`, `quantity`, `unit_price`, `estimated_unit_cost`, `total`, `created_at`

9. **ProductCategory (`product_categories`):**
   * Llave primaria: `id` (UUID)
   * Llaves foráneas: `club_id` -> `clubs(id)`
   * Atributos: `name`, `slug`

10. **Product (`products`):**
    * Llave primaria: `id` (UUID)
    * Llaves foráneas: `club_id` -> `clubs(id)`, `category_id` -> `product_categories(id)`
    * Atributos: `name`, `product_type` (product, service, rental), `sale_price`, `estimated_cost`, `tracks_inventory` (BOOLEAN), `is_alcoholic` (BOOLEAN), `is_active` (BOOLEAN), `created_at`

11. **AccountParticipant (`account_participants`):**
    * Llave primaria: `id` (UUID)
    * Llaves foráneas: `account_id` -> `accounts(id)`, `customer_id` -> `customers(id)` (nullable)
    * Atributos: `name`, `assigned_amount`, `paid_amount`, `balance_due`

12. **Payment (`payments`):**
    * Llave primaria: `id` (UUID)
    * Llaves foráneas: `club_id` -> `clubs(id)`, `account_id` -> `accounts(id)`, `participant_id` -> `account_participants(id)` (nullable), `cash_shift_id` -> `cash_shifts(id)`, `received_by_user_id` -> `users(id)`
    * Atributos: `amount`, `payment_method` (cash, nequi, bank_transfer, debit_card, credit_card, other), `reference`, `received_at`, `notes`

13. **CashShift (`cash_shifts`):**
    * Llave primaria: `id` (UUID)
    * Llaves foráneas: `club_id` -> `clubs(id)`, `opened_by_user_id` -> `users(id)`, `closed_by_user_id` -> `users(id)` (nullable)
    * Atributos: `opened_at`, `closed_at`, `opening_cash_amount`, `expected_cash_amount`, `counted_cash_amount` (nullable), `cash_difference` (nullable), `status` (open, closed), `notes`

14. **InventoryStock (`inventory_stocks`):**
    * Llave primaria: `id` (UUID)
    * Llaves foráneas: `club_id` -> `clubs(id)`, `product_id` -> `products(id)`
    * Atributos: `quantity_on_hand`, `minimum_quantity`, `updated_at`

15. **InventoryMovement (`inventory_movements`):**
    * Llave primaria: `id` (UUID)
    * Llaves foráneas: `club_id` -> `clubs(id)`, `product_id` -> `products(id)`, `account_id` -> `accounts(id)` (nullable), `created_by_user_id` -> `users(id)`
    * Atributos: `movement_type` (purchase_entry, sale_exit, manual_adjustment), `quantity`, `unit_cost` (nullable), `reason` (nullable), `created_at`

---

## 4. Lista de Endpoints REST Necesarios

| Recurso | Método | Endpoint | Descripción | Rol Mínimo |
| :--- | :--- | :--- | :--- | :--- |
| **Auth** | POST | `/api/v1/auth/login` | Autenticación y generación de JWT | Público |
| | POST | `/api/v1/auth/logout` | Revocación e invalidación de token | Recepción |
| | GET | `/api/v1/auth/me` | Retornar usuario activo y permisos | Recepción |
| **Cajas** | POST | `/api/v1/cash/shifts` | Apertura de turno de caja | Recepción |
| | GET | `/api/v1/cash/shifts/active` | Obtener el turno de caja abierto actual | Recepción |
| | POST | `/api/v1/cash/shifts/active/close`| Cierre de turno, cálculo de totales | Recepción |
| **Reservas**| GET | `/api/v1/reservations` | Listar reservas del día filtradas por cancha | Recepción |
| | POST | `/api/v1/reservations` | Crear reserva (con validación de cruces) | Recepción |
| | PATCH| `/api/v1/reservations/{id}/status`| Cambiar estado (confirmar, iniciar, no show)| Recepción |
| **Clientes**| GET | `/api/v1/customers` | Buscar cliente por teléfono o nombre | Recepción |
| | POST | `/api/v1/customers` | Registro rápido de cliente | Recepción |
| **Cuentas** | GET | `/api/v1/accounts/open` | Listar cuentas abiertas (POS y Bar) | Bar |
| | POST | `/api/v1/accounts` | Abrir cuenta (vincular a reserva o manual) | Recepción |
| | POST | `/api/v1/accounts/{id}/lines`| Agregar productos o servicios | Bar |
| | POST | `/api/v1/accounts/{id}/split`| Dividir cuenta en partes iguales | Recepción |
| | POST | `/api/v1/accounts/{id}/payments`| Registrar pago parcial/total (con caja activa)| Recepción |
| | POST | `/api/v1/accounts/{id}/close`| Cerrar cuenta y descontar stock inventario| Recepción |
| | POST | `/api/v1/accounts/{id}/cancel`| Anular cuenta con justificación requerida | Admin |
| **Inventario**| GET| `/api/v1/inventory/stocks` | Listar existencias y avisos de stock mínimo| Admin |
| | POST | `/api/v1/inventory/movements`| Ajuste manual o ingreso comercial de stock | Admin |
| **Reportes**| GET | `/api/v1/reports/owner-dashboard`| KPIs diarios: ocupación, ventas bar/cancha| Admin |

---

## 5. Esquema Inicial de Base de Datos (DDL PostgreSQL)

```sql
-- Habilitar extensión UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. CLUBS
CREATE TABLE clubs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(150) NOT NULL,
    tax_id VARCHAR(50) NOT NULL,
    city VARCHAR(100) NOT NULL,
    address VARCHAR(200) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. USERS
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL CHECK (role IN ('admin', 'reception', 'bar')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. COURTS
CREATE TABLE courts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    sport_type VARCHAR(50) NOT NULL DEFAULT 'padel',
    status VARCHAR(30) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance')),
    base_price_60 DECIMAL(12, 2) NOT NULL,
    base_price_90 DECIMAL(12, 2) NOT NULL
);

-- 4. BUSINESS HOURS
CREATE TABLE business_hours (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    day_of_week INT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    opens_at TIME NOT NULL,
    closes_at TIME NOT NULL,
    is_closed BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE(club_id, day_of_week)
);

-- 5. CUSTOMERS
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    email VARCHAR(150),
    document_number VARCHAR(50),
    notes TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. RESERVATIONS
CREATE TABLE reservations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    court_id UUID NOT NULL REFERENCES courts(id),
    customer_id UUID NOT NULL REFERENCES customers(id),
    created_by_user_id UUID NOT NULL REFERENCES users(id),
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    duration_minutes INT NOT NULL CHECK (duration_minutes IN (60, 90)),
    price DECIMAL(12,2) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'in_progress', 'finished', 'cancelled', 'no_show')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. CASH SHIFTS
CREATE TABLE cash_shifts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    opened_by_user_id UUID NOT NULL REFERENCES users(id),
    closed_by_user_id UUID REFERENCES users(id),
    opened_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    closed_at TIMESTAMP WITH TIME ZONE,
    opening_cash_amount DECIMAL(12,2) NOT NULL,
    expected_cash_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    counted_cash_amount DECIMAL(12,2),
    cash_difference DECIMAL(12,2),
    status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
    notes TEXT
);

-- 8. ACCOUNTS
CREATE TABLE accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    reservation_id UUID REFERENCES reservations(id) ON DELETE SET NULL,
    customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
    court_id UUID REFERENCES courts(id) ON DELETE SET NULL,
    visible_name VARCHAR(150) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'collecting', 'paid', 'closed', 'cancelled')),
    subtotal DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    discount_total DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    total DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    paid_total DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    balance_due DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    opened_by_user_id UUID NOT NULL REFERENCES users(id),
    closed_by_user_id UUID REFERENCES users(id),
    opened_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    closed_at TIMESTAMP WITH TIME ZONE,
    cancellation_reason TEXT
);

-- 9. PRODUCT CATEGORIES
CREATE TABLE product_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL
);

-- 10. PRODUCTS
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES product_categories(id),
    name VARCHAR(150) NOT NULL,
    product_type VARCHAR(30) NOT NULL CHECK (product_type IN ('product', 'service', 'rental')),
    sale_price DECIMAL(12,2) NOT NULL,
    estimated_cost DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    tracks_inventory BOOLEAN NOT NULL DEFAULT TRUE,
    is_alcoholic BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 11. ACCOUNT LINES
CREATE TABLE account_lines (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE SET NULL,
    line_type VARCHAR(40) NOT NULL CHECK (line_type IN ('court_service', 'bar_product', 'store_product', 'rental', 'discount', 'adjustment')),
    description VARCHAR(200) NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(12,2) NOT NULL,
    estimated_unit_cost DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    total DECIMAL(12,2) NOT NULL,
    created_by_user_id UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 12. ACCOUNT PARTICIPANTS (Para división simple)
CREATE TABLE account_participants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES customers(id),
    name VARCHAR(150) NOT NULL,
    assigned_amount DECIMAL(12,2) NOT NULL,
    paid_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    balance_due DECIMAL(12,2) NOT NULL
);

-- 13. PAYMENTS
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    participant_id UUID REFERENCES account_participants(id) ON DELETE SET NULL,
    cash_shift_id UUID NOT NULL REFERENCES cash_shifts(id),
    received_by_user_id UUID NOT NULL REFERENCES users(id),
    amount DECIMAL(12,2) NOT NULL,
    payment_method VARCHAR(30) NOT NULL CHECK (payment_method IN ('cash', 'nequi', 'bank_transfer', 'debit_card', 'credit_card', 'other')),
    reference VARCHAR(150),
    received_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    notes TEXT
);

-- 14. INVENTORY STOCK
CREATE TABLE inventory_stocks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    product_id UUID UNIQUE NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity_on_hand INT NOT NULL DEFAULT 0 CHECK (quantity_on_hand >= 0),
    minimum_quantity INT NOT NULL DEFAULT 5,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 15. INVENTORY MOVEMENTS
CREATE TABLE inventory_movements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id),
    account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
    created_by_user_id UUID NOT NULL REFERENCES users(id),
    movement_type VARCHAR(40) NOT NULL CHECK (movement_type IN ('purchase_entry', 'sale_exit', 'manual_adjustment')),
    quantity INT NOT NULL, -- Positivo para entradas, Negativo para salidas
    unit_cost DECIMAL(12,2),
    reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

---

## 6. Sprints de Implementación Recomendados

* **Sprint 1 (Fundaciones y Autenticación):** db setup, roles, login/logout, config del club/canchas/horarios y creación de usuarios.
* **Sprint 2 (Reservas y Calendario):** Algoritmo de bloqueo/sobrelapamiento, duraciones estrictas (60/90m), maestro de clientes rápidos.
* **Sprint 3 (Caja y Apertura/Cierre de Turnos):** Gestión estricta de flujo de caja, control de base inicial, restrictivas de pago sin turno abierto.
* **Sprint 4 (POS, Cuentas Abiertas y División):** Interfaz táctil POS, agregación de productos a canchetas o manuales, división en partes iguales, pagos cruzados.
* **Sprint 5 (Cierre de Cuentas, Inventario y Reportes):** Descuento automático diferido tras cierre de cuenta, cálculo de KPIs para el Dashboard del dueño, recibos digitales y PDF offline.

---

## 7. Riesgos Técnicos Principales

1. **Condiciones de Carrera en Reserva de Canchas:** Dos cajeros asignando la misma cancha en la misma ventana de tiempo de forma simultánea.
   * *Mitigación:* Validación estricta con bloqueo semafórico en base de datos (`SELECT ... FOR UPDATE` en PostgreSQL) o índices de exclusión espacial transaccional.
2. **Cierre Inconsistente de Cuentas:** Modificación de líneas después de iniciado un proceso de cobro dividido o cierre con saldos residuales decimales por división asimétrica.
   * *Mitigación:* Estado temporal `collecting` que bloquea adiciones en lo que se divide y valida `balance_due = 0` bajo una transacción ACID.
3. **Descuento Negativo de Inventario:** Cerrar una cuenta con un producto sin existencias físicas ni control de stock.
   * *Mitigación:* Configurar si se bloquea o si se permite saldo negativo con alerta, operando a nivel de base de datos con un trigger de verificación.

---

## 8. Reglas de Negocio Críticas (Para Cobertura de Pruebas Automatizadas)

1. **Soli-Overlap (Reservas):** Las reservas deben rechazar solapamientos parciales o totales en la misma cancha si el estado es confirmado/en juego.
2. **Turno de Caja Único Abierto:** Solo se permite un único `cash_shift` abierto simultáneamente por `club_id`.
3. **No Cierre con Saldo Pendiente:** Una cuenta no puede pasar a `closed` si `balance_due > 0` o `paid_total < total`.
4. **Inventario Diferido:** La cantidad `quantity_on_hand` solo disminuye cuando la cuenta cambia de estado a `closed`, no en estado `open`/`collecting`. Una anulación posterior a `closed` requiere reversar stock.
