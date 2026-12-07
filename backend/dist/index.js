"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = __importDefault(require("./app"));
const db_1 = require("./config/db");
const env_1 = require("./config/env");
const removePaymentCustomerData_1 = require("./migrations/removePaymentCustomerData");
async function startServer() {
    await (0, db_1.connectToDB)();
    await (0, removePaymentCustomerData_1.removePaymentCustomerData)();
    const port = Number(env_1.env.PORT);
    app_1.default.listen(port, () => {
        console.log(`PayDesk API listening on port ${port}`);
    });
}
void startServer().catch((error) => {
    console.error("Failed to start PayDesk API:", error);
    process.exitCode = 1;
});
//# sourceMappingURL=index.js.map