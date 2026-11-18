const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
    {
        // Referencing: The customer user who wrote the review
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "Customer user reference is required"]
        },
        // Referencing: The business being reviewed
        business: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Business",
            required: [true, "Business reference is required"]
        },
        rating: {
            type: Number,
            required: [true, "Rating is required"],
            min: [1, "Rating must be at least 1"],
            max: [5, "Rating cannot exceed 5"]
        },
        comment: {
            type: String,
            required: [true, "Review comment is required"],
            trim: true,
            maxlength: [1000, "Comment cannot exceed 1000 characters"]
        }
    },
    {
        timestamps: true
    }
);

// ─────────────────────────────────────────────────────────────
// Indexes and Performance (Syllabus Topic 4.J)
// ─────────────────────────────────────────────────────────────
// Compound Index: Optimizes lookups for reviews of a business by user,
// and enforces efficient querying without loading full collection
reviewSchema.index({ business: 1, user: 1 });

// ─────────────────────────────────────────────────────────────
// Aggregation Pipeline (Syllabus Topic 4.I)
// ─────────────────────────────────────────────────────────────
// Static method: Calculate average rating and review count for a business
reviewSchema.statics.getAverageRating = async function (businessId) {
    const stats = await this.aggregate([
        {
            $match: {
                business: new mongoose.Types.ObjectId(businessId)
            }
        },
        {
            $group: {
                _id: "$business",
                averageRating: { $avg: "$rating" },
                reviewCount: { $sum: 1 }
            }
        }
    ]);

    if (stats.length > 0) {
        return {
            averageRating: Number(stats[0].averageRating.toFixed(1)),
            reviewCount: stats[0].reviewCount
        };
    }

    return {
        averageRating: 0,
        reviewCount: 0
    };
};

module.exports = mongoose.model("Review", reviewSchema);
