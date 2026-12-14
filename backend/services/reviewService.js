const Review = require("../models/Review");

module.exports = {
    listForBusiness: (businessId) => Review.find({ business: businessId }).populate("user", "name")
};
