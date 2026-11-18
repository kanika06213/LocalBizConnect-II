/**
 * LocalBizConnect-II - Full Stack Integration Test Suite (ST2 / CE-2 Scope)
 * 
 * Verifies:
 *  1. Isolated MongoDB Database Connection (localbizconnect_test)
 *  2. User Registration, Duplicate Email Rejection (409), Validation (400), Login (JWT), Logout
 *  3. Seller Business Creation, Product Addition, and Product Update
 *  4. Customer Business Discovery (Text Search, Category Filter, City Filter, Details) and Products
 *  5. Customer Review Submission & Real-time Aggregation Calculation ($avg, $sum)
 *  6. Role-Based Access Control (RBAC):
 *     - Customer blocked from Admin endpoints (403)
 *     - Customer blocked from Seller endpoints (403)
 *     - Unauthenticated requests blocked (401)
 *     - Seller blocked from modifying another Seller's Business or Product (403)
 *  7. File Upload Validation (Multer image type & reject non-image files)
 *  8. Mongoose Static Methods & Aggregation Pipelines
 */

// Configure environment for test execution BEFORE loading application modules
process.env.NODE_ENV = "test";
process.env.PORT = "5055";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/localbizconnect_test";
process.env.JWT_SECRET = "test_super_secret_jwt_key_localbizconnect_2026";

const mongoose = require("mongoose");
const http = require("http");
const { app } = require("../server");
const User = require("../models/User");
const Business = require("../models/Business");
const Product = require("../models/Product");
const Review = require("../models/Review");

