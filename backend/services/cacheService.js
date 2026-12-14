const Redis = require("ioredis");
const logger = require("../config/logger");

let client;
let initialized = false;
let clientFactory = (url, options) => new Redis(url, options);

const getClient = () => {
    if (initialized) return client;
    initialized = true;
    if (!process.env.REDIS_URL) return null;
    client = clientFactory(process.env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1, retryStrategy: () => null, enableOfflineQueue: false, connectTimeout: 1000 });
    client.on("error", (error) => logger.warn("redis.error", { message: error.message }));
    client.connect().catch((error) => logger.warn("redis.unavailable", { message: error.message }));
    return client;
};

const getOrLoad = async (key, ttlSeconds, loader) => {
    const redis = getClient();
    if (redis) {
        try {
            const cached = await redis.get(key);
            if (cached !== null) {
                logger.debug("cache.hit", { key });
                return JSON.parse(cached);
            }
            logger.debug("cache.miss", { key });
        } catch (error) {
            logger.warn("cache.read_failed", { message: error.message });
        }
    }
    const result = await loader();
    if (redis) {
        try { await redis.set(key, JSON.stringify(result), "EX", ttlSeconds); }
        catch (error) { logger.warn("cache.write_failed", { message: error.message }); }
    }
    return result;
};

const invalidate = async (...patterns) => {
    const redis = getClient();
    if (!redis) return;
    for (const pattern of patterns) {
        try {
            const keys = await redis.keys(pattern);
            if (keys.length) await redis.del(...keys);
        } catch (error) { logger.warn("cache.invalidate_failed", { message: error.message }); }
    }
};

const close = async () => { if (client) await client.quit().catch(() => {}); client = undefined; initialized = false; };

const useClientFactory = (factory) => { clientFactory = factory; client = undefined; initialized = false; };

module.exports = { getOrLoad, invalidate, close, useClientFactory };
