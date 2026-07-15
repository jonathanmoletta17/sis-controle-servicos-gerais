-- AlterTable
ALTER TABLE "IndividualAllocation" ADD COLUMN "proofFileId" TEXT,
ADD COLUMN "receiptConfirmedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Worker" ADD COLUMN "cpfHash" TEXT,
ADD COLUMN "cpfLast4" TEXT,
ADD COLUMN "notes" TEXT;

-- CreateIndex
CREATE INDEX "IndividualAllocation_proofFileId_idx" ON "IndividualAllocation"("proofFileId");

-- CreateIndex
CREATE UNIQUE INDEX "Worker_cpfHash_key" ON "Worker"("cpfHash");

-- AddForeignKey
ALTER TABLE "IndividualAllocation" ADD CONSTRAINT "IndividualAllocation_proofFileId_fkey" FOREIGN KEY ("proofFileId") REFERENCES "FileObject"("id") ON DELETE SET NULL ON UPDATE CASCADE;
