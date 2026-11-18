const express = require("express");
const {
    getBusinessReviews,
    getMyReviews,
    createReview,
    updateReview,
    deleteReview
} = require("../controllers/reviewController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const { checkDbConnected } = require("../middleware/errorMiddleware");

const router = express.Router();

router.use(checkDbConnected);

// GET /api/reviews?business=:businessId
router.get("/", getBusinessReviews);

// GET /api/reviews/my/reviews
router.get("/my/reviews", protect, getMyReviews);

// POST /api/reviews
router.post("/", protect, authorizeRoles("customer", "admin"), createReview);

// PUT /api/reviews/:id
router.put("/:id", protect, authorizeRoles("customer", "admin"), updateReview);

// DELETE /api/reviews/:id
router.delete("/:id", protect, authorizeRoles("customer", "admin"), deleteReview);

module.exports = router;
