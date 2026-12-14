# Backend Engineering-II Viva Notes

## Project and architecture

LocalBizConnect-II is a hyperlocal business directory with customer, seller and admin roles. React/Vite is the presentation tier; Express routes/controllers are the application tier; MongoDB/Mongoose is the data tier. It is a modular monolith: modules have boundaries but deploy together. Microservices split deployment and operations by bounded context, adding network and data-consistency costs.

```mermaid
flowchart LR
  Browser[React + Vite] -->|REST /api| Gateway[Express entry + middleware]
  Gateway --> Routes[Feature routers/controllers]
  Routes --> Mongo[(MongoDB via Mongoose)]
  Routes --> Cache[(Optional Redis cache)]
  Routes --> Events[Node EventEmitter]
  Events --> Subscriber[Notification subscriber]
```

## API gateway and discovery

`backend/server.js` is the centralized API entry point for CORS, Morgan, rate limiting, routes, health, static uploads and errors. Authentication and role authorization are Express middleware. A separate gateway can later route to deployed services, but this repository does not deploy independent services. Current module-to-module calls are in-process; static environment URLs are appropriate when separately hosting frontend/backend. Dynamic discovery requires a real orchestrator or registry and is not implemented here.

## Logging and caching

Winston emits structured timestamped logs to `backend/logs/combined.log` and errors to `backend/logs/error.log`; Morgan logs method, query-stripped endpoint, status and duration. Logs must not contain credentials or auth headers. Redis uses cache-aside for business/product list results with filter/sort/page-aware keys and configurable TTL. MongoDB remains source of truth. Mutations invalidate listing keys, but an invalidation outage can leave stale data until TTL expires. Cache expiration bounds staleness; it does not provide strong consistency.

## Events and messaging

Controllers publish lifecycle events only after successful persistence. A connected subscriber processes them asynchronously and failures are logged without affecting the request. Node EventEmitter is local to one process, volatile and non-durable; Kafka/RabbitMQ provide cross-process delivery, durability and retry/acknowledgment semantics. There is no order module, so no order event exists.

## Data relationships and security

User owns many Businesses; Business references its owner. Business has many Products and Reviews; each Product references a Business and each Review references a Business and a User. Mongoose schemas enforce required fields/enums/rating constraints and define indexes, virtual populations, password hashing hooks and rating aggregations. JWT Bearer tokens and role/ownership middleware protect operations; bcryptjs hashes passwords. Production requires `JWT_SECRET` and explicit CORS origins.

## Containers, CI and deployment

Docker Compose defines frontend Nginx, Express, MongoDB and Redis with health checks and persistent named volumes. The Compose MongoDB database is `localbizconnect_docker`, isolated from local `localbizconnect`. GitHub Actions runs tests, audit and build on push/PR to main and has no deploy step. Deployment requires production secrets, Atlas/managed Redis URLs, CORS origins, health monitoring and log retention. EventEmitter and Redis cache are not substitutes for durable messaging or database persistence.

## Failure handling and discussion prompts

MongoDB failure prevents production startup; Redis failure falls back to MongoDB; invalid JWTs receive 401; role denial receives 403; upload middleware rejects unsupported files; centralized error middleware formats API errors and hides stack traces in production. A frontend/backend outage should surface client-side errors and retries. Rate limiting is applied at `/api`.

**Common questions:**

- **Why a modular monolith?** It preserves a simple deployment while keeping responsibilities separable; independent scaling is limited.
- **What is cache-aside?** Read cache first, load MongoDB on miss, then populate Redis.
- **How is cache invalidated?** Successful business/product mutations remove listing keys; Redis outage leaves bounded staleness until TTL.
- **Is EventEmitter a message broker?** No. It is process-local and non-durable.
- **What does the API gateway do here?** Centralizes middleware and route entry, but is not a separately deployed gateway service.
- **How do relationships work?** ObjectId references connect seller-to-business, business-to-catalog/reviews, and reviewer-to-review.
- **What limits production scaling?** In-process events, one Express application, cache outage consistency, and lack of durable background jobs.
