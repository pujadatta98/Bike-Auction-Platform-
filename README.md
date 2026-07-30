# 🏍️ ApexBids - Live Superbike Auction Platform
> Production-grade live motorcycle auction platform supporting multi-auction real-time bidding, automated lifecycle state management, anti-sniping protection, race-condition safety, operational observability, and automated testing.

---

## 🌟 Key Features & Highlights

### ⚡ Real-Time Bidding & WebSocket Architecture
- **Low-Latency Streaming**: Built with Socket.io with rooms per auction (`auction:{id}`) for instant bid broadcast.
- **Race Condition Protection**: In-memory keyed Mutex locking engine prevents race conditions during high-volume concurrent bids.
- **Anti-Sniping Protection**: Automatically extends auction countdown by +2 minutes when a bid is placed with less than 2 minutes remaining.

### 🛡️ Auction Lifecycle & State Management
- Automated background lifecycle scheduler handling transitions (`SCHEDULED` $\rightarrow$ `LIVE` $\rightarrow$ `ENDED`).
- **Reserve Price Logic**: Evaluates if the highest bid meets or exceeds the seller's secret reserve price upon completion.

### 👑 Dual Buyer & Administrator Experience
- **Buyer Portal**: Filter live auctions, search by make/model, view high-res motorcycle galleries, place bids with quick increment buttons, and manage watchlists.
- **Admin Control Panel**: Full lifecycle overrides (Start, Pause, Extend +5m, End Now, Cancel), list new auctions, view real-time WebSocket connection state, heap memory, API throughput, and system audit logs.

### 📊 Operational Observability
- Prometheus-style metrics endpoint (`/api/admin/metrics`).
- Kubernetes health probes (`/health`, `/health/live`, `/health/ready`).
- Structured JSON logging via Pino logger.
- System audit trail stream recording all key domain events.

---

## 🔑 Pre-Seeded Test Accounts

Click **"Switch Persona"** in the top navigation bar to toggle between personas instantly during evaluation:

| Role | Email | Password | Details |
| :--- | :--- | :--- | :--- |
| **System Admin** | `admin@apexbids.com` | `AdminPass123!` | Full operator access & metrics console |
| **Buyer 1** | `alex@example.com` | `UserPass123!` | $150,000 credit limit |
| **Buyer 2** | `sarah@example.com` | `UserPass123!` | $120,000 credit limit |

---

## 🚀 Quickstart Guide

### 1. Prerequisites
- Node.js `v20.x` or higher
- npm `10.x` or higher

### 2. Backend Setup (`server/`)
```bash
cd server
npm install
npx prisma db push
npx ts-node prisma/seed.ts
npm run dev
```
*Backend runs on `http://localhost:5000`*

### 3. Frontend Setup (`client/`)
In a separate terminal window:
```bash
cd client
npm install
npm run dev
```
*Frontend runs on `http://localhost:3000`*

---

## 🧪 Automated Testing

Run unit & integration tests for bid validation, concurrency locking, and API endpoints:
```bash
cd server
npm test
```

---

## 🐳 Docker Deployment

To launch the entire platform with Docker Compose:
```bash
docker-compose up --build -d
```
Access client on `http://localhost:3000` and API on `http://localhost:5000`.

---

## 📁 Repository Structure

```
c:\Users\Puja PC\Desktop\Vutto Assignment\
├── server/
│   ├── prisma/
│   │   ├── schema.prisma       # Database Schema & Models
│   │   └── seed.ts             # Seed script with superbike auctions
│   ├── src/
│   │   ├── db/                 # Prisma DB singleton
│   │   ├── middleware/         # JWT Auth & RBAC
│   │   ├── routes/             # REST API Controllers (Auth, Auctions, Admin, Health)
│   │   ├── services/           # Auction Engine, Lifecycle Scheduler, Metrics, Sockets
│   │   ├── tests/              # Vitest Unit & Integration Test Suites
│   │   └── utils/              # Pino Logger & Mutex Lock
│   ├── Dockerfile
│   └── package.json
├── client/
│   ├── src/
│   │   ├── components/         # Navbar, AuctionCard, CountdownTimer, CreateAuctionModal
│   │   ├── context/            # AuthContext & Persona Switcher
│   │   ├── pages/              # Grid Page, Detail Page, Buyer Dashboard, Admin Console
│   │   └── services/           # API Client & Socket.io Connection
│   ├── Dockerfile
│   └── package.json
├── ARCHITECTURE.md             # Architecture Document (C4, Diagrams, Concurrency, State Machine)
├── DEPLOYMENT.md               # Production Deployment & Health Probe Guide
├── ASSUMPTIONS_TRADEOFFS.md    # Engineering Assumptions & Technical Trade-offs
└── docker-compose.yml          # Container composition
```
