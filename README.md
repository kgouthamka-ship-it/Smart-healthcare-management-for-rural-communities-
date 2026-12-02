# 🏥 Rural Smart Healthcare Management System (RSHMS)

> Comprehensive IoT & AI-enabled healthcare management platform for rural communities. Empowers Primary Health Centres (PHCs), ASHA/ANM village field workers, and specialist doctors with General EHR records (ABHA ID), Teleconsultation video connects, Chronic/NCD disease tracking, Maternal & Child care, PHC medicine inventory, and offline-first low-bandwidth field sync.

> ⚠️ **Medical Disclaimer**: This is a clinical decision-support and healthcare management system. Risk scores and automated alerts are early-warning indicators only and do **NOT** replace professional medical evaluation or diagnosis by certified healthcare practitioners.


---

## 🚀 Quick Start

For Windows PowerShell instructions and GitHub upload steps, see [SETUP.md](SETUP.md). Use the TypeScript backend (`BACKEND/src/server.ts`) and React entry point (`frontend/src/main.tsx`); legacy JavaScript files remain for reference.

### Prerequisites
- Node.js 20+
- Docker & Docker Compose (for MQTT broker)
- MongoDB Atlas account

### 1. Clone & Configure

```bash
# Edit BACKEND/.env with your MongoDB Atlas URI and JWT secret
cp BACKEND/.env.example BACKEND/.env
```

Required environment variables in `BACKEND/.env`:
```
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER/rural_maternal_health?retryWrites=true&w=majority
JWT_SECRET=your_strong_jwt_secret_here
PORT=5000
MQTT_BROKER_URL=mqtt://localhost:1883
CORS_ORIGIN=http://localhost:5173
SWAGGER_ENABLED=true
```

### 2. Start MQTT Broker (Docker)

```bash
docker-compose up mosquitto -d
```

### 3. Install & Run Backend

```bash
cd BACKEND
npm install
npm run dev
```

The backend will start on `http://localhost:5000`.  
Swagger docs: `http://localhost:5000/api-docs`

### 4. Seed the Database (Optional; disposable demo database only)

**Warning:** The seed script deletes existing documents in registered collections. Never run it against an existing or production patient database.

```bash
cd BACKEND
npm run seed
```

This seeds: 30 patients, 5 doctors, 10 healthcare workers, 5 villages, 30+ IoT devices, and thousands of realistic vital readings.

**Demo Login Credentials** (all use password `password123`):
| Role | Email |
|------|-------|
| Admin | admin@rmhms.com |
| Doctor | doctor1@rmhms.com |
| ASHA Worker | asha1@rmhms.com |
| Patient | patient1@rmhms.com |

### 5. Install & Run Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend available at `http://localhost:5173`

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      React Frontend (Vite)                      │
│   Dashboard · Patient Charts · IoT Simulator · Alert Center     │
│   Recharts Telemetry Graphs · Socket.IO Live Updates            │
└─────────────────────┬───────────────────────────────────────────┘
                      │ HTTP / WebSocket
┌─────────────────────▼───────────────────────────────────────────┐
│                   Node.js + Express Backend                     │
│  ┌──────────┐  ┌────────────┐  ┌──────────────────────────────┐ │
│  │ REST API │  │ Socket.IO  │  │ MQTT Service (mqtt.js)       │ │
│  │   JWT    │  │ Real-time  │  │ maternal/{id}/vitals         │ │
│  │   Zod    │  │  Updates   │  │ maternal/{id}/device-status  │ │
│  └──────────┘  └────────────┘  └──────────────────────────────┘ │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │            Risk Engine (rule-based scoring 0-100)           │ │
│  │       LOW (<25) · MODERATE (<50) · HIGH (<75) · CRITICAL    │ │
│  └──────────────────────────────────────────────────────────────┘ │
└─────────────────────┬───────────────────────────────────────────┘
                      │ Mongoose ODM
