-- AlterTable
ALTER TABLE "SiteSettings" ADD COLUMN     "searchInPages" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "searchInPosts" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "searchPlaceholder" TEXT DEFAULT 'Search...',
ADD COLUMN     "showSearch" BOOLEAN NOT NULL DEFAULT true;
