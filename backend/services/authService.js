const bcrypt = require("bcryptjs");

module.exports = {
    comparePassword: (password, hash) => bcrypt.compare(password, hash)
};
