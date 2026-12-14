const mongoose = require("mongoose");
const Business = require("../models/Business");
const Product = require("../models/Product");
const Review = require("../models/Review");
const demoStore = require("../data/demoStore");
const businessService = require("../services/businessService");
const { publish } = require("../events/eventBus");
const events = require("../events/eventNames");

const isDbConnected = () => mongoose.connection.readyState === 1;

// Helper to attach review aggregates (avg rating, review count) in MongoDB mode using aggregation pipeline
const getReviewStatsMap = async (businessIds) => {
    if (!businessIds || businessIds.length === 0) return {};

    const stats = await Review.aggregate([
        { $match: { business: { $in: businessIds } } },
        {
            $group: {
                _id: "$business",
                averageRating: { $avg: "$rating" },
                reviewCount: { $sum: 1 }
            }
        }
    ]);

    const statsMap = {};
    stats.forEach((item) => {
        statsMap[item._id.toString()] = {
            averageRating: Number(item.averageRating.toFixed(1)),
            reviewCount: item.reviewCount
        };
    });
    return statsMap;
};

// @desc    Get all businesses with search, category/city filtering, and pagination
// @route   GET /api/businesses
// @access  Public
const getBusinesses = async (req, res, next) => {
    try {
        const { category, city, search, owner, sort } = req.query;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 9;

        // ── IN-MEMORY FALLBACK ────────────────────────────────
        if (!isDbConnected()) {
            let businesses = demoStore.getBusinesses({ category, search, owner });
            if (city) {
                businesses = businesses.filter((b) => (b.city || "").toLowerCase().includes(city.toLowerCase()));
            }
            const totalCount = businesses.length;
            const startIndex = (page - 1) * limit;
            const paginated = businesses.slice(startIndex, startIndex + limit);

            return res.status(200).json({
                count: paginated.length,
                totalCount,
                page,
                pages: Math.ceil(totalCount / limit) || 1,
                businesses: paginated
            });
        }

        // ── MONGODB MODE ───────────────────────────────────────
        const query = {};

        if (category && category !== "All" && category.trim() !== "") {
            query.category = category.trim();
        }

        if (city && city.trim() !== "") {
            query.city = { $regex: city.trim(), $options: "i" };
        }

        if (owner) {
            query.owner = owner;
        }

        if (search && search.trim() !== "") {
            const q = search.trim();
            query.$or = [
                { name: { $regex: q, $options: "i" } },
                { description: { $regex: q, $options: "i" } },
                { address: { $regex: q, $options: "i" } },
                { city: { $regex: q, $options: "i" } }
            ];
        }

        // Sorting
        let sortOption = { createdAt: -1 };
        if (sort === "name") sortOption = { name: 1 };
        if (sort === "oldest") sortOption = { createdAt: 1 };

        const cacheKey = JSON.stringify({ query, sort, page, limit });
        const payload = await businessService.cached(cacheKey, async () => {
        const totalCount = await Business.countDocuments(query);
        const businesses = await businessService.list(query)
            .populate("owner", "name email phone")
            .sort(sortOption)
            .skip((page - 1) * limit)
            .limit(limit);

        const businessIds = businesses.map((b) => b._id);
        const statsMap = await getReviewStatsMap(businessIds);

        const businessesWithStats = businesses.map((b) => {
            const obj = b.toObject();
            const stat = statsMap[b._id.toString()] || { averageRating: 0, reviewCount: 0 };
            obj.averageRating = stat.averageRating;
            obj.reviewCount = stat.reviewCount;
            return obj;
        });

        // Optional sort by rating in memory if requested
        if (sort === "rating") {
            businessesWithStats.sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0));
        }

        return {
            count: businessesWithStats.length,
            totalCount,
            page,
            pages: Math.ceil(totalCount / limit) || 1,
            businesses: businessesWithStats
        };
        });
        return res.status(200).json(payload);
    } catch (error) {
        next(error);
    }
};

