const Product = require("../models/Product");
const cache = require("./cacheService");

module.exports = {
    list: (query) => Product.find(query).populate("business", "name city category").sort({ createdAt: -1 }),
    cached: (key, loader) => cache.getOrLoad(`products:${key}`, Number(process.env.CACHE_TTL_SECONDS) || 60, loader),
    invalidate: () => cache.invalidate("products:*")
};
