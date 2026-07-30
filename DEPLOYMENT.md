# ApexBids - Production Deployment Guide

This document covers local setup, environment configuration, automated testing, Docker containerization, and production operational guidance for the ApexBids Bike Auction Platform.

---

## 🚀 QUICKEST WAY TO RUN (Docker Hub — No Source Code Needed)

> **For HR / Reviewers:** This is the easiest way to run the entire application on any system in under 2 minutes.

### Step 1: Install Docker Desktop

Download and install Docker Desktop for your OS:
- 🪟 **Windows / Mac**: [https://www.docker.com/products/docker-desktop/](https://www.docker.com/products/docker-desktop/)
- 🐧 **Linux**: [https://docs.docker.com/engine/install/](https://docs.docker.com/engine/install/)

After installing, **open Docker Desktop** and wait until it shows **"Docker is running"** (green icon in taskbar).

---

### Step 2: Create a `docker-compose.yml` File

On your computer, create a new folder (e.g., `apexbids`), open it, and create a file named `docker-compose.yml` with the following content:

```yaml
services:
  server:
    image: dattapuja202/apexbids-server:latest
    ports:
      - "5000:5000"
    environment:
      - PORT=5000
      - DATABASE_URL=file:./dev.db
      - JWT_SECRET=apexbids_super_secret_production_key_2026
      - NODE_ENV=production
    volumes:
      - sqlite_data:/app/prisma
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:5000/health/ready"]
      interval: 10s
      timeout: 5s
      retries: 3

  client:
    image: dattapuja202/apexbids-client:latest
    ports:
      - "3000:80"
    depends_on:
      - server

volumes:
  sqlite_data:
```

---

### Step 3: Run the Application

Open **Terminal** (Mac/Linux) or **PowerShell** (Windows) inside the `apexbids` folder and run:

```bash
docker compose up -d
```

Docker will automatically download the images and start both containers. This may take 1–2 minutes on the first run.

---

### Step 4: Open the Application

Once the command completes, open your browser and visit:

```
http://localhost:3000
```

---

### Step 5: Login with Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@apexbids.com` | `AdminPass123!` |
| **Buyer (Alex)** | `alex@example.com` | `UserPass123!` |
| **Buyer (Sarah)** | `sarah@example.com` | `UserPass123!` |

---

### Step 6: Stop the Application (When Done)

```bash
docker compose down
```

---



## 1. Local Development Setup (Quickstart)

### Prerequisites
- Node.js `v20.x` or higher
- npm `10.x` or higher

### Steps
1. **Install Server Dependencies & Seed Database**:
   ```bash
   cd server
   npm install
   npx prisma db push
   npx ts-node prisma/seed.ts
   ```

2. **Install Client Dependencies**:
   ```bash
   cd ../client
   npm install
   ```

3. **Start Development Servers**:
   - Backend Server (Port 5000):
     ```bash
     cd server
     npm run dev
     ```
   - Frontend Client (Port 3000):
     ```bash
     cd client
     npm run dev
     ```

4. Open your browser at `http://localhost:3000`.

---

## 2. Automated Testing

ApexBids includes comprehensive unit and integration test suites covering auction lifecycle state machine transitions, anti-sniping timer extension logic, bid validation, and REST API endpoints.

To run tests:
```bash
cd server
npm test
```

---

## 3. Docker Containerization Deployment

The platform is fully containerized using multi-stage Dockerfiles and `docker-compose`.

### Launching with Docker Compose
Run from the project root directory:
```bash
docker-compose up --build -d
```

Services started:
- `server`: Node.js Express + Socket.io backend on port `5000`
- `client`: Production-optimized React build served via Nginx on port `3000`

To view container logs:
```bash
docker-compose logs -f
```

To stop containers:
```bash
docker-compose down
```

---

## 4. Environment Variables Matrix

### Backend (`server/.env`)
| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `PORT` | `5000` | HTTP & WebSocket server port |
| `DATABASE_URL` | `"file:./dev.db"` | SQLite database file location or PostgreSQL connection string |
| `JWT_SECRET` | `"apexbids_super_secret_key"` | Secret key for signing JWT user tokens |
| `NODE_ENV` | `"development"` | Environment flag (`development` / `production`) |

---

## 5. Health Check & Observability Endpoints

| Endpoint | Method | Purpose | Expected Status |
| :--- | :--- | :--- | :--- |
| `/health` | `GET` | Aggregated system health summary | `200 OK` (`{"status": "OK"}`) |
| `/health/live` | `GET` | Kubernetes Liveness probe | `200 OK` (`{"status": "ALIVE"}`) |
| `/health/ready` | `GET` | Kubernetes Readiness probe (DB Check) | `200 OK` (`{"status": "READY"}`) |
| `/api/admin/metrics` | `GET` | Live Socket connections, throughput, heap memory | `200 OK` (Requires ADMIN Auth) |
