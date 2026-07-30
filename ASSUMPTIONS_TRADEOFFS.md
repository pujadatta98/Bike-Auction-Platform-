# ApexBids - Assumptions & Engineering Trade-offs Document

This document records explicit assumptions, architectural choices, and technical trade-offs made during the design and implementation of the ApexBids Live Superbike Auction Platform.

---

## 1. Domain & Business Logic Assumptions

1. **User Bidding Credit / Wallet Balance**:
   - To simulate production deposit/pre-authorization requirements without integrating a third-party payment provider like Stripe, registered buyers are assigned a credit limit ($150,000 for Alex, $120,000 for Sarah).
   - Placing a bid requires the user's available credit to exceed or equal the bid amount.

2. **Anti-Sniping Protection Window**:
   - The anti-sniping threshold is set to **2 minutes (120,000 ms)**. If a bid is submitted within this window, the auction `endTime` is automatically extended by 2 minutes from the original end time, and an anti-snipe notification event is broadcast to all active room subscribers.

3. **Reserve Price Mechanics**:
   - Reserve prices are configured per auction.
   - For buyers, the reserve status is rendered as a boolean badge (`Reserve Met` vs `Reserve Pending`).
   - Admins can inspect exact reserve figures and adjust them via the Admin Control Console.

---

## 2. Technical Trade-offs & Engineering Rationale

| Area | Decision Made | Trade-off / Alternatives Considered | Engineering Rationale |
| :--- | :--- | :--- | :--- |
| **Database** | SQLite + Prisma ORM | PostgreSQL / MySQL | SQLite with Prisma allows **zero-dependency, instant setup** for local evaluation while preserving full SQL transaction capabilities and easy migration path to PostgreSQL for enterprise production. |
| **Concurrency Locking** | In-Memory Keyed Mutex per Auction ID | Redis Distributed Lock (`redlock`) | An in-memory keyed Mutex guarantees serial execution for concurrent bids per auction on a single server node with minimal latency overhead (< 1ms vs ~5-10ms network round-trip for Redis). |
| **Real-Time Layer** | Socket.io (WebSockets + Polling fallback) | Server-Sent Events (SSE) / Raw WebSockets | Socket.io provides out-of-the-box **room management (`auction:{id}`)**, automatic client reconnection, transport fallback, and simple event emission. |
| **State Machine Scheduler** | Background Polling Job (1000ms interval) | Node `setTimeout` per auction | Polling DB every 1s ensures resiliency across server restarts or crashes (stateless worker pattern). A `setTimeout` in memory can be lost if the server process restarts. |
| **Frontend Framework** | React + Vite + TypeScript | Next.js Server Components | Vite + React SPA delivers ultra-responsive client rendering and instant WebSocket re-renders without SSR hydration mismatch edge cases for real-time timers. |

---

## 3. Security Considerations

- **Authentication & RBAC**: JWT tokens with 7-day expiration. Routes are guarded with `authenticateToken` and `requireAdmin` middleware.
- **Input Validation**: All incoming REST payloads are strictly parsed using `zod` schemas.
- **SQL Injection Prevention**: Prisma ORM uses parameterized queries exclusively.
- **Cross-Origin Resource Sharing (CORS)**: Configured headers for development and production origins.

---

## 4. Scalability & Future Enhancements

If scaling ApexBids to handle millions of simultaneous concurrent bids across thousands of servers:
1. **Redis Socket.io Adapter**: Connect multiple Socket.io backend nodes to publish events across server clusters.
2. **Distributed Redis Locks (`redlock`)**: Replace in-memory Mutex locks with Redis distributed locks across multi-region API clusters.
3. **Database Migration to PostgreSQL**: Change Prisma provider to PostgreSQL and configure read replicas for auction grid queries.
4. **Proxy / Automatic Max Bidding**: Allow buyers to configure maximum proxy bids, auto-bidding on their behalf up to their set ceiling.
