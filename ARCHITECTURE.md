# ApexBids - Technical Architecture & Design Document

ApexBids is a production-grade, real-time superbike and motorcycle auction platform built with Node.js, Express, Socket.io, Prisma ORM, SQLite/PostgreSQL, and React with TypeScript and Tailwind CSS.

---

## 1. High-Level Architecture (C4 System Context)

```mermaid
graph TD
    Client1[React Client - Buyer 1] -->|REST API & WebSockets| Server[Node.js Express + Socket.io Server]
    Client2[React Client - Buyer 2] -->|REST API & WebSockets| Server
    Admin[React Client - System Admin] -->|REST API & WebSockets| Server
    
    subgraph Core Engine Services
        Server --> Auth[Auth & RBAC Middleware]
        Server --> AuctionSvc[Auction & Bidding Engine]
        Server --> Mutex[Keyed Mutex Concurrency Lock]
        Server --> Lifecycle[Lifecycle Scheduler Service]
        Server --> Metrics[Observability & Pino Metrics Service]
    end
    
    AuctionSvc -->|Transactions| DB[(SQLite / Prisma ORM DB)]
    Lifecycle -->|Auto-Start/End| DB
    AuctionSvc -->|Broadcast Bids & Timers| WS[Socket.io Room Publisher]
    WS -->|Real-Time Broadcast| Client1
    WS -->|Real-Time Broadcast| Client2
    WS -->|Real-Time Broadcast| Admin
```

---

## 2. Auction Lifecycle State Machine

An auction moves through strict state transitions governed by the background `LifecycleScheduler` (running every 1 second) and manual operator overrides:

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Created by Admin
    DRAFT --> SCHEDULED: Time set in future
    DRAFT --> LIVE: Start Time <= Now
    SCHEDULED --> LIVE: Clock reaches Start Time (Lifecycle Service)
    LIVE --> LIVE: Bid Placed (Anti-Snipe extends End Time by +2 mins if < 2m left)
    LIVE --> ENDED: Clock reaches End Time
    LIVE --> SCHEDULED: Admin Paused
    LIVE --> CANCELLED: Admin Cancelled
    ENDED --> [*]: Winner Assigned / Reserve Met Evaluated
```

---

## 3. Real-Time Bidding & Concurrency Model

### Race-Condition Protection Strategy
When multiple users submit simultaneous bids for the same high-value superbike:
1. **Keyed Mutex Lock**: The server acquires an in-memory lock keyed by `auctionId` before evaluating bid validity.
2. **Atomic Price Evaluation**: Ensures that bid $N+1$ cannot read stale price data from bid $N$.
3. **Prisma Transaction**: The bid insertion, price update, reserve check, winner update, and audit log write are executed in a single atomic database transaction.
4. **WebSocket Broadcast**: On successful transaction commitment, the lock is released and the new price and updated end time are broadcast instantly to all connected room sockets (`auction:{id}`).

```mermaid
sequenceDiagram
    autonumber
    actor Buyer1 as Buyer 1 (Alex)
    actor Buyer2 as Buyer 2 (Sarah)
    participant Server as Express Server
    participant Mutex as Mutex Lock Manager
    participant DB as Prisma SQLite DB
    participant Socket as Socket.io Broker

    Buyer1->>Server: POST /api/auctions/{id}/bid ($21,000)
    Buyer2->>Server: POST /api/auctions/{id}/bid ($21,250) [Simultaneous]
    
    Server->>Mutex: acquire("auction:ducati-v4") -> Granted to Buyer 1
    Server->>Mutex: acquire("auction:ducati-v4") -> Buyer 2 Queued...
    
    Server->>DB: Validate current price & user balance
    Server->>DB: Create Bid & Update Auction Current Price ($21,000)
    Server->>Socket: emit("bid_placed", $21,000)
    Server->>Mutex: release("auction:ducati-v4")
    
    Server-->>Buyer1: 201 Created (Bid Successful)
    
    Mutex-->>Server: Lock Granted to Buyer 2
    Server->>DB: Validate ($21,250 >= $21,000 + $250 inc) -> Valid!
    Server->>DB: Create Bid & Update Auction Current Price ($21,250)
    Server->>Socket: emit("bid_placed", $21,250)
    Server->>Mutex: release("auction:ducati-v4")
    
    Server-->>Buyer2: 201 Created (Bid Successful)
```

---

## 4. Anti-Sniping Protection Algorithm

Anti-sniping prevents automated bots or sniping users from placing last-second bids to steal auctions without giving other buyers time to respond.

**Logic Rule:**
- When a bid is placed at time $T_{\text{bid}}$:
  - If $T_{\text{end}} - T_{\text{bid}} \le 2 \text{ minutes}$ (120,000 ms):
    - Set $T_{\text{end, new}} = T_{\text{bid}} + 2 \text{ minutes}$.
    - Increment `antiSnipeExtensionsCount`.
    - Broadcast `timer_extended` WebSocket event to all room viewers.

---

## 5. Operational Observability & Metrics

ApexBids implements production observability out of the box:
- **Pino Structured Logger**: Formatted JSON logs in production, pretty colorized output in development.
- **HTTP Request Metrics**: Tracks total requests, response times, and status code distribution.
- **Socket Connection Tracker**: Tracks real-time active WebSocket client count.
- **System Health Probes**:
  - `/health`: Aggregated health status of API and database.
  - `/health/live`: Kubernetes Liveness probe.
  - `/health/ready`: Kubernetes Readiness probe (verifies active SQL database connection).
- **Audit Logs**: Immutable log table recording all auction creations, placed bids, admin overrides, and state changes.

---

## 6. Database Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    User ||--o{ Bid : places
    User ||--o{ Auction : wins
    User ||--o{ Watchlist : monitors
    User ||--o{ AuditLog : triggers
    Auction ||--o{ Bid : receives
    Auction ||--o{ Watchlist : bookmarked_by

    User {
        string id PK
        string email UK
        string name
        string role "BUYER | ADMIN"
        float balance
        datetime createdAt
    }

    Auction {
        string id PK
        string title
        string make
        string model
        int year
        int engineCc
        int mileage
        float conditionScore
        float startingPrice
        float currentPrice
        float reservePrice
        float minBidIncrement
        string status "DRAFT|SCHEDULED|LIVE|ENDED|CANCELLED"
        datetime startTime
        datetime endTime
        boolean isReserveMet
        int antiSnipeExtensionsCount
        string winnerId FK
    }

    Bid {
        string id PK
        string auctionId FK
        string buyerId FK
        float amount
        datetime createdAt
    }

    Watchlist {
        string id PK
        string userId FK
        string auctionId FK
        datetime createdAt
    }

    AuditLog {
        string id PK
        string action
        string entityType
        string entityId
        string actorId FK
        string detailsJson
        datetime createdAt
    }
```
