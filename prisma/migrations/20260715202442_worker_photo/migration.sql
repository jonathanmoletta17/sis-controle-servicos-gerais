-- AlterTable
ALTER TABLE "Worker" ADD COLUMN     "photoFileId" TEXT;

-- AddForeignKey
ALTER TABLE "Worker" ADD CONSTRAINT "Worker_photoFileId_fkey" FOREIGN KEY ("photoFileId") REFERENCES "FileObject"("id") ON DELETE SET NULL ON UPDATE CASCADE;
