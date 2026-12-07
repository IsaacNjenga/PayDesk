"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.removePaymentCustomerData = removePaymentCustomerData;
const mongoose_1 = __importDefault(require("mongoose"));
const legacyCustomerFields = {
    $or: [{ customer: { $exists: true } }, { email: { $exists: true } }],
};
async function removePaymentCustomerData() {
    const database = mongoose_1.default.connection.db;
    if (!database)
        throw new Error("Database connection is not available");
    const existingCollections = new Set((await database.listCollections({}, { nameOnly: true }).toArray()).map((collection) => collection.name));
    const customerDataCollections = ["payment_links", "transactions"];
    for (const collectionName of customerDataCollections) {
        if (!existingCollections.has(collectionName))
            continue;
        await database
            .collection(collectionName)
            .updateMany(legacyCustomerFields, {
            $unset: { customer: "", email: "" },
        });
    }
}
//# sourceMappingURL=removePaymentCustomerData.js.map