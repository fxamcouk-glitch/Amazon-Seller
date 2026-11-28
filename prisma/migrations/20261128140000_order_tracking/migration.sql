-- A private link per order for its tracking page, and when the "on its way" email was sent.
ALTER TABLE "Order" ADD COLUMN "trackToken" TEXT,
ADD COLUMN "shippedEmailSentAt" TIMESTAMP(3);
CREATE UNIQUE INDEX "Order_trackToken_key" ON "Order"("trackToken");
