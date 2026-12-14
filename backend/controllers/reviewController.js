const mongoose = require("mongoose");
const Review = require("../models/Review");
const Business = require("../models/Business");
const demoStore = require("../data/demoStore");
const { publish } = require("../events/eventBus");
const events = require("../events/eventNames");

const isDbConnected = () => mongoose.connection.readyState === 1;

// @desc    Get all reviews for a business
// @route   GET /api/businesses/:businessId/reviews or GET /api/reviews?business=:businessId
// @access  Public
const getBusinessReviews = async (req, res, next) => {
    try {
        const businessId = req.params.businessId || req.query.business;

        if (!businessId) {
            return res.status(400).json({ message: "Business ID is required" });
        }

        if (!isDbConnected()) {
            const data = demoStore.getReviewsByBusiness(businessId);
            return res.status(200).json({
                count: data.reviews.length,
                averageRating: data.averageRating,
                reviewCount: data.reviewCount,
                reviews: data.reviews
            });
        }

        const [reviews, stats] = await Promise.all([
            Review.find({ business: businessId }).populate("user", "name email").sort({ createdAt: -1 }),
            Review.getAverageRating(businessId)
        ]);

        return res.status(200).json({
            count: reviews.length,
            averageRating: stats.averageRating,
            reviewCount: stats.reviewCount,
            reviews
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get reviews written by logged-in user
// @route   GET /api/reviews/my/reviews
// @access  Private
const getMyReviews = async (req, res, next) => {
    try {
        if (!isDbConnected()) {
            const reviews = demoStore.getUserReviews(req.user.userId);
            return res.status(200).json({
                count: reviews.length,
                reviews
            });
        }

        const reviews = await Review.find({ user: req.user.userId })
            .populate("business", "name category address city image")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            count: reviews.length,
            reviews
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Create or update a review for a business
// @route   POST /api/businesses/:businessId/reviews or POST /api/reviews
// @access  Private (customer/admin)
const createReview = async (req, res, next) => {
    try {
        const businessId = req.params.businessId || req.body.business || req.body.businessId;
        const { rating, comment } = req.body;

        if (!businessId) {
            return res.status(400).json({ message: "Business ID is required" });
        }

        if (rating === undefined || !comment || comment.trim() === "") {
            return res.status(400).json({
                message: "Please provide both a numeric rating (1-5) and a review comment"
            });
        }

        const numericRating = Number(rating);
        if (isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
            return res.status(400).json({ message: "Rating must be an integer between 1 and 5" });
        }

        if (!isDbConnected()) {
            const { review, isNew } = demoStore.createOrUpdateReview({
                businessId,
                userId: req.user.userId,
                rating: numericRating,
                comment: comment.trim()
            });

            return res.status(isNew ? 201 : 200).json({
                message: isNew ? "Review submitted successfully" : "Review updated successfully",
                review
            });
        }

        // Verify the business exists
        const business = await Business.findById(businessId);
        if (!business) {
            return res.status(404).json({ message: "Business not found" });
        }

        // Prevent business owner from reviewing their own business
        if (business.owner.toString() === req.user.userId.toString()) {
            return res.status(400).json({
                message: "You cannot review your own business."
            });
        }

        // Check if this user has already reviewed this business
        let review = await Review.findOne({ business: businessId, user: req.user.userId });

        let statusCode = 200;
        let msg = "Review updated successfully";

        if (review) {
            review.rating = numericRating;
            review.comment = comment.trim();
            await review.save();
        } else {
            review = new Review({
                user: req.user.userId,
                business: businessId,
                rating: numericRating,
                comment: comment.trim()
            });
            await review.save();
            publish(events.REVIEW_CREATED, { id: review.id, businessId });
            statusCode = 201;
            msg = "Review submitted successfully";
        }

        await review.populate("user", "name email");

        // Recalculate stats via aggregation
        const stats = await Review.getAverageRating(businessId);

        return res.status(statusCode).json({
            message: msg,
            review,
            averageRating: stats.averageRating,
            reviewCount: stats.reviewCount
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update a review
// @route   PUT /api/reviews/:id
// @access  Private (review author or admin)
const updateReview = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { rating, comment } = req.body;

        if (!isDbConnected()) {
            const updated = demoStore.updateReview(id, { rating, comment });
            if (!updated) {
                return res.status(404).json({ message: "Review not found" });
            }
            return res.status(200).json({
                message: "Review updated successfully",
                review: updated
            });
        }

        const review = await Review.findById(id);
        if (!review) {
            return res.status(404).json({ message: "Review not found" });
        }

        // Verify ownership
        if (review.user.toString() !== req.user.userId.toString() && req.user.role !== "admin") {
            return res.status(403).json({
                message: "Access denied. You can only update your own reviews."
            });
        }

        if (rating !== undefined) {
            const numericRating = Number(rating);
            if (isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
                return res.status(400).json({ message: "Rating must be between 1 and 5" });
            }
            review.rating = numericRating;
        }

        if (comment) review.comment = comment.trim();

        await review.save();
        await review.populate("user", "name email");

        return res.status(200).json({
            message: "Review updated successfully",
            review
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete a review
// @route   DELETE /api/reviews/:id
// @access  Private (review author or admin)
const deleteReview = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isDbConnected()) {
            const success = demoStore.deleteReview(id);
            if (!success) {
                return res.status(404).json({ message: "Review not found" });
            }
            return res.status(200).json({ message: "Review deleted successfully" });
        }

        const review = await Review.findById(id);
        if (!review) {
            return res.status(404).json({ message: "Review not found" });
        }

        // Verify ownership
        if (review.user.toString() !== req.user.userId.toString() && req.user.role !== "admin") {
            return res.status(403).json({
                message: "Access denied. You can only delete your own reviews."
            });
        }

        await Review.findByIdAndDelete(id);

        return res.status(200).json({ message: "Review deleted successfully" });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getBusinessReviews,
    getMyReviews,
    createReview,
    updateReview,
    deleteReview
};
