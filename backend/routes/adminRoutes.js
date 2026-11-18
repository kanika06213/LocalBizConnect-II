const express = require("express");
const {
    getAdminDashboard,
    getAdminUsers,
    updateUserRole,
    deleteUser
} = require("../controllers/userController");
const { getBusinesses, deleteBusiness } = require("../controllers/businessController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const { checkDbConnected } = require("../middleware/errorMiddleware");

const router = express.Router();

router.use(checkDbConnected);
// All admin routes require authentication and admin role
router.use(protect);
router.use(authorizeRoles("admin"));

// GET /api/admin/stats
router.get("/stats", getAdminDashboard);

// GET /api/admin/users
router.get("/users", getAdminUsers);

// PUT /api/admin/users/:id/role
router.put("/users/:id/role", updateUserRole);

// DELETE /api/admin/users/:id
router.delete("/users/:id", deleteUser);

// GET /api/admin/businesses
router.get("/businesses", getBusinesses);

// DELETE /api/admin/businesses/:id
router.delete("/businesses/:id", deleteBusiness);

module.exports = router;
