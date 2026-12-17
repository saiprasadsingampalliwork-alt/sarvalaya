-- Staff roles: owners can do everything and manage staff; staff use only the sections they are given.
CREATE TYPE "StaffRole" AS ENUM ('OWNER', 'STAFF');

ALTER TABLE "StaffUser" ADD COLUMN "role" "StaffRole" NOT NULL DEFAULT 'STAFF';
ALTER TABLE "StaffUser" ADD COLUMN "sections" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Everyone who already has an account could use the whole panel, so they all become owners.
UPDATE "StaffUser" SET "role" = 'OWNER';
