const mongoose = require("mongoose");
const Product = require("../models/Product");
const Business = require("../models/Business");
const demoStore = require("../data/demoStore");
const productService = require("../services/productService");
const { publish } = require("../events/eventBus");
const events = require("../events/eventNames");

const isDbConnected = () => mongoose.connection.readyState === 1;

// @desc    Get all products with search, category/type filter, and pagination
// @route   GET /api/products
// @access  Public
const getProducts = async (req, res, next) => {
    try {
        const { category, type, search, businessId, minPrice, maxPrice, sort } = req.query;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 12;

        if (!isDbConnected()) {
            let products = demoStore.getProducts({ category, search, businessId, type });
            const totalCount = products.length;
            const startIndex = (page - 1) * limit;
            const paginated = products.slice(startIndex, startIndex + limit);

            return res.status(200).json({
                count: paginated.length,
                totalCount,
                page,
                pages: Math.ceil(totalCount / limit) || 1,
                products: paginated
            });
        }

        const query = {};

        if (category && category !== "All" && category.trim() !== "") {
            query.category = category.trim();
        }

        if (type && ["product", "service"].includes(type.toLowerCase())) {
            query.type = type.toLowerCase();
        }

        if (businessId) {
            query.business = businessId;
        }

        if (minPrice !== undefined || maxPrice !== undefined) {
            query.price = {};
            if (minPrice !== undefined && !isNaN(minPrice)) query.price.$gte = Number(minPrice);
            if (maxPrice !== undefined && !isNaN(maxPrice)) query.price.$lte = Number(maxPrice);
        }

        if (search && search.trim() !== "") {
            const q = search.trim();
            query.$or = [
                { name: { $regex: q, $options: "i" } },
                { description: { $regex: q, $options: "i" } }
            ];
        }

        let sortOption = { createdAt: -1 };
        if (sort === "price-low") sortOption = { price: 1 };
        if (sort === "price-high") sortOption = { price: -1 };
        if (sort === "name") sortOption = { name: 1 };

        const cacheKey = JSON.stringify({ query, sort, page, limit });
        const payload = await productService.cached(cacheKey, async () => {
        const totalCount = await Product.countDocuments(query);
        const products = await productService.list(query)
            .populate("business", "name category address city phone image")
            .sort(sortOption)
            .skip((page - 1) * limit)
            .limit(limit);

        return {
            count: products.length,
            totalCount,
            page,
            pages: Math.ceil(totalCount / limit) || 1,
            products
        };
        });
        return res.status(200).json(payload);
    } catch (error) {
        next(error);
    }
};

// @desc    Get single product by ID
// @route   GET /api/products/:id
// @access  Public
const getProductById = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isDbConnected()) {
            const product = demoStore.getProductById(id);
            if (!product) {
                return res.status(404).json({ message: "Product not found" });
            }
            return res.status(200).json(product);
        }

        const product = await Product.findById(id).populate("business", "name category address city phone image owner");
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        return res.status(200).json(product);
    } catch (error) {
        next(error);
    }
};

// @desc    Get all products for a specific business
// @route   GET /api/businesses/:businessId/products
// @access  Public
const getBusinessProducts = async (req, res, next) => {
    try {
        const { businessId } = req.params;

        if (!isDbConnected()) {
            const products = demoStore.getProducts({ businessId });
            return res.status(200).json({
                count: products.length,
                products
            });
        }

        const products = await Product.findByBusiness(businessId);
        return res.status(200).json({
            count: products.length,
            products
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Create a product or service
// @route   POST /api/products
// @access  Private (seller/admin)
const createProduct = async (req, res, next) => {
    try {
        const { name, description, price, category, type, image, business } = req.body;

        if (!name || !description || price === undefined || !category || !business) {
            return res.status(400).json({
                message: "Please provide: name, description, price, category, and business ID"
            });
        }

        if (Number(price) < 0) {
            return res.status(400).json({ message: "Price cannot be negative" });
        }

        if (!isDbConnected()) {
            const newProduct = demoStore.createProduct({
                name: name.trim(),
                description: description.trim(),
                price: Number(price),
                category: category.trim(),
                type: type || "product",
                image: image || "",
                business
            });
            return res.status(201).json({
                message: "Product created successfully",
                product: newProduct
            });
        }

        // Verify the business exists and user is owner or admin
        const targetBusiness = await Business.findById(business);
        if (!targetBusiness) {
            return res.status(404).json({ message: "Referenced business does not exist" });
        }

        if (targetBusiness.owner.toString() !== req.user.userId.toString() && req.user.role !== "admin") {
            return res.status(403).json({
                message: "Access denied. You can only add products to businesses you own."
            });
        }

        const product = new Product({
            name: name.trim(),
            description: description.trim(),
            price: Number(price),
            category: category.trim(),
            type: type && ["product", "service"].includes(type.toLowerCase()) ? type.toLowerCase() : "product",
            image: image || "",
            business
        });

        await product.save();
        await product.populate("business", "name category address city");
        await productService.invalidate();
        publish(events.PRODUCT_CREATED, { id: product.id });

        return res.status(201).json({
            message: "Product created successfully",
            product
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update a product or service
// @route   PUT /api/products/:id
// @access  Private (seller/admin)
const updateProduct = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, description, price, category, type, image } = req.body;

        if (!isDbConnected()) {
            const updated = demoStore.updateProduct(id, req.body, req.user);
            if (!updated) {
                return res.status(404).json({ message: "Product not found or unauthorized" });
            }
            return res.status(200).json({
                message: "Product updated successfully",
                product: updated
            });
        }

        const product = await Product.findById(id).populate("business");
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        // Verify ownership: seller must own the parent business (or be admin)
        if (
            product.business &&
            product.business.owner &&
            product.business.owner.toString() !== req.user.userId.toString() &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                message: "Access denied. You can only update products belonging to your businesses."
            });
        }

        if (name) product.name = name.trim();
        if (description) product.description = description.trim();
        if (price !== undefined) {
            if (Number(price) < 0) return res.status(400).json({ message: "Price cannot be negative" });
            product.price = Number(price);
        }
        if (category) product.category = category.trim();
        if (type && ["product", "service"].includes(type.toLowerCase())) product.type = type.toLowerCase();
        if (image !== undefined) product.image = image;

        await product.save();
        await productService.invalidate();
        publish(events.PRODUCT_UPDATED, { id: product.id });

        return res.status(200).json({
            message: "Product updated successfully",
            product
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete a product or service
// @route   DELETE /api/products/:id
// @access  Private (seller/admin)
const deleteProduct = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isDbConnected()) {
            const success = demoStore.deleteProduct(id, req.user);
            if (!success) {
                return res.status(404).json({ message: "Product not found or unauthorized" });
            }
            return res.status(200).json({ message: "Product deleted successfully" });
        }

        const product = await Product.findById(id).populate("business");
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        if (
            product.business &&
            product.business.owner &&
            product.business.owner.toString() !== req.user.userId.toString() &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                message: "Access denied. You can only delete products belonging to your businesses."
            });
        }

        await Product.findByIdAndDelete(id);
        await productService.invalidate();
        publish(events.PRODUCT_DELETED, { id });

        return res.status(200).json({ message: "Product deleted successfully" });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getProducts,
    getProductById,
    getBusinessProducts,
    createProduct,
    updateProduct,
    deleteProduct
};
