const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");
const Business = require("../models/Business");
const Product = require("../models/Product");
const Review = require("../models/Review");
const demoStore = require("../data/demoStore");
const { publish } = require("../events/eventBus");
const events = require("../events/eventNames");

const isDbConnected = () => mongoose.connection.readyState === 1;

// Helper to generate signed JWT (password is NEVER included)
const generateToken = (userId, role) => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not configured");
    }
    return jwt.sign(
        { userId, role },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
};

// @desc    Register a new user (customer or seller only)
// @route   POST /api/users/register
// @access  Public
const registerUser = async (req, res, next) => {
    try {
        const { name, email, password, role, phone, address } = req.body;

        // Validation: Required fields
        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Please provide name, email, and password"
            });
        }

        // Email format validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                message: "Please provide a valid email address"
            });
        }

        // Password length guard
        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters"
            });
        }

        // Prevent public admin registration
        if (role && role.toLowerCase() === "admin") {
            return res.status(400).json({
                message: "Public registration as admin is not permitted"
            });
        }

        // Allowed public roles: customer (default) or seller
        let userRole = "customer";
        if (role) {
            const normalizedRole = role.toLowerCase().trim();
            if (["customer", "seller"].includes(normalizedRole)) {
                userRole = normalizedRole;
            } else {
                return res.status(400).json({
                    message: "Role must be either 'customer' or 'seller'"
                });
            }
        }

        const normalizedEmail = email.toLowerCase().trim();

        // ── IN-MEMORY FALLBACK ────────────────────────────────
        if (!isDbConnected()) {
            const existingUser = demoStore.findUserByEmail(normalizedEmail);
            if (existingUser) {
                return res.status(409).json({
                    message: "Email already registered. Please log in instead."
                });
            }

            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);

            const newUser = demoStore.createUser({
                name: name.trim(),
                email: normalizedEmail,
                password: hashedPassword,
                role: userRole
            });

            const token = generateToken(newUser._id, newUser.role);

            return res.status(201).json({
                message: "User registered successfully",
                token,
                user: {
                    _id: newUser._id,
                    id: newUser.id || newUser._id,
                    name: newUser.name,
                    email: newUser.email,
                    role: newUser.role
                }
            });
        }

        // ── MONGODB MODE ───────────────────────────────────────
        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered. Please log in instead."
            });
        }

        const user = new User({
            name: name.trim(),
            email: normalizedEmail,
            password: password, // Pre-save hook hashes this
            role: userRole,
            phone: phone ? phone.trim() : "",
            address: address ? address.trim() : ""
        });

        await user.save();
        publish(events.USER_REGISTERED, { id: user.id, role: user.role });

        const token = generateToken(user._id, user.role);

        return res.status(201).json({
            message: "User registered successfully",
            token,
            user: {
                _id: user._id,
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                phone: user.phone,
                address: user.address
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Login user and return JWT
// @route   POST /api/users/login
// @access  Public
const loginUser = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Please provide email and password"
            });
        }

        const normalizedEmail = email.toLowerCase().trim();

        // ── IN-MEMORY FALLBACK ────────────────────────────────
        if (!isDbConnected()) {
            const user = demoStore.findUserByEmail(normalizedEmail);
            if (!user) {
                return res.status(401).json({
                    message: "Invalid email or password"
                });
            }

            const isPasswordMatch = await bcrypt.compare(password, user.password);
            if (!isPasswordMatch) {
                return res.status(401).json({
                    message: "Invalid email or password"
                });
            }

            const token = generateToken(user._id, user.role);

            return res.status(200).json({
                message: "Login successful",
                token,
                user: {
                    _id: user._id,
                    id: user.id || user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role
                }
            });
        }

        // ── MONGODB MODE ───────────────────────────────────────
        const user = await User.findOne({ email: normalizedEmail });
        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isPasswordMatch = await user.matchPassword(password);
        if (!isPasswordMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = generateToken(user._id, user.role);

        return res.status(200).json({
            message: "Login successful",
            token,
            user: {
                _id: user._id,
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                phone: user.phone || "",
                address: user.address || ""
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Logout user
// @route   POST /api/users/logout
// @access  Public
const logoutUser = async (req, res) => {
    return res.status(200).json({
        message: "Logged out successfully"
    });
};

// @desc    Get logged-in user's profile
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = async (req, res, next) => {
    try {
        if (!isDbConnected()) {
            const user = demoStore.findUserById(req.user.userId);
            if (!user) {
                return res.status(404).json({ message: "User profile not found" });
            }
            return res.status(200).json({
                message: "Profile retrieved successfully",
                user: {
                    _id: user._id,
                    id: user.id || user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    createdAt: user.createdAt
                }
            });
        }

        const user = await User.findById(req.user.userId).select("-password");
        if (!user) {
            return res.status(404).json({ message: "User profile not found" });
        }

        return res.status(200).json({
            message: "Profile retrieved successfully",
            user
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = async (req, res, next) => {
    try {
        const { name, phone, address, password } = req.body;

        if (!isDbConnected()) {
            return res.status(200).json({
                message: "Profile updated successfully (demo)",
                user: { ...req.user, name }
            });
        }

        const user = await User.findById(req.user.userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (name) user.name = name.trim();
        if (phone !== undefined) user.phone = phone.trim();
        if (address !== undefined) user.address = address.trim();
        if (password) {
            if (password.length < 6) {
                return res.status(400).json({ message: "Password must be at least 6 characters" });
            }
            user.password = password; // Pre-save hook will hash since modified
        }

        const updated = await user.save();

        return res.status(200).json({
            message: "Profile updated successfully",
            user: {
                _id: updated._id,
                name: updated.name,
                email: updated.email,
                role: updated.role,
                phone: updated.phone,
                address: updated.address
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Admin-only dashboard overview & statistics (using Aggregation)
// @route   GET /api/users/admin or GET /api/admin/stats
// @access  Private (admin only)
const getAdminDashboard = async (req, res, next) => {
    try {
        if (!isDbConnected()) {
            const overview = demoStore.getUserStats();
            return res.status(200).json({
                message: "Welcome to the admin dashboard",
                stats: overview.stats,
                recentUsers: overview.recentUsers
            });
        }

        // MongoDB Aggregation & Parallel Counting
        const [
            totalUsers,
            totalCustomers,
            totalSellers,
            totalBusinesses,
            totalProducts,
            totalReviews,
            recentUsers,
            categoryStats
        ] = await Promise.all([
            User.countDocuments(),
            User.countDocuments({ role: "customer" }),
            User.countDocuments({ role: "seller" }),
            Business.countDocuments(),
            Product.countDocuments(),
            Review.countDocuments(),
            User.find().select("-password").sort({ createdAt: -1 }).limit(5),
            Business.getCategoryCounts()
        ]);

        return res.status(200).json({
            message: "Welcome to the admin dashboard",
            stats: {
                totalUsers,
                totalCustomers,
                totalSellers,
                totalBusinesses,
                totalProducts,
                totalReviews,
                categoryStats
            },
            recentUsers
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Admin: Get all users with pagination and search
// @route   GET /api/admin/users
// @access  Private (admin only)
const getAdminUsers = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const search = req.query.search || "";
        const role = req.query.role || "";

        const query = {};
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: "i" } },
                { email: { $regex: search, $options: "i" } }
            ];
        }
        if (role) {
            query.role = role;
        }

        const totalCount = await User.countDocuments(query);
        const users = await User.find(query)
            .select("-password")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        return res.status(200).json({
            users,
            page,
            pages: Math.ceil(totalCount / limit) || 1,
            totalCount
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Admin: Update user role
// @route   PUT /api/admin/users/:id/role
// @access  Private (admin only)
const updateUserRole = async (req, res, next) => {
    try {
        const { role } = req.body;
        if (!["customer", "seller", "admin"].includes(role)) {
            return res.status(400).json({ message: "Invalid role specified" });
        }

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        user.role = role;
        await user.save();

        return res.status(200).json({
            message: `User role updated to ${role}`,
            user: { _id: user._id, name: user.name, email: user.email, role: user.role }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Admin: Delete a user
// @route   DELETE /api/admin/users/:id
// @access  Private (admin only)
const deleteUser = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Prevent admin from deleting themselves
        if (user._id.toString() === req.user.userId.toString()) {
            return res.status(400).json({ message: "Cannot delete your own admin account" });
        }

        await User.findByIdAndDelete(req.params.id);
        return res.status(200).json({ message: "User deleted successfully" });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    registerUser,
    loginUser,
    logoutUser,
    getUserProfile,
    updateUserProfile,
    getAdminDashboard,
    getAdminUsers,
    updateUserRole,
    deleteUser
};
