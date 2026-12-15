# ⚡ LocalBizConnect-II

> **Your Local Needs. One Simple Connection.**  
> A full-stack hyperlocal marketplace application connecting neighborhood residents with trusted local businesses, service professionals, artisans, and stores.

---

## 📌 Table of Contents
1. [Project Overview & Architecture](#-project-overview--architecture)
2. [Tech Stack](#-tech-stack)
3. [Prerequisites](#-prerequisites)
4. [Installation & Setup](#-installation--setup)
5. [Database Startup & Seeding](#-database-startup--seeding)
6. [Running the Application](#-running-the-application)
7. [Demo Accounts & Test Credentials](#-demo-accounts--test-credentials)
8. [API Endpoints Reference](#-api-endpoints-reference)
9. [MongoDB & Mongoose Highlights](#-mongodb--mongoose-highlights)
10. [React Frontend Architecture](#-react-frontend-architecture)
11. [Role-Based Access Control (RBAC)](#-role-based-access-control-rbac)
12. [Automated Integration Testing (ST2 / CE-2)](#-automated-integration-testing-st2--ce-2)
13. [Syllabus Boundary & Scope Statement](#-syllabus-boundary--scope-statement)

---

## 🏗 Project Overview & Architecture

**LocalBizConnect-II** bridges local communities and businesses. It enables:
- **Customers** to discover neighborhood businesses across 6 essential categories (`Food`, `Medicine`, `Carpenter`, `Plumber`, `Electrician`, `Grocery`), execute full-text searches, filter by location/city, inspect product menus/service catalogs, and submit verified reviews and ratings.
- **Sellers** to onboard their shop/services, manage multiple businesses, add/edit/delete products and services, upload high-resolution images, and track customer feedback in real-time.
- **Admins** to oversee platform activity, monitor platform analytics through aggregation pipelines, and manage user roles and directory listings.

```
LocalBizConnect-II/
│
├── backend/
│   ├── config/              # MongoDB connection & lifecycle event handlers
│   ├── controllers/         # Business logic for auth, businesses, products, reviews, admin
│   ├── data/                # Seeder script & initial demo data store
│   ├── middleware/          # JWT auth (`protect`), role guards (`authorizeRoles`), Multer, errors
│   ├── models/              # Mongoose schemas (User, Business, Product, Review)
│   ├── routes/              # Express API routers
│   ├── test/                # Automated ST2 / CE-2 integration test suite
│   ├── uploads/             # Static file storage for uploaded images
│   ├── .env.example         # Template environment configuration
│   ├── package.json         # Backend dependencies & test scripts
│   └── server.js            # Express application entrypoint
│
├── frontend/
│   ├── public/              # Static public assets
│   ├── src/
│   │   ├── components/      # Reusable functional UI components & modals
│   │   ├── context/         # AuthContext (JWT session state & user sync)
│   │   ├── hooks/           # Custom hooks (useAuth, useBusinesses, useProducts, useDebounce)
│   │   ├── pages/           # Route views (Home, Discovery, Details, Dashboards, Auth)
│   │   ├── services/        # Axios API client with request/response interceptors
│   │   ├── App.jsx          # Route declarations & navigation layout
│   │   ├── index.css        # Tailwind CSS directives & global design system
│   │   └── main.jsx         # React 18 DOM root mount
│   ├── index.html           # HTML5 SPA entry
│   ├── package.json         # Frontend dependencies & Vite scripts
│   ├── tailwind.config.js   # Tailwind theme customizations
│   └── vite.config.js       # Vite configuration with API reverse proxy
│
├── start-mongo.bat          # Convenience script to start local MongoDB Community Server
├── .gitignore               # Strict ignore rules (node_modules, .env, uploads)
└── README.md                # Comprehensive documentation
```

---

## 💻 Tech Stack

### Backend
- **Node.js** (v24.21.0) & **Express.js** (v5.3.0)
- **MongoDB** (v7.0.14) & **Mongoose** (v9.11.4)
- **Authentication**: JSON Web Tokens (`jsonwebtoken`) & password hashing (`bcryptjs`)
- **File Uploads**: `multer` with file-type whitelisting and 5 MB size guards
- **Cross-Origin Resource Sharing**: `cors`

### Frontend
- **React** (v18.3.1) & **Vite** (v6.4.6)
- **Routing**: `react-router-dom` (v6.30.3)
- **Styling**: `tailwindcss` (v3.4.17) & PostCSS
- **Icons**: `lucide-react`
- **HTTP Client**: `axios` (v1.13.5)

---

## ⚙️ Prerequisites

1. **Node.js**: `v18+` (Tested on `v24.21.0`)
2. **MongoDB Community Server**: `v7.0.14` (Installed at `C:\mongodb\MongoDB\Server\7.0\bin\mongod.exe` or available globally on `PATH`)
3. **MongoDB Shell (mongosh)**: `v2.3.8` (Optional, for database inspection)

---

## 🚀 Installation & Setup

Clone the repository and install dependencies in both folders:

```powershell
# 1. Clone or navigate into the project
cd LocalBizConnect-II

# 2. Install Backend dependencies
cd backend
npm install

# 3. Install Frontend dependencies
cd ../frontend
npm install
```

### Environment Configuration
The backend comes pre-configured with a `.env` file (and `.env.example` template):
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/localbizconnect
JWT_SECRET=replace-with-a-long-random-secret
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

The frontend uses `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

---

## 🗄 Database Startup & Seeding

### 1. Start MongoDB Community Server
If MongoDB is not already running as a Windows service, launch it via the provided script:
```powershell
# In the project root directory:
.\start-mongo.bat
```
*(Or in background via PowerShell)*:
```powershell
Start-Process -FilePath "C:\mongodb\MongoDB\Server\7.0\bin\mongod.exe" -ArgumentList '--dbpath "C:\mongodb\data\db"' -WindowStyle Hidden
```

### 2. Seed the Database
Populate the database with pre-configured demo users, businesses, products, and reviews:
```powershell
cd backend
npm run seed
```
**Seed output includes:**
- 5 Users (Customer, Seller, Admin, and additional reviewers)
- 18 Businesses across all 6 categories (`Food`, `Medicine`, `Carpenter`, `Plumber`, `Electrician`, `Grocery`)
- 28 Products & Services
- 8 Verified Customer Reviews with dynamic rating statistics

---

## 🖥 Running the Application

### Option A: Development Mode (Hot Reloading)

Run the backend and frontend in separate terminals:

**Terminal 1 — Backend API Server:**
```powershell
cd backend
npm run dev
# Running at http://localhost:5000 (API at http://localhost:5000/api)
```

**Terminal 2 — Frontend React App:**
```powershell
cd frontend
npm run dev
# Running at http://localhost:5173
```

Open `http://localhost:5173` in your browser.

---

### Option B: Production Build (Single Server)
Vite builds the static assets directly into `frontend/dist/`, which is statically served by Express on port `5000`:
```powershell
# 1. Build frontend
cd frontend
npm run build

# 2. Start Express backend
cd ../backend
npm start
```
Access the application at `http://localhost:5000`.

---

## 🔑 Demo Accounts & Test Credentials

All demo accounts are pre-seeded and ready for immediate login:

| Role | Email Address | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Customer** | `customer@demo.com` | `customer123` | Browse directory, full-text search, submit reviews, view profile |
| **Seller** | `seller@demo.com` | `seller123` | Create/manage businesses, add products/services, upload photos |
| **Admin** | `admin@demo.com` | `admin123` | View system analytics, inspect users, manage platform listings |

---

## 📡 API Endpoints Reference

### Authentication & Users (`/api/users`)
- `POST /api/users/register` — Register a customer or seller account (validates email, enforces >=6 char passwords, blocks public admin signup).
- `POST /api/users/login` — Authenticate credentials and receive a signed JWT.
- `POST /api/users/logout` — Invalidate user session client-side.
- `GET /api/users/profile` — Fetch authenticated user details (Private).
- `PUT /api/users/profile` — Update user profile details without double-hashing password (Private).

### Businesses (`/api/businesses`)
- `GET /api/businesses` — Search and filter businesses (supports `?search=`, `?category=`, `?city=`, `?page=`, `?limit=`).
- `GET /api/businesses/seller/mine` — Fetch all businesses owned by logged-in seller with aggregated product counts (Seller/Admin).
- `GET /api/businesses/:id` — Retrieve business details with populated owner, catalog products, and reviews.
- `POST /api/businesses` — Create new business (Seller/Admin).
- `PUT /api/businesses/:id` — Update business info (Restricted to owner or Admin).
- `DELETE /api/businesses/:id` — Remove business (Restricted to owner or Admin).
- `GET /api/businesses/:businessId/products` — List catalog products belonging to a business.
- `GET /api/businesses/:businessId/reviews` — List all reviews for a business.
- `POST /api/businesses/:businessId/reviews` — Submit a review (1-5 stars) (Customer/Admin; prevents sellers from reviewing own business).

### Products & Services (`/api/products`)
- `GET /api/products` — Browse products and services with pagination & filtering.
- `GET /api/products/:id` — Get product details.
- `POST /api/products` — Add a product or service to a business (Seller must own business, or Admin).
- `PUT /api/products/:id` — Update product details, price, or image (Restricted to business owner or Admin).
- `DELETE /api/products/:id` — Delete product (Restricted to business owner or Admin).

### Reviews (`/api/reviews`)
- `GET /api/reviews/my` — Fetch all reviews written by the authenticated customer.
- `PUT /api/reviews/:id` — Update review comment or rating (Author/Admin).
- `DELETE /api/reviews/:id` — Delete review (Author/Admin).

### Admin (`/api/admin`)
- `GET /api/admin/stats` — Platform metrics via aggregation (`totalUsers`, `totalBusinesses`, `totalProducts`, `totalReviews`, `categoryDistribution`).
- `GET /api/admin/users` — List all registered users (Excludes passwords).
- `PUT /api/admin/users/:id/role` — Update a user's role.
- `DELETE /api/admin/users/:id` — Delete a user account.

### File Uploads (`/api/upload`)
- `POST /api/upload` — Upload product or business images via `multipart/form-data` (Field: `image`). Returns `/uploads/<filename>`.

---

## 🍃 MongoDB & Mongoose Highlights

- **Mongoose Connection Lifecycle**: Configured in `backend/config/db.js` with event listeners (`connected`, `error`, `disconnected`, `reconnected`) and graceful shutdown on `SIGINT`/`SIGTERM`.
- **Validation**: Schema-level required fields, email regex format validation, minimum password length (6 characters), numeric rating constraint (1-5), and category/type enums.
- **Pre-save Middleware**: Password hashing with `bcryptjs` in `User.js`, guarded by `if (!this.isModified("password")) return;` to prevent double-hashing on profile updates.
- **Virtual Properties**:
  - `BusinessSchema.virtual("reviews", ...)` and `BusinessSchema.virtual("products", ...)` for clean virtual relationships.
- **Static Methods**:
  - `Business.findByCategory(category)`
  - `Business.findByCity(city)`
  - `Product.findByBusiness(businessId)`
  - `Business.getCategoryCounts()` (Aggregation pipeline)
  - `Review.getAverageRating(businessId)` (Aggregation pipeline using `$match`, `$group`, `$avg`, and `$sum`)
- **Indexing & Performance**:
  - Single field indexes: `owner` on Business, `business` on Product, `user` on Review.
  - Text search index: `BusinessSchema.index({ name: "text", description: "text", address: "text", city: "text" })` for rapid keyword lookups.
  - Compound indexes: `BusinessSchema.index({ category: 1, city: 1 })`, `ProductSchema.index({ category: 1, price: 1 })`, and `ReviewSchema.index({ business: 1, user: 1 }, { unique: true })`.

---

## ⚛ React Frontend Architecture

- **Component Tree & Modals**: Built with pure functional components. Reusable components include `Navbar`, `Footer`, `BusinessCard`, `ProductCard`, `ReviewCard`, `SearchBar`, `CategorySection`, `Pagination`, `ImageUpload`, and modal managers (`BusinessModal`, `ProductModal`, `ReviewModal`).
- **State Management & Custom Hooks**:
  - `AuthContext`: Centralized authentication state with auto-login on refresh and user profile synchronization.
  - `useAuth`: Hook to consume authentication methods and user profile.
  - `useBusinesses`: Hook handling business search, category/city filtering, and pagination.
  - `useProducts`: Hook managing product queries.
  - `useDebounce`: Real-time query debouncing to prevent API throttling while typing.
  - `useReducer`: Implemented in `SellerDashboard.jsx` to manage complex state transitions across business/product creation, editing, deleting, and modal toggling.
- **Routing**: `react-router-dom` with `ProtectedRoute` guarding customer, seller, and admin routes according to authenticated roles.
- **Styling**: Tailwind CSS with custom gradients, badges, responsive grids, and modern accessibility-friendly styling.

---

## 🛡 Role-Based Access Control (RBAC)

1. **Customer**:
   - Discover businesses and products.
   - Post reviews on businesses they do not own.
   - Forbidden (403) from accessing admin panels, creating businesses, or adding products.
2. **Seller**:
   - Manage their own businesses and product catalogs.
   - Forbidden (403) from modifying or deleting another seller's businesses or products.
   - Forbidden (400/403) from reviewing their own business.
3. **Admin**:
   - Full management privileges across all businesses, products, users, and platform analytics.

---

## 🧪 Automated Integration Testing (ST2 / CE-2)

The project includes an automated integration test suite that tests the application against an isolated MongoDB database (`localbizconnect_test`).

## Docker and production deployment

For frontend-only GitHub Pages, configure repository Settings → Pages to use GitHub Actions. The deployment workflow serves the SPA at `https://kanika06213.github.io/LocalBizConnect-II/`. Set the Actions variable `VITE_API_URL` to a separately hosted HTTPS API ending in `/api` and allow `https://kanika06213.github.io` in backend CORS. GitHub Pages cannot host the Express API, MongoDB, or Redis; without a hosted API, data operations are unavailable.

Docker Compose provides frontend/Nginx, Express backend, MongoDB, and Redis. Copy root `.env.example` to `.env`, set a strong `JWT_SECRET`, then run `docker compose up --build`. Open `http://localhost:5173`; backend health is available at `http://localhost:5000/api/health`. Inspect with `docker compose ps` and `docker compose logs -f`; stop with `docker compose down` (without `-v`, preserving all volumes). MongoDB uses the separate `localbizconnect_docker` database; Compose does not mount local MongoDB files.

For production, host `frontend` as a Vite static site (build `npm run build`, output `dist`) and set `VITE_API_URL` to the HTTPS backend `/api` URL. Host `backend` as a Node service (install `npm ci`, start `npm start`, health `/api/health`). Configure Atlas `MONGODB_URI`, managed Redis `REDIS_URL`, a strong `JWT_SECRET`, and exact frontend origins in `FRONTEND_URL`/`FRONTEND_URLS`. Use HTTPS, store secrets in the host secret manager, and use durable shared object storage for uploads when running multiple backend instances. See `IMPLEMENTATION_GUIDE.md` for details and troubleshooting.

### Run the Integration Tests
```powershell
cd backend
npm test
```

### Coverage Highlights (97 Assertions, 0 Failures):
1. **System Health & 404 Routing**: Confirms database connectivity and route guards.
2. **Authentication Flow**: Customer registration, duplicate email rejection (409), validation checks (400), login (JWT token generation), profile retrieval, and logout.
3. **Seller Lifecycle**: Seller registration, business creation, product addition, product updates, and business modifications.
4. **Customer Discovery**: Full-text keyword search, category filtering, city filtering, and single-item retrieval with populated fields.
5. **Review Aggregation**: Customer review submission, real-time dynamic aggregation calculation of `averageRating` and `reviewCount` via MongoDB `$avg` and `$sum`.
6. **Role-Based Access Control (RBAC)**:
   - Verifies customer blocked with HTTP 403 on admin endpoints.
   - Verifies customer blocked with HTTP 403 on seller creation endpoints.
   - Verifies unauthenticated requests blocked with HTTP 401.
   - Verifies cross-seller security: Seller 2 blocked with HTTP 403 when attempting to update Seller 1's business or product.
7. **File Upload Validation**: Multer image format validation, rejection of non-image MIME types, and authentic file upload confirmation.
8. **Mongoose Static Methods & Aggregation Pipelines**: Verifies `findByCategory`, `findByCity`, `findByBusiness`, `getCategoryCounts`, and `getAverageRating`.

---

## 🎯 Syllabus Boundary & Scope Statement

In strict adherence to the project specification up to **ST2 / CE-2 (Integration Testing)**:
- ✅ **Fully Implemented**: React 18, Vite, Tailwind CSS, Express 5, MongoDB Community Server 7, Mongoose 9, JWT, Multer, full CRUD APIs, RBAC, Aggregation pipelines, Indexes, Static methods, Virtuals, Pre-save hooks, and Automated Integration Tests.
- ❌ **Deliberately Excluded (Out of Scope)**: Microservices, API Gateways, Service Discovery, Winston/Morgan external loggers, Redis caching, Docker/Docker Compose, CI/CD pipelines, Cloud deployments, Payment gateways, Real-time chat/WebSockets, or AI chatbots.
