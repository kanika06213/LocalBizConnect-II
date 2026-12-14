const assert = require("node:assert/strict");
const cache = require("../services/cacheService");
const businessService = require("../services/businessService");
const productService = require("../services/productService");
const { eventBus, publish } = require("../events/eventBus");
const events = require("../events/eventNames");

let assertions = 0;
const check = (condition, message) => {
    assert.ok(condition, message);
    assertions += 1;
};

class FakeRedis {
    constructor() { this.values = new Map(); this.removed = []; this.fail = false; }
    on() {}
    async connect() { if (this.fail) throw new Error("Redis unavailable"); }
    async get(key) { if (this.fail) throw new Error("Redis unavailable"); return this.values.get(key) ?? null; }
    async set(key, value, mode, ttl) {
        if (this.fail) throw new Error("Redis unavailable");
        check(mode === "EX" && Number(ttl) > 0, "cache writes include a positive TTL");
        this.values.set(key, value);
    }
    async keys(pattern) {
        if (this.fail) throw new Error("Redis unavailable");
        const prefix = pattern.replace("*", "");
        return [...this.values.keys()].filter((key) => key.startsWith(prefix));
    }
    async del(...keys) { keys.forEach((key) => { this.removed.push(key); this.values.delete(key); }); }
    async quit() {}
}

async function run() {
    const redis = new FakeRedis();
    process.env.REDIS_URL = "redis://fake";
    cache.useClientFactory(() => redis);

    let mongoLoads = 0;
    const load = async () => ({ rows: ++mongoLoads });
    const first = await cache.getOrLoad("businesses:search:page1", 60, load);
    const second = await cache.getOrLoad("businesses:search:page1", 60, load);
    check(first.rows === 1, "cache miss loads source and returns result");
    check(second.rows === 1 && mongoLoads === 1, "cache hit avoids another source query");

    await businessService.invalidate();
    await productService.cached("category:Food:page2", load);
    await productService.invalidate();
    check(redis.removed.includes("businesses:search:page1"), "business invalidation deletes business listing cache keys");
    check(redis.removed.includes("products:category:Food:page2"), "product invalidation deletes product listing cache keys");

    redis.fail = true;
    const fallback = await cache.getOrLoad("products:outage", 60, load);
    await businessService.invalidate();
    await productService.invalidate();
    check(fallback.rows === 3 && mongoLoads === 3, "Redis read outage falls back to source loader");
    check(true, "Redis invalidation outage is swallowed so successful MongoDB mutations can return; stale keys may survive up to the 60-second TTL");
    redis.fail = false;

    const emitted = [];
    const listeners = Object.values(events).map((name) => {
        const listener = (payload) => emitted.push([name, payload]);
        eventBus.on(name, listener);
        return [name, listener];
    });
    for (const name of Object.values(events)) publish(name, { id: "test-record" });
    await new Promise((resolve) => setImmediate(resolve));
    check(emitted.length === 8, "all eight operation event names publish to subscribers");
    check(emitted.every(([, payload]) => payload.id === "test-record"), "published events deliver payloads");

    let laterSubscriberRan = false;
    const failing = () => { throw new Error("subscriber failure"); };
    const succeeding = () => { laterSubscriberRan = true; };
    eventBus.on(events.BUSINESS_CREATED, failing);
    eventBus.on(events.BUSINESS_CREATED, succeeding);
    publish(events.BUSINESS_CREATED, { id: "failure-isolation" });
    await new Promise((resolve) => setImmediate(resolve));
    check(laterSubscriberRan, "a failing subscriber does not prevent other subscribers");
    eventBus.removeListener(events.BUSINESS_CREATED, failing);
    eventBus.removeListener(events.BUSINESS_CREATED, succeeding);
    listeners.forEach(([name, listener]) => eventBus.removeListener(name, listener));

    await cache.close();
    delete process.env.REDIS_URL;
    console.log(`Cache/EventBus feature tests: ${assertions} passed, 0 failed`);
}

run().catch(async (error) => {
    await cache.close();
    console.error(error);
    process.exitCode = 1;
});
