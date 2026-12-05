"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UnauthorizedError = void 0;
const AppErrors_1 = require("./AppErrors");
class UnauthorizedError extends AppErrors_1.AppError {
    constructor(message = "Authentication is required") {
        super(message, 401);
    }
}
exports.UnauthorizedError = UnauthorizedError;
//# sourceMappingURL=UnauthorizedError.js.map