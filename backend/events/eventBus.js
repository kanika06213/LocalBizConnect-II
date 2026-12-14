const { EventEmitter } = require("events");
const logger = require("../config/logger");

const eventBus = new EventEmitter();
eventBus.setMaxListeners(50);

const publish = (eventName, payload) => {
    logger.info("event.published", { eventName });
    for (const listener of eventBus.listeners(eventName)) {
        Promise.resolve().then(() => listener(payload)).catch((error) => {
            logger.error("event.handler_failed", { eventName, message: error.message });
        });
    }
};

eventBus.on("error", (error) => logger.error("event.handler_failed", { message: error.message }));

module.exports = { eventBus, publish };
