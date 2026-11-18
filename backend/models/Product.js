const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Product name is required"],
            trim: true
        },
        description: {
            type: String,
            required: [true, "Description is required"],
            trim: true
        },
        price: {
            type: Number,
            required: [true, "Price is required"],
            min: [0, "Price cannot be negative"]
        },
        category: {
            type: String,
            required: [true, "Category is required"],
            trim: true
        },
        type: {
            type: String,
            required: [true, "Type is required"],
            enum: {
                values: ["product", "service"],
                message: "Type must be either 'product' or 'service'"
            },
            default: "product"
        },
        // Referencing: Each product belongs to a specific Business
        business: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Business",
            required: [true, "Business reference is required"]
        },
        image: {
            type: String,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

// ─────────────────────────────────────────────────────────────
// Indexes and Performance (Syllabus Topic 4.J)
// ─────────────────────────────────────────────────────────────
// 1. Single-field Index: Speeds up finding all products for a specific business
productSchema.index({ business: 1 });

// 2. Compound Index: Accelerates filtering products by category and sorting by price
productSchema.index({ category: 1, price: 1 });

// ─────────────────────────────────────────────────────────────
// Static Model Methods (Syllabus Topic 4.M)
// ─────────────────────────────────────────────────────────────
// Static method: Find all products/services offered by a business
productSchema.statics.findByBusiness = function (businessId) {
    return this.find({ business: businessId }).sort({ createdAt: -1 });
};

module.exports = mongoose.model("Product", productSchema);
