const express = require("express");
const {
    registerUser,
    loginUser,
    logoutUser,
    getUserProfile,
    updateUserProfile,
    getAdminDashboard
} = require("../controllers/userController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const { checkDbConnected } = require("../middleware/errorMiddleware");

const router = express.Router();

router.use(checkDbConnected);

// Public Routes
// POST /api/users/register
router.post("/register", registerUser);

// POST /api/users/login
router.post("/login", loginUser);

// POST /api/users/logout
router.post("/logout", logoutUser);

// Protected Routes
// GET /api/users/profile (Any authenticated user)
router.get("/profile", protect, getUserProfile);

// PUT /api/users/profile (Update profile)
router.put("/profile", protect, updateUserProfile);

// GET /api/users/admin (Admin role only - legacy route support)
router.get("/admin", protect, authorizeRoles("admin"), getAdminDashboard);

module.exports = router;
