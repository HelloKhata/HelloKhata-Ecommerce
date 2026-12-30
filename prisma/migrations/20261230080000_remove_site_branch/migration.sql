-- The ERP now keeps one online branch per business instead of one per website
ALTER TABLE "Site" DROP COLUMN "branchId";