┌─────────────────────▼──────────┐    ┌──────────────────────────┐
│       MongoDB Atlas            │    │  Eclipse Mosquitto MQTT  │
│  rural_maternal_health DB      │    │  Broker (Docker)         │
│  15+ Collections · Indexed     │    │  Port 1883 / WS 9001     │
└────────────────────────────────┘    └──────────────────────────┘
```

---

## 📁 Project Structure

```
Smart-Healthcare-Management-System-main/
├── backend/                    # Node.js + Express + TypeScript
│   ├── src/
│   │   ├── config/             # DB connection, app config, thresholds
│   │   ├── models/             # 15 Mongoose schemas
│   │   ├── routes/             # Express API routes
│   │   ├── controllers/        # Request handlers
│   │   ├── services/           # Risk engine, MQTT, Socket.IO, Alerts
│   │   ├── middleware/         # JWT auth, Zod validation, error handler
│   │   └── seed.ts             # Demo data seeder
│   ├── .env                    # ⚠️ NEVER COMMIT - contains MongoDB URI
│   └── package.json
│
├── frontend/                   # React + Vite + TypeScript + Tailwind v4
│   ├── src/
│   │   ├── contexts/           # AuthContext, SocketContext
│   │   ├── layouts/            # AuthLayout, DashboardLayout
│   │   ├── pages/              # Dashboard, Patients, Alerts, IoT Simulator
│   │   ├── services/           # Axios API client
│   │   └── types/              # TypeScript interfaces
│   └── package.json
│
├── mosquitto/config/           # Mosquitto MQTT broker config
├── docker-compose.yml          # Docker orchestration
└── README.md
```

---

## 🔌 IoT Integration

The system uses MQTT for real-time IoT telemetry ingestion:

**MQTT Topics:**
- `maternal/{patientId}/vitals` — Vital sign readings
- `maternal/{patientId}/device-status` — Battery/connection status
- `maternal/{patientId}/alerts` — Device-generated alerts

**IoT Pipeline:**
```
IoT Device → MQTT Broker → Backend MQTT Service → Risk Engine → Socket.IO → Live Dashboard
```

**Development Simulator:**  
Use the built-in **IoT Telemetry Simulation Studio** at `/iot-simulator` to:
- Generate Normal / Abnormal / Critical readings via presets
- Stream continuous readings every 4 seconds
- Watch live risk scores update on the dashboard in real time

---

## 🛡 Security

- Passwords hashed with bcrypt (12 salt rounds)
- JWT authentication on all protected routes
- Role-based authorization (Admin / Doctor / Healthcare Worker / Patient)
- Helmet.js security headers
- CORS protection
- Express Rate Limiting (100 req/15min)
- MongoDB credentials NEVER exposed to frontend
- Input validation via Zod schemas

---

## 📊 Database Collections

| Collection | Description |
|------------|-------------|
| users | Authentication accounts with bcrypt passwords |
| patients | Maternal patient records with risk scoring |
| pregnancies | Pregnancy tracking with auto gestational age |
| vitalreadings | Manual and IoT vital sign time-series |
| iotdevices | MQTT telemetry node registry |
| alerts | Automated risk alerts with workflow states |
| antenatalvisits | Scheduled and completed ANC visit records |
| appointments | Healthcare appointments |
| medications | Prescription tracking |
| medicalhistories | Patient medical background |
| notifications | In-app notification center |
| villages | Village-level health statistics |
| healthcenters | Rural health sub-center registry |
| patientnotes | Clinical notes by doctors/workers |
| auditlogs | Full audit trail of all system actions |

---

## 🏥 User Roles & Permissions

| Feature | Admin | Doctor | ASHA/ANM | Patient |
|---------|-------|--------|----------|---------|
| Register Patients | ✅ | ❌ | ✅ | ❌ |
| Record Vitals | ✅ | ✅ | ✅ | ❌ |
| View Risk Score | ✅ | ✅ | ✅ | ✅ |
| Acknowledge Alerts | ✅ | ✅ | ✅ | ❌ |
| Escalate Alerts | ✅ | ✅ | ✅ | ❌ |
| Resolve Alerts | ✅ | ✅ | ✅ | ❌ |
| Manage IoT Devices | ✅ | ❌ | ✅ | ❌ |
| View Audit Logs | ✅ | ❌ | ❌ | ❌ |
| Manage Users | ✅ | ❌ | ❌ | ❌ |





Role	Email	Password
Doctor	doctor1@rmhms.com	password123
Admin	admin@rmhms.com	password123
ASHA Worker	asha1@rmhms.com	password123
Patient	patient1@rmhms.com	password123
