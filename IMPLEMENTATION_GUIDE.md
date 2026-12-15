# LocalBizConnect-II Implementation Guide

## Local development

Install dependencies with `npm ci` in `backend` and `frontend`. Copy `backend/.env.example` to `backend/.env`, set a unique `JWT_SECRET`, and ensure MongoDB is available. Set `REDIS_URL` only when Redis is running; caching is optional. Start API with `npm run dev` in `backend` and Vite with `npm run dev` in `frontend`.

## Tests and build

- `npm test` in `backend` runs the integration suite against `localbizconnect_test`.
- `npm run test:features` in `backend` uses a fake Redis client and in-process EventEmitter.
- `npm run build` in `frontend` creates the production bundle.
- `npm audit` in `backend` checks dependency advisories.

## Docker (optional)

Install Docker Desktop with Docker Compose v2. Copy root `.env.example` to `.env` and replace the JWT placeholder with a long random value. Never commit `.env`. Run `docker compose config`, `docker compose up --build -d`, `docker compose ps`, `docker compose logs -f`, and `docker compose down` to stop. Rebuild with `docker compose build --no-cache` then `docker compose up -d`. Do not add `-v` to the stop command; named volumes persist. Mongo uses isolated `localbizconnect_docker`, Redis AOF and Mongo data use named volumes, and image uploads have their own volume. Nginx serves the SPA and proxies `/api` and `/uploads` to backend. Services share Compose DNS; app service URLs are `mongodb:27017` and `redis:6379`. Frontend is `http://localhost:5173`, backend health is `http://localhost:5000/api/health`. `docker compose ps` shows health state.

For local development without Docker, continue using the existing local MongoDB setup and optional Redis. Docker Compose never mounts the local MongoDB data path.

## Architecture and operation

React/Vite is the presentation layer. Express routes and controllers form the application layer; Mongoose models and MongoDB are the data layer. The backend remains a modular monolith. Business/product list responses use Redis cache-aside with `CACHE_TTL_SECONDS` (default 60); MongoDB remains authoritative. If Redis is unreachable during a mutation, invalidation cannot be confirmed and cached entries can remain stale until TTL expires.

The EventEmitter publishes in-process user/business/product/review lifecycle notifications. It is not durable and does not communicate between processes; a broker is needed for distributed delivery. Winston writes structured timestamped logs to `backend/logs/error.log` and `combined.log`; Morgan records method, path without query string, status and response duration.

## CI and deployment preparation

`.github/workflows/ci.yml` runs isolated MongoDB/Redis services, tests, audit and frontend build on main pushes and pull requests. It does not deploy. For hosting, set `NODE_ENV=production`, a strong unique `JWT_SECRET`, `MONGODB_URI` (for example, MongoDB Atlas), `FRONTEND_URL`/`FRONTEND_URLS`, and optional `REDIS_URL`. Host frontend and backend separately or use the included Docker Compose setup. Check `/api/health` after deployment. Do not reuse local/test secrets in production.

### Separate cloud hosting

For Vercel frontend hosting, set the project root to `frontend`, build command `npm run build`, output directory `dist`, and `VITE_API_URL` to the public backend origin plus `/api` (for example `https://api.example.com/api`). Configure SPA rewrites to `index.html`; API routes must go to the backend, not the Vercel static origin. On Render or equivalent Node hosting, use backend as the root, build command `npm ci`, start command `npm start`, and health path `/api/health`. Supply `NODE_ENV=production`, `PORT` (platform-provided), `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_URL` and optional comma-separated `FRONTEND_URLS`, `REDIS_URL`, `CACHE_TTL_SECONDS`, and `LOG_LEVEL`. The backend CORS allowlist must match the exact deployed frontend origin including scheme. Use Atlas network access rules and a least-privilege database user. Use a managed Redis TLS URL and credentials stored only in platform secret settings. Enable HTTPS at the hosting edge and configure the proxy to preserve host/proto headers; serve uploads from durable object storage for multi-instance production because container-local uploads are not shared. Structured logs go to stdout plus the configured files; ensure host log retention is configured.

Common issues: `JWT_SECRET` missing stops auth/startup expectations; CORS mismatch blocks browser requests; incorrect `VITE_API_URL` sends API traffic to frontend static hosting; Atlas IP allowlist/DNS errors prevent DB connection; managed Redis may require `rediss://`; host-assigned `PORT` must be honored; ephemeral filesystems lose uploads; HTTPS frontend calling HTTP API triggers mixed-content blocking.

### GitHub Pages frontend

The Pages workflow builds the SPA with `/LocalBizConnect-II/` as its Vite base and deploys on pushes to `main`. In repository Settings → Pages, set the source to GitHub Actions. If an API is hosted separately, add the repository Actions variable `VITE_API_URL` with its HTTPS base ending in `/api` and allow the Pages origin `https://kanika06213.github.io` in backend production CORS. Pages serves only static frontend assets; it does not host Express, MongoDB or Redis. Without that variable and a deployed API, pages and UI render but data operations cannot reach the backend. Review the `Deploy frontend to GitHub Pages` workflow run for the resulting Pages URL/status.

## Limitations

The current service modules are lightweight; some business logic remains in controllers. In-memory events are best effort, not an outbox. Redis invalidation is bounded by TTL during outages. Docker/Compose and Actions should be validated in an environment with those tools available before relying on them operationally.