const TEST_PORT = 5055;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}/api`;

let server;
let totalPassed = 0;
let totalFailed = 0;

function assert(condition, message) {
    if (condition) {
        console.log(`  ✅ PASS: ${message}`);
        totalPassed++;
    } else {
        console.error(`  ❌ FAIL: ${message}`);
        totalFailed++;
    }
}

async function apiRequest(endpoint, options = {}) {
    const url = endpoint.startsWith("http") ? endpoint : `${BASE_URL}${endpoint}`;
    const headers = { ...options.headers };

    let body = options.body;
    if (body && typeof body === "object" && !(body instanceof FormData)) {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify(body);
    }

    const response = await fetch(url, {
        method: options.method || "GET",
        headers,
        body
    });

    let data;
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
        data = await response.json();
    } else {
        data = await response.text();
    }

    return {
        status: response.status,
        headers: response.headers,
        body: data
    };
}

async function runTestSuite() {
    console.log("======================================================================");
    console.log("🧪 LOCALBIZCONNECT-II FULL STACK INTEGRATION TEST SUITE (ST2 / CE-2)");
    console.log("   Database: mongodb://127.0.0.1:27017/localbizconnect_test");
    console.log("   Server:   http://127.0.0.1:" + TEST_PORT);
    console.log("======================================================================\n");

    try {
        // 1. Connect to isolated test database
        if (mongoose.connection.readyState !== 1) {
            await mongoose.connect(process.env.MONGODB_URI, {
                serverSelectionTimeoutMS: 5000
            });
        }
        console.log(`📡 Connected to Test Database: ${mongoose.connection.name}`);

        // 2. Clean test database collections
        await User.deleteMany({});
        await Business.deleteMany({});
        await Product.deleteMany({});
        await Review.deleteMany({});
        console.log("🧹 Test database collections cleaned for reproducible execution.\n");

        // 3. Start HTTP server
        await new Promise((resolve) => {
            server = app.listen(TEST_PORT, () => {
                resolve();
            });
        });

        // ==================================================================
        // SUITE 1: System Health & Base Verification
        // ==================================================================
        console.log("🔹 [Suite 1: System Health & Base Verification]");
        const healthRes = await apiRequest("/health");
        assert(healthRes.status === 200, "GET /api/health returns 200 OK");
        assert(healthRes.body.status === "ok", "Health payload returns status 'ok'");
        assert(healthRes.body.database === "connected", "Health reports database 'connected' with MongoDB");
        assert(healthRes.body.databaseName === "localbizconnect_test", "Connected to isolated test database");

        const notFoundRes = await apiRequest("/non-existent-route-xyz");
        assert(notFoundRes.status === 404, "Unknown endpoint returns 404 Not Found");

        // ==================================================================
        // SUITE 2: User Authentication & Registration (Customer, Seller, Admin)
        // ==================================================================
        console.log("\n🔹 [Suite 2: Authentication, Validation, and Lifecycle]");

        // 2.1 Customer registration
        const regCustomerRes = await apiRequest("/users/register", {
            method: "POST",
            body: {
                name: "Alice Customer",
                email: "alice@test.com",
                password: "customerPassword123",
                role: "customer",
                phone: "+91 99999 11111",
                address: "42 Park Avenue, Test City"
            }
        });
        assert(regCustomerRes.status === 201, "POST /api/users/register returns 201 Created for new customer");
        assert(Boolean(regCustomerRes.body.token), "Registration returns valid JWT authentication token");
        assert(regCustomerRes.body.user.role === "customer", "User assigned 'customer' role");
        assert(regCustomerRes.body.user.email === "alice@test.com", "User email saved correctly in lowercase");
        assert(regCustomerRes.body.user.password === undefined, "User password hash is NEVER exposed in response");
        const customerToken = regCustomerRes.body.token;
        const customerId = regCustomerRes.body.user._id;

        // 2.2 Duplicate user registration rejected (HTTP 409)
        const dupCustomerRes = await apiRequest("/users/register", {
            method: "POST",
            body: {
                name: "Alice Imposter",
                email: "alice@test.com", // same email
                password: "anotherPassword123"
            }
        });
        assert(dupCustomerRes.status === 409, "Duplicate user registration rejected with HTTP 409 Conflict");
        assert(dupCustomerRes.body.message.includes("already registered"), "Duplicate message informs user properly");

        // 2.3 Registration validation checks
        const invalidEmailRes = await apiRequest("/users/register", {
            method: "POST",
            body: {
                name: "Bad Email User",
                email: "not-an-email",
                password: "password123"
            }
        });
        assert(invalidEmailRes.status === 400, "Invalid email format rejected with HTTP 400 Bad Request");

        const shortPassRes = await apiRequest("/users/register", {
            method: "POST",
            body: {
                name: "Short Pass User",
                email: "shortpass@test.com",
                password: "123" // < 6 chars
            }
        });
        assert(shortPassRes.status === 400, "Password under 6 characters rejected with HTTP 400 Bad Request");

        const adminBlockedRes = await apiRequest("/users/register", {
            method: "POST",
            body: {
                name: "Fake Admin",
                email: "fakeadmin@test.com",
                password: "adminPassword123",
                role: "admin"
            }
        });
        assert(adminBlockedRes.status === 400, "Public registration as admin is prohibited (HTTP 400)");

        // 2.4 User login
        const loginRes = await apiRequest("/users/login", {
            method: "POST",
            body: {
                email: "alice@test.com",
                password: "customerPassword123"
            }
        });
        assert(loginRes.status === 200, "POST /api/users/login returns 200 OK with correct credentials");
        assert(Boolean(loginRes.body.token), "Login provides fresh JWT token");
        assert(loginRes.body.user.email === "alice@test.com", "Login returns user profile");

        // 2.5 Invalid password login rejection (HTTP 401)
        const badLoginRes = await apiRequest("/users/login", {
            method: "POST",
            body: {
                email: "alice@test.com",
                password: "wrongPassword"
            }
        });
        assert(badLoginRes.status === 401, "Login with incorrect password returns HTTP 401 Unauthorized");

        // 2.6 User profile retrieval
        const profileRes = await apiRequest("/users/profile", {
            headers: { Authorization: `Bearer ${customerToken}` }
        });
        assert(profileRes.status === 200, "GET /api/users/profile returns 200 with valid JWT");
        assert(profileRes.body.user.name === "Alice Customer", "Profile data matches authenticated customer");

        // 2.7 Logout endpoint
        const logoutRes = await apiRequest("/users/logout", {
            method: "POST"
        });
        assert(logoutRes.status === 200, "POST /api/users/logout returns 200 OK");
        assert(logoutRes.body.message.includes("successfully"), "Logout returns success confirmation");

        // ==================================================================
        // SUITE 3: Seller Flow (Business & Product Management)
        // ==================================================================
        console.log("\n🔹 [Suite 3: Seller Business & Product Management]");

        // 3.1 Register Seller 1
        const regSeller1Res = await apiRequest("/users/register", {
            method: "POST",
            body: {
                name: "Bob Sharma",
                email: "bob.seller@test.com",
                password: "sellerPassword123",
                role: "seller",
                phone: "+91 98765 22222",
                address: "Market Square, Sector 14"
            }
        });
        assert(regSeller1Res.status === 201, "Registered Seller 1 (Bob Sharma)");
        const seller1Token = regSeller1Res.body.token;
        const seller1Id = regSeller1Res.body.user._id;

        // 3.2 Seller 1 creates a Business
        const createBizRes = await apiRequest("/businesses", {
            method: "POST",
            headers: { Authorization: `Bearer ${seller1Token}` },
            body: {
                name: "Bob's Gourmet Bakery",
                description: "Freshly baked artisan sourdough, pastries and handcrafted cakes.",
                category: "Food",
                address: "Shop 12, Market Square",
                city: "Sector 14",
                phone: "+91 98765 22222",
                email: "bob.seller@test.com",
                image: "/uploads/sample-bakery.jpg"
            }
        });
        assert(createBizRes.status === 201, "POST /api/businesses creates business with 201 Created");
        assert(createBizRes.body.business.name === "Bob's Gourmet Bakery", "Business name saved accurately");
        assert(createBizRes.body.business.category === "Food", "Business category set to Food");
        assert(createBizRes.body.business.owner._id.toString() === seller1Id.toString(), "Business owner accurately references Seller 1");
        const business1Id = createBizRes.body.business._id;

        // 3.3 Seller 1 adds a Product
        const createProdRes = await apiRequest("/products", {
            method: "POST",
            headers: { Authorization: `Bearer ${seller1Token}` },
            body: {
                name: "Artisan Sourdough Loaf",
                description: "Naturally fermented sourdough made with stoneground organic flour.",
                price: 180,
                category: "Food",
                type: "product",
                image: "/uploads/sourdough.jpg",
                business: business1Id
            }
        });
        assert(createProdRes.status === 201, "POST /api/products adds product with 201 Created");
        assert(createProdRes.body.product.price === 180, "Product price set to 180");
        assert(createProdRes.body.product.business._id.toString() === business1Id.toString(), "Product references business correctly");
        const product1Id = createProdRes.body.product._id;

        // 3.4 Seller 1 adds a second item (Service)
        const createServiceRes = await apiRequest("/products", {
            method: "POST",
            headers: { Authorization: `Bearer ${seller1Token}` },
            body: {
                name: "Custom Birthday Cake Catering",
                description: "Custom decorative celebration cakes baked to order with delivery.",
                price: 1200,
                category: "Food",
                type: "service",
                business: business1Id
            }
        });
        assert(createServiceRes.status === 201, "POST /api/products adds service with 201 Created");
        assert(createServiceRes.body.product.type === "service", "Item type properly stored as 'service'");

        // 3.5 Seller 1 updates Product
        const updateProdRes = await apiRequest(`/products/${product1Id}`, {
            method: "PUT",
            headers: { Authorization: `Bearer ${seller1Token}` },
            body: {
                price: 195,
                description: "Naturally fermented sourdough made with organic whole wheat flour."
            }
        });
        assert(updateProdRes.status === 200, "PUT /api/products/:id updates product successfully (200 OK)");
        assert(updateProdRes.body.product.price === 195, "Product price updated to 195");

        // 3.6 Seller 1 updates Business
        const updateBizRes = await apiRequest(`/businesses/${business1Id}`, {
            method: "PUT",
            headers: { Authorization: `Bearer ${seller1Token}` },
            body: {
                description: "Award-winning bakery offering artisan breads, coffee, and custom celebration cakes."
            }
        });
        assert(updateBizRes.status === 200, "PUT /api/businesses/:id updates business successfully (200 OK)");
        assert(updateBizRes.body.business.description.includes("Award-winning"), "Business description updated");

        // 3.7 Seller 1 checks their own business dashboard
        const myBizRes = await apiRequest("/businesses/seller/mine", {
            headers: { Authorization: `Bearer ${seller1Token}` }
        });
        assert(myBizRes.status === 200, "GET /api/businesses/seller/mine returns 200 OK");
        assert(myBizRes.body.businesses.length === 1, "Seller 1 sees their 1 owned business");
        assert(myBizRes.body.businesses[0].productCount === 2, "Aggregated product count accurately reports 2 items");

        // ==================================================================
        // SUITE 4: Customer Business Discovery, Search, and Filtering
        // ==================================================================
        console.log("\n🔹 [Suite 4: Customer Discovery, Search, and Filtering]");

        // 4.1 Search businesses by keyword
        const searchRes = await apiRequest("/businesses?search=Bakery");
        assert(searchRes.status === 200, "GET /api/businesses?search=Bakery returns 200 OK");
        assert(searchRes.body.businesses.length >= 1, "Found matching business via text search");
        assert(searchRes.body.businesses[0].name.includes("Bakery"), "Search result matches term");

        // 4.2 Filter businesses by Category
        const filterCatRes = await apiRequest("/businesses?category=Food");
        assert(filterCatRes.status === 200, "GET /api/businesses?category=Food returns 200 OK");
        assert(filterCatRes.body.businesses.every((b) => b.category === "Food"), "All returned businesses belong to Food category");

        // 4.3 Filter businesses by City
        const filterCityRes = await apiRequest("/businesses?city=Sector 14");
        assert(filterCityRes.status === 200, "GET /api/businesses?city=Sector 14 returns 200 OK");
        assert(filterCityRes.body.businesses.length >= 1, "Businesses found for city 'Sector 14'");

        // 4.4 Get Business Details by ID with Populated Relations
        const bizDetailRes = await apiRequest(`/businesses/${business1Id}`);
        assert(bizDetailRes.status === 200, "GET /api/businesses/:id returns 200 OK");
        const bizDetailData = bizDetailRes.body.business || bizDetailRes.body;
        assert(bizDetailData.owner.name === "Bob Sharma", "Owner populated with name");
        assert(bizDetailData.owner.password === undefined, "Owner password NEVER exposed via populate");
        assert(Array.isArray(bizDetailData.products) && bizDetailData.products.length === 2, "Populated products list returned");

        // 4.5 Get Business Products
        const bizProdsRes = await apiRequest(`/businesses/${business1Id}/products`);
        assert(bizProdsRes.status === 200, "GET /api/businesses/:id/products returns 200 OK");
        assert(bizProdsRes.body.products.length === 2, "Returned 2 products for business");

        // 4.6 Get Single Product Details
        const prodDetailRes = await apiRequest(`/products/${product1Id}`);
        assert(prodDetailRes.status === 200, "GET /api/products/:id returns 200 OK");
        assert(prodDetailRes.body.name === "Artisan Sourdough Loaf", "Product name matches");
        assert(prodDetailRes.body.price === 195, "Product price matches");

        // ==================================================================
        // SUITE 5: Customer Reviews & Aggregation Pipelines ($avg, $sum)
        // ==================================================================
        console.log("\n🔹 [Suite 5: Reviews & Aggregation Pipeline ($avg, $sum)]");

        // 5.1 Customer Alice submits a 5-star review
        const review1Res = await apiRequest(`/businesses/${business1Id}/reviews`, {
            method: "POST",
            headers: { Authorization: `Bearer ${customerToken}` },
            body: {
                rating: 5,
                comment: "The sourdough bread is incredible! Crisp crust and perfect crumb."
            }
        });
        assert(review1Res.status === 201, "POST /api/businesses/:id/reviews returns 201 Created");
        assert(review1Res.body.averageRating === 5.0, "Aggregated averageRating is 5.0 for 1st review");
        assert(review1Res.body.reviewCount === 1, "Aggregated reviewCount is 1");

        // 5.2 Register second customer Clara and submit a 3-star review
        const regCustomer2Res = await apiRequest("/users/register", {
            method: "POST",
            body: {
                name: "Clara Reviewer",
                email: "clara@test.com",
                password: "claraPassword123",
                role: "customer"
            }
        });
        assert(regCustomer2Res.status === 201, "Registered Customer 2 (Clara)");
        const customer2Token = regCustomer2Res.body.token;

        const review2Res = await apiRequest(`/businesses/${business1Id}/reviews`, {
            method: "POST",
            headers: { Authorization: `Bearer ${customer2Token}` },
            body: {
                rating: 3,
                comment: "Good pastries, but can get quite crowded on weekend mornings."
            }
        });
        assert(review2Res.status === 201, "Customer 2 submits review (201 Created)");
        // Aggregation calculation: (5 + 3) / 2 = 4.0
        assert(review2Res.body.averageRating === 4.0, "Aggregation accurately calculates (5 + 3) / 2 = 4.0 average rating");
        assert(review2Res.body.reviewCount === 2, "Aggregated reviewCount accurately increments to 2");

        // 5.3 Verify GET /api/businesses reflects recalculated stats in list view
        const bizListStatsRes = await apiRequest(`/businesses`);
        const targetBizInList = bizListStatsRes.body.businesses.find((b) => b._id.toString() === business1Id.toString());
        assert(targetBizInList !== undefined, "Found business in list query");
        assert(targetBizInList.averageRating === 4.0, "Business list includes aggregated averageRating: 4.0");
        assert(targetBizInList.reviewCount === 2, "Business list includes aggregated reviewCount: 2");

        // 5.4 Seller prevented from reviewing own business
        const sellerReviewRes = await apiRequest(`/businesses/${business1Id}/reviews`, {
            method: "POST",
            headers: { Authorization: `Bearer ${seller1Token}` },
            body: {
                rating: 5,
                comment: "I love my own bakery!"
            }
        });
        assert(sellerReviewRes.status === 400 || sellerReviewRes.status === 403, "Seller prevented from reviewing their own business");

        // 5.5 Invalid rating validation (< 1 or > 5)
        const invalidRatingRes = await apiRequest(`/businesses/${business1Id}/reviews`, {
            method: "POST",
            headers: { Authorization: `Bearer ${customerToken}` },
            body: {
                rating: 10, // Invalid!
                comment: "Super rating!"
            }
        });
        assert(invalidRatingRes.status === 400, "Rating out of bounds (10) rejected with HTTP 400 Bad Request");

        // ==================================================================
        // SUITE 6: Role-Based Access Control (RBAC) & Cross-Seller Security
        // ==================================================================
        console.log("\n🔹 [Suite 6: Role-Based Access Control (RBAC) & Ownership Security]");

        // 6.1 Customer forbidden from Admin endpoints (HTTP 403)
        const customerAdminRes = await apiRequest("/admin/stats", {
            headers: { Authorization: `Bearer ${customerToken}` }
        });
        assert(customerAdminRes.status === 403, "Customer blocked from GET /api/admin/stats with HTTP 403 Forbidden");

        // 6.2 Customer forbidden from creating businesses (HTTP 403)
        const customerCreateBizRes = await apiRequest("/businesses", {
            method: "POST",
            headers: { Authorization: `Bearer ${customerToken}` },
            body: {
                name: "Unauthorized Customer Shop",
                description: "Customer trying to sell",
                category: "Food",
                address: "Nowhere",
                city: "Nowhere",
                phone: "123",
                email: "fake@customer.com"
            }
        });
        assert(customerCreateBizRes.status === 403, "Customer blocked from POST /api/businesses with HTTP 403 Forbidden");

        // 6.3 Customer forbidden from creating products (HTTP 403)
        const customerCreateProdRes = await apiRequest("/products", {
            method: "POST",
            headers: { Authorization: `Bearer ${customerToken}` },
            body: {
                name: "Customer Fake Product",
                description: "Fake",
                price: 100,
                category: "Food",
                business: business1Id
            }
        });
        assert(customerCreateProdRes.status === 403, "Customer blocked from POST /api/products with HTTP 403 Forbidden");

        // 6.4 Unauthenticated request blocked (HTTP 401)
        const noTokenRes = await apiRequest("/users/profile");
        assert(noTokenRes.status === 401, "Request without token blocked with HTTP 401 Unauthorized");

        // 6.5 Register Seller 2 (David)
        const regSeller2Res = await apiRequest("/users/register", {
            method: "POST",
            body: {
                name: "David Carpenter",
                email: "david.seller@test.com",
                password: "seller2Password123",
                role: "seller"
            }
        });
        assert(regSeller2Res.status === 201, "Registered Seller 2 (David)");
        const seller2Token = regSeller2Res.body.token;

        // 6.6 Cross-seller security: Seller 2 attempts to modify Seller 1's business (HTTP 403)
        const crossBizUpdateRes = await apiRequest(`/businesses/${business1Id}`, {
            method: "PUT",
            headers: { Authorization: `Bearer ${seller2Token}` },
            body: {
                name: "Hacked Bakery Name by Seller 2"
            }
        });
        assert(crossBizUpdateRes.status === 403, "Seller 2 blocked from updating Seller 1's business (HTTP 403 Forbidden)");

        // 6.7 Cross-seller security: Seller 2 attempts to modify Seller 1's product (HTTP 403)
        const crossProdUpdateRes = await apiRequest(`/products/${product1Id}`, {
            method: "PUT",
            headers: { Authorization: `Bearer ${seller2Token}` },
            body: {
                price: 1 // Attempting unauthorized price slash
            }
        });
        assert(crossProdUpdateRes.status === 403, "Seller 2 blocked from modifying Seller 1's product (HTTP 403 Forbidden)");

        // 6.8 Cross-seller security: Seller 2 attempts to add product to Seller 1's business (HTTP 403)
        const crossProdAddRes = await apiRequest(`/products`, {
            method: "POST",
            headers: { Authorization: `Bearer ${seller2Token}` },
            body: {
                name: "Unauthorized Invasive Product",
                description: "Testing ownership check",
                price: 50,
                category: "Food",
                business: business1Id
            }
        });
        assert(crossProdAddRes.status === 403, "Seller 2 blocked from adding products to Seller 1's business (HTTP 403 Forbidden)");

        // ==================================================================
        // SUITE 7: Admin Privileges & System Aggregation
        // ==================================================================
        console.log("\n🔹 [Suite 7: Admin Privileges & System Aggregation]");

        // Seed an admin user directly into MongoDB
        const adminUser = new User({
            name: "Platform Admin",
            email: "admin@localbiz.com",
            password: "superAdminPassword123",
            role: "admin"
        });
        await adminUser.save();

        const adminLoginRes = await apiRequest("/users/login", {
            method: "POST",
            body: {
                email: "admin@localbiz.com",
                password: "superAdminPassword123"
            }
        });
        assert(adminLoginRes.status === 200, "Admin logged in successfully (200 OK)");
        const adminToken = adminLoginRes.body.token;

        // Admin accesses stats dashboard
        const adminStatsRes = await apiRequest("/admin/stats", {
            headers: { Authorization: `Bearer ${adminToken}` }
        });
        assert(adminStatsRes.status === 200, "Admin accesses GET /api/admin/stats (200 OK)");
        assert(adminStatsRes.body.stats.totalUsers >= 4, "Admin stats aggregation reports correct total users");
        assert(adminStatsRes.body.stats.totalBusinesses >= 1, "Admin stats aggregation reports total businesses");
        assert(adminStatsRes.body.stats.totalProducts >= 2, "Admin stats aggregation reports total products");
        assert(adminStatsRes.body.stats.totalReviews >= 2, "Admin stats aggregation reports total reviews");

        // Admin lists all platform users
        const adminUsersRes = await apiRequest("/admin/users", {
            headers: { Authorization: `Bearer ${adminToken}` }
        });
        assert(adminUsersRes.status === 200, "Admin accesses GET /api/admin/users (200 OK)");
        assert(adminUsersRes.body.users.length >= 4, "Admin can view all registered platform accounts");

        // ==================================================================
        // SUITE 8: File Upload & Validation (Multer)
        // ==================================================================
        console.log("\n🔹 [Suite 8: File Upload & Multipart Validation]");

        // 8.1 File upload requires authentication
        const unauthUploadRes = await apiRequest("/upload", {
            method: "POST"
        });
        assert(unauthUploadRes.status === 401, "POST /api/upload without token returns HTTP 401 Unauthorized");

        // 8.2 Reject upload with non-image file (e.g. text file)
        const invalidForm = new FormData();
        const textBlob = new Blob(["This is a test script, not an image."], { type: "text/plain" });
        invalidForm.append("image", textBlob, "malicious_script.txt");

        const invalidUploadRes = await apiRequest("/upload", {
            method: "POST",
            headers: { Authorization: `Bearer ${seller1Token}` },
            body: invalidForm
        });
        assert(invalidUploadRes.status === 400, "Upload with non-image file rejected with HTTP 400 Bad Request");
        assert(invalidUploadRes.body.message.includes("Only image files"), "Multer fileFilter error returned properly");

        // 8.3 Accept upload with valid image format (JPEG)
        const validForm = new FormData();
        // Create 1x1 dummy transparent PNG image bytes
        const pngHeader = new Uint8Array([
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48,
            0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00,
            0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41, 0x54, 0x78,
            0x9c, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00,
            0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82
        ]);
        const imageBlob = new Blob([pngHeader], { type: "image/png" });
        validForm.append("image", imageBlob, "test-business-banner.png");

        const validUploadRes = await apiRequest("/upload", {
            method: "POST",
            headers: { Authorization: `Bearer ${seller1Token}` },
            body: validForm
        });
        assert(validUploadRes.status === 200, "Valid image upload returns HTTP 200 OK");
        assert(validUploadRes.body.url.startsWith("/uploads/"), "Upload returns accessible /uploads/ path");
        assert(Boolean(validUploadRes.body.filename), "Upload provides generated unique filename");

        // ==================================================================
        // SUITE 9: Mongoose Model Methods & Static Pipelines
        // ==================================================================
        console.log("\n🔹 [Suite 9: Mongoose Model Static Methods & Virtuals]");

        // 9.1 Business.findByCategory
        const foodBusinesses = await Business.findByCategory("Food");
        assert(foodBusinesses.length >= 1, "Business.findByCategory('Food') returns matching documents");

        // 9.2 Business.findByCity
        const cityBusinesses = await Business.findByCity("Sector 14");
        assert(cityBusinesses.length >= 1, "Business.findByCity('Sector 14') returns matching documents");

        // 9.3 Business.getCategoryCounts aggregation
        const categoryCounts = await Business.getCategoryCounts();
        assert(Array.isArray(categoryCounts), "Business.getCategoryCounts() returns aggregated array");
        const foodCount = categoryCounts.find((c) => c._id === "Food");
        assert(foodCount && foodCount.count >= 1, "Aggregated category counts accurately records Food business");

        // 9.4 Product.findByBusiness
        const prods = await Product.findByBusiness(business1Id);
        assert(prods.length === 2, "Product.findByBusiness returns 2 products");

        // 9.5 Review.getAverageRating aggregation pipeline
        const statsAggregation = await Review.getAverageRating(business1Id);
        assert(statsAggregation.averageRating === 4.0, "Review.getAverageRating returns aggregated 4.0");
        assert(statsAggregation.reviewCount === 2, "Review.getAverageRating returns reviewCount 2");

    } catch (err) {
        console.error("💥 Unhandled Error during Integration Testing:", err);
        totalFailed++;
    } finally {
        console.log("\n======================================================================");
        console.log(`📊 INTEGRATION TEST RESULTS:`);
        console.log(`   Passed: ${totalPassed}`);
        console.log(`   Failed: ${totalFailed}`);
        console.log("======================================================================\n");

        // Close server and database connection
        if (server) {
            await new Promise((resolve) => server.close(resolve));
        }
        await mongoose.connection.close(false);

        if (totalFailed > 0) {
            process.exit(1);
        } else {
            process.exit(0);
        }
    }
}

runTestSuite();
