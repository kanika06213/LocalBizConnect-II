const logger = require("../config/logger");
const { eventBus } = require("../events/eventBus");
const events = require("../events/eventNames");

for (const eventName of Object.values(events)) {
    eventBus.on(eventName, async (payload) => {
        try { logger.info("notification.event_processed", { eventName, entityId: String(payload?.id || "") }); }
        catch (error) { eventBus.emit("error", error); }
    });
}