// @desc    Get businesses owned by current seller
// @route   GET /api/businesses/seller/mine
// @access  Private (seller/admin)
const getMyBusinesses = async (req, res, next) => {
    try {
        if (!isDbConnected()) {
            const businesses = demoStore.getBusinesses({ owner: req.user.userId });
            return res.status(200).json({
                count: businesses.length,
                businesses
            });
        }

        const query = req.user.role === "admin" ? {} : { owner: req.user.userId };
        const businesses = await Business.find(query)
            .populate("owner", "name email phone")
            .sort({ createdAt: -1 });

        const businessIds = businesses.map((b) => b._id);
        const statsMap = await getReviewStatsMap(businessIds);

        // Also fetch product counts per business using MongoDB aggregation
        const productCounts = await Product.aggregate([
            { $match: { business: { $in: businessIds } } },
            { $group: { _id: "$business", count: { $sum: 1 } } }
        ]);
        const productCountMap = {};
        productCounts.forEach((p) => {
            productCountMap[p._id.toString()] = p.count;
        });

        const businessesWithStats = businesses.map((b) => {
            const obj = b.toObject();
            const stat = statsMap[b._id.toString()] || { averageRating: 0, reviewCount: 0 };
            obj.averageRating = stat.averageRating;
            obj.reviewCount = stat.reviewCount;
            obj.productCount = productCountMap[b._id.toString()] || 0;
            return obj;
        });

        return res.status(200).json({
            count: businessesWithStats.length,
            businesses: businessesWithStats
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get single business by ID with populated owner, products, and reviews
// @route   GET /api/businesses/:id
// @access  Public
const getBusinessById = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isDbConnected()) {
            const business = demoStore.getBusinessById(id);
            if (!business) {
                return res.status(404).json({ message: "Business not found" });
            }
            return res.status(200).json(business);
        }

        const business = await Business.findById(id).populate("owner", "name email phone");
        if (!business) {
            return res.status(404).json({ message: "Business not found" });
        }

        // Parallel fetch for products, reviews with customer names, and aggregated stats
        const [products, reviews, reviewStats] = await Promise.all([
            Product.find({ business: id }).sort({ createdAt: -1 }),
            Review.find({ business: id }).populate("user", "name email").sort({ createdAt: -1 }),
            Review.getAverageRating(id)
        ]);

        const result = business.toObject();
        result.products = products;
        result.reviews = reviews;
        result.averageRating = reviewStats.averageRating;
        result.reviewCount = reviewStats.reviewCount;

        return res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

// @desc    Create a new business
// @route   POST /api/businesses
// @access  Private (seller/admin)
const createBusiness = async (req, res, next) => {
    try {
        const { name, description, category, address, city, phone, email, image } = req.body;

        if (!name || !description || !category || !address || !phone || !email) {
            return res.status(400).json({
                message: "Please provide all required fields: name, description, category, address, phone, email"
            });
        }

        const validCategories = ["Food", "Medicine", "Carpenter", "Plumber", "Electrician", "Grocery"];
        if (!validCategories.includes(category)) {
            return res.status(400).json({
                message: `Category must be one of: ${validCategories.join(", ")}`
            });
        }

        if (!isDbConnected()) {
            const newBiz = demoStore.createBusiness({
                name: name.trim(),
                description: description.trim(),
                category,
                address: address.trim(),
                city: city ? city.trim() : "Downtown",
                phone: phone.trim(),
                email: email.trim().toLowerCase(),
                image: image || "",
                owner: req.user.userId
            });
            return res.status(201).json({
                message: "Business created successfully",
                business: newBiz
            });
        }

        const business = new Business({
            name: name.trim(),
            description: description.trim(),
            category,
            address: address.trim(),
            city: city ? city.trim() : "Downtown",
            phone: phone.trim(),
            email: email.trim().toLowerCase(),
            image: image || "",
            owner: req.user.userId,
            status: "active"
        });

        await business.save();
        await business.populate("owner", "name email phone");
        await businessService.invalidate();
        publish(events.BUSINESS_CREATED, { id: business.id });

        return res.status(201).json({
            message: "Business created successfully",
            business
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update a business
// @route   PUT /api/businesses/:id
// @access  Private (owner seller or admin only)
const updateBusiness = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, description, category, address, city, phone, email, image, status } = req.body;

        if (!isDbConnected()) {
            const updated = demoStore.updateBusiness(id, req.body, req.user);
            if (!updated) {
                return res.status(404).json({ message: "Business not found or unauthorized" });
            }
            return res.status(200).json({
                message: "Business updated successfully",
                business: updated
            });
        }

        const business = await Business.findById(id);
        if (!business) {
            return res.status(404).json({ message: "Business not found" });
        }

        // Ownership enforcement (Seller can only update their own business, Admin can update any)
        if (business.owner.toString() !== req.user.userId.toString() && req.user.role !== "admin") {
            return res.status(403).json({
                message: "Access denied. You can only update your own businesses."
            });
        }

        if (name) business.name = name.trim();
        if (description) business.description = description.trim();
        if (category) business.category = category;
        if (address) business.address = address.trim();
        if (city) business.city = city.trim();
        if (phone) business.phone = phone.trim();
        if (email) business.email = email.trim().toLowerCase();
        if (image !== undefined) business.image = image;
        if (status) business.status = status;

        await business.save();
        await business.populate("owner", "name email phone");
        await businessService.invalidate();
        publish(events.BUSINESS_UPDATED, { id: business.id });

        return res.status(200).json({
            message: "Business updated successfully",
            business
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete a business
// @route   DELETE /api/businesses/:id
// @access  Private (owner seller or admin only)
const deleteBusiness = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isDbConnected()) {
            const success = demoStore.deleteBusiness(id, req.user);
            if (!success) {
                return res.status(404).json({ message: "Business not found or unauthorized" });
            }
            return res.status(200).json({ message: "Business deleted successfully" });
        }

        const business = await Business.findById(id);
        if (!business) {
            return res.status(404).json({ message: "Business not found" });
        }

        // Ownership enforcement
        if (business.owner.toString() !== req.user.userId.toString() && req.user.role !== "admin") {
            return res.status(403).json({
                message: "Access denied. You can only delete your own businesses."
            });
        }

        // Cascade delete products and reviews for this business
        await Promise.all([
            Business.findByIdAndDelete(id),
            Product.deleteMany({ business: id }),
            Review.deleteMany({ business: id })
        ]);
        await businessService.invalidate();
        publish(events.BUSINESS_DELETED, { id });

        return res.status(200).json({ message: "Business and related data deleted successfully" });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getBusinesses,
    getMyBusinesses,
    getBusinessById,
    createBusiness,
    updateBusiness,
    deleteBusiness
};
