const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const connectDB = require("../config/db");
const User = require("../models/User");
const Business = require("../models/Business");
const Product = require("../models/Product");
const Review = require("../models/Review");
const demoStore = require("./demoStore");

const path = require("path");

try {
    process.loadEnvFile(path.join(__dirname, "../.env"));
} catch (e) {
    try {
        process.loadEnvFile();
    } catch (e2) {}
}

const seedDatabase = async () => {
    try {
        console.log("🌱 Starting MongoDB Seeding for LocalBizConnect-II...");
        await connectDB();

        // 1. Seed Users
        console.log("👤 Seeding Test Accounts (Admin, Seller, Customer)...");
        const userMap = {};

        for (const u of demoStore.getAllUsers()) {
            const existing = await User.findOne({ email: u.email });
            if (!existing) {
                // u.password in demoStore is already hashed with bcryptjs
                // We directly insert via collection or bypass hook if already hashed
                const userDoc = new User({
                    _id: u._id,
                    name: u.name,
                    email: u.email,
                    password: u.password,
                    role: u.role,
                    phone: u.phone || "+91 98765 00000",
                    address: u.address || "Main Street, Sector 1"
                });
                // mark password as un-modified so pre-save hook doesn't double-hash!
                userDoc.isModified = (field) => (field === "password" ? false : true);
                await userDoc.save();
                userMap[u._id.toString()] = userDoc._id;
                console.log(`   + Created user: ${u.email} (${u.role})`);
            } else {
                userMap[u._id.toString()] = existing._id;
            }
        }

        // 2. Seed Businesses across Food, Medicine, Carpenter, Plumber, Electrician, Grocery
        console.log("🏢 Seeding Businesses across all 6 categories...");
        const businessMap = {};
        const demoBusinesses = demoStore.getBusinesses({});

        for (const b of demoBusinesses) {
            const existing = await Business.findOne({ name: b.name });
            if (!existing) {
                const ownerId = userMap[b.owner.toString()] || b.owner;
                const bizDoc = new Business({
                    _id: b._id,
                    name: b.name,
                    category: b.category,
                    description: b.description,
                    address: b.address,
                    city: b.city || "Downtown",
                    phone: b.phone,
                    email: b.email,
                    image: b.image,
                    owner: ownerId,
                    status: "active"
                });
                await bizDoc.save();
                businessMap[b._id.toString()] = bizDoc._id;
                console.log(`   + Created business: ${b.name} [${b.category}]`);
            } else {
                businessMap[b._id.toString()] = existing._id;
            }
        }

        // 3. Seed Products and Services
        console.log("📦 Seeding Products and Services...");
        const demoProducts = demoStore.getProducts({});

        for (const p of demoProducts) {
            const bizId = businessMap[p.business.toString()] || p.business;
            const existing = await Product.findOne({ name: p.name, business: bizId });
            if (!existing) {
                const prodDoc = new Product({
                    _id: p._id,
                    name: p.name,
                    description: p.description,
                    price: p.price,
                    category: p.category,
                    type: p.type || "product",
                    image: p.image || "",
                    business: bizId
                });
                await prodDoc.save();
            }
        }
        console.log(`   ✓ Products & Services synchronized.`);

        // 4. Seed Reviews
        console.log("⭐ Seeding Reviews and Customer Feedback...");
        const demoReviews = demoStore.getAllReviews();

        for (const r of demoReviews) {
            const bizId = businessMap[r.business.toString()] || r.business;
            const userId = userMap[r.user.toString()] || r.user;

            const existing = await Review.findOne({ business: bizId, user: userId });
            if (!existing) {
                const revDoc = new Review({
                    _id: r._id,
                    user: userId,
                    business: bizId,
                    rating: r.rating,
                    comment: r.comment
                });
                await revDoc.save();
            }
        }
        console.log(`   ✓ Reviews synchronized.`);

        // Print Summary Counts
        const userCount = await User.countDocuments();
        const bizCount = await Business.countDocuments();
        const prodCount = await Product.countDocuments();
        const revCount = await Review.countDocuments();

        console.log("\n=======================================================");
        console.log("🎉 Seeding Completed Successfully!");
        console.log(`   Total Users:      ${userCount}`);
        console.log(`   Total Businesses: ${bizCount}`);
        console.log(`   Total Products:   ${prodCount}`);
        console.log(`   Total Reviews:    ${revCount}`);
        console.log("=======================================================\n");

        if (require.main === module) {
            process.exit(0);
        }
    } catch (error) {
        console.error("❌ Seeding Error:", error);
        if (require.main === module) {
            process.exit(1);
        }
    }
};

if (require.main === module) {
    seedDatabase();
}

module.exports = seedDatabase;
