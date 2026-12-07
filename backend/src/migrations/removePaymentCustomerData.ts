import mongoose from "mongoose";

const legacyCustomerFields = {
  $or: [{ customer: { $exists: true } }, { email: { $exists: true } }],
};

export async function removePaymentCustomerData(): Promise<void> {
  const database = mongoose.connection.db;
  if (!database) throw new Error("Database connection is not available");

  const existingCollections = new Set(
    (await database.listCollections({}, { nameOnly: true }).toArray()).map(
      (collection) => collection.name,
    ),
  );
  const customerDataCollections = ["payment_links", "transactions"];

  for (const collectionName of customerDataCollections) {
    if (!existingCollections.has(collectionName)) continue;
    await database
      .collection(collectionName)
      .updateMany(legacyCustomerFields, {
        $unset: { customer: "", email: "" },
      });
  }
}
