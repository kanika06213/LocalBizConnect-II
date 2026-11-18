const mongoose = require("mongoose");

const businessSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Business name is required"],
            trim: true
        },
        description: {
            type: String,
            required: [true, "Description is required"],
            trim: true
        },
        category: {
            type: String,
            required: [true, "Category is required"],
            enum: {
                values: [
                    "Food",
                    "Medicine",
                    "Carpenter",
                    "Plumber",
                    "Electrician",
                    "Grocery"
                ],
                message: "Category must be one of: Food, Medicine, Carpenter, Plumber, Electrician, Grocery"
            }
        },
        address: {
            type: String,
            required: [true, "Address is required"],
            trim: true
        },
        city: {
            type: String,
            required: [true, "City is required"],
            trim: true,
            default: "Downtown"
        },
        phone: {
            type: String,
            required: [true, "Phone number is required"],
            trim: true
        },
        email: {
            type: String,
            required: [true, "Email is required"],
            trim: true,
            lowercase: true
        },
        // Referencing: Each business references the seller User document
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        image: {
            type: String,
            default: ""
        },
        status: {
            type: String,
            enum: ["active", "inactive", "pending"],
            default: "active"
        }
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    }
);

// ─────────────────────────────────────────────────────────────
// Indexes and Performance (Syllabus Topic 4.J)
// ─────────────────────────────────────────────────────────────
// 1. Text Index: Enables full-text search across business name, description, address, and city
businessSchema.index({ name: "text", description: "text", address: "text", city: "text" });

// 2. Compound Index: Accelerates multi-filter queries combining category and city
businessSchema.index({ category: 1, city: 1 });

// 3. Single-field Index: Accelerates seller dashboard queries filtering by owner
businessSchema.index({ owner: 1 });

// ─────────────────────────────────────────────────────────────
// Virtual Properties (Syllabus Topic 4.L)
// ─────────────────────────────────────────────────────────────
// Virtual populate for reviews associated with this business (not stored in DB, populated on demand)
businessSchema.virtual("reviews", {
    ref: "Review",
    localField: "_id",
    foreignField: "business"
});

// Virtual populate for products associated with this business
businessSchema.virtual("products", {
    ref: "Product",
    localField: "_id",
    foreignField: "business"
});

// ─────────────────────────────────────────────────────────────
// Static Model Methods (Syllabus Topic 4.M)
// ─────────────────────────────────────────────────────────────
// Static method: Find businesses by category
businessSchema.statics.findByCategory = function (category) {
    return this.find({ category, status: "active" }).populate("owner", "name email");
};

// Static method: Find businesses by city
businessSchema.statics.findByCity = function (city) {
    return this.find({ city: new RegExp(city, "i"), status: "active" }).populate("owner", "name email");
};

// Static method: Aggregate business count grouped by category
businessSchema.statics.getCategoryCounts = async function () {
    return await this.aggregate([
        { $match: { status: "active" } },
        { $group: { _id: "$category", count: { $sum: 1 } } },
        { $sort: { count: -1 } }
    ]);
};

module.exports = mongoose.model("Business", businessSchema);
