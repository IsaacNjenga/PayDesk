"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConflictError = void 0;
const AppErrors_1 = require("./AppErrors");
class ConflictError extends AppErrors_1.AppError {
    constructor(message = "The requested resource already exists") {
        super(message, 409);
    }
}
exports.ConflictError = ConflictError;
//# sourceMappingURL=ConflictError.js.map