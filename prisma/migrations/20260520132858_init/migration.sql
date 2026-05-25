-- AlterTable
ALTER TABLE "FormSubmission" ADD COLUMN     "read" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "readAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Permission" ADD COLUMN     "isVisible" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "RolePermission" ADD COLUMN     "isVisible" BOOLEAN NOT NULL DEFAULT true;
