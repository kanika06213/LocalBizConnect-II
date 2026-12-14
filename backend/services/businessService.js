const Business = require("../models/Business");
const cache = require("./cacheService");

module.exports = {
    list: (query) => Business.find(query).sort({ createdAt: -1 }),
    cached: (key, loader) => cache.getOrLoad(`businesses:${key}`, Number(process.env.CACHE_TTL_SECONDS) || 60, loader),
    invalidate: () => cache.invalidate("businesses:*")
};
