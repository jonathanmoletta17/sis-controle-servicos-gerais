ALTER TABLE "IndividualAllocation"
ADD COLUMN "voidedAt" TIMESTAMP(3),
ADD COLUMN "voidReason" TEXT;

CREATE INDEX "IndividualAllocation_voidedAt_idx"
ON "IndividualAllocation"("voidedAt");
