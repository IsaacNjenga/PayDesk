import app from "./app";
import { connectToDB } from "./config/db";
import { env } from "./config/env";
import { removePaymentCustomerData } from "./migrations/removePaymentCustomerData";

async function startServer(): Promise<void> {
  await connectToDB();
  await removePaymentCustomerData();

  const port = Number(env.PORT);
  app.listen(port, () => {
    console.log(`PayDesk API listening on port ${port}`);
  });
}

void startServer().catch((error: unknown) => {
  console.error("Failed to start PayDesk API:", error);
  process.exitCode = 1;
});