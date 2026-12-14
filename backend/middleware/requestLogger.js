const morgan = require("morgan");
const logger = require("../config/logger");

morgan.token("safe-url", (req) => (req.originalUrl || req.url).split("?")[0]);

module.exports = morgan((tokens, req, res) => JSON.stringify({
    method: tokens.method(req, res),
    endpoint: tokens["safe-url"](req, res),
    statusCode: Number(tokens.status(req, res)),
    responseTimeMs: Number(tokens["response-time"](req, res))
}), { stream: { write: (message) => logger.info("http.request", JSON.parse(message)) } });
