CREATE EXTENSION IF NOT EXISTS postgis;
CREATE TYPE "RoleName" AS ENUM ('COMMUTER', 'CONTRIBUTOR', 'MODERATOR', 'DATA_MANAGER', 'ADMIN');
CREATE TYPE "VerificationStatus" AS ENUM ('SAMPLE', 'UNVERIFIED', 'COMMUNITY_CONFIRMED', 'OFFICIALLY_VERIFIED');
CREATE TYPE "ReportStatus" AS ENUM ('PENDING', 'UNDER_REVIEW', 'COMMUNITY_CONFIRMED', 'OFFICIALLY_VERIFIED', 'DISPUTED', 'RESOLVED', 'EXPIRED');
CREATE TYPE "ReportCategory" AS ENUM ('FLOODING', 'ROAD_CLOSURE', 'HEAVY_TRAFFIC', 'DIVERSION', 'TERMINAL_CHANGE', 'AVAILABILITY', 'WRONG_ROUTE_INFO', 'FARE_DISCREPANCY');
CREATE TABLE "User" (
  "id" UUID NOT NULL,
  "email" TEXT NOT NULL,
  "displayName" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "emailVerified" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Session" (
  "tokenHash" TEXT NOT NULL,
  "csrfToken" TEXT NOT NULL,
  "userId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Session_pkey" PRIMARY KEY ("tokenHash")
);
CREATE TABLE "Role" (
  "name" "RoleName" NOT NULL,
  CONSTRAINT "Role_pkey" PRIMARY KEY ("name")
);
CREATE TABLE "Permission" (
  "key" TEXT NOT NULL,
  CONSTRAINT "Permission_pkey" PRIMARY KEY ("key")
);
CREATE TABLE "UserRole" (
  "userId" UUID NOT NULL,
  "role" "RoleName" NOT NULL,
  CONSTRAINT "UserRole_pkey" PRIMARY KEY ("userId", "role")
);
CREATE TABLE "UserPreference" (
  "userId" UUID NOT NULL,
  "theme" TEXT,
  "maxWalkMeters" INTEGER,
  "preferredModes" TEXT[],
  "reducedMotion" BOOLEAN NOT NULL DEFAULT false,
  "personalization" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "UserPreference_pkey" PRIMARY KEY ("userId")
);
CREATE TABLE "Location" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "area" TEXT NOT NULL,
  "geom" geography(Point,4326) NOT NULL,
  "isSample" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Location_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "TransportMode" (
  "code" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "TransportMode_pkey" PRIMARY KEY ("code")
);
CREATE TABLE "Terminal" (
  "id" UUID NOT NULL,
  "locationId" UUID NOT NULL,
  "name" TEXT NOT NULL,
  CONSTRAINT "Terminal_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Stop" (
  "id" UUID NOT NULL,
  "locationId" UUID NOT NULL,
  "name" TEXT NOT NULL,
  CONSTRAINT "Stop_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Route" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "originId" UUID NOT NULL,
  "destinationId" UUID NOT NULL,
  "modeCode" TEXT NOT NULL,
  "durationMinutes" INTEGER,
  "geom" geography(LineString,4326),
  "status" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
  "lastVerifiedAt" TIMESTAMP(3),
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "Route_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "RouteStop" (
  "routeId" UUID NOT NULL,
  "stopId" UUID NOT NULL,
  "position" INTEGER NOT NULL,
  CONSTRAINT "RouteStop_pkey" PRIMARY KEY ("routeId", "position")
);
CREATE TABLE "FareSource" (
  "id" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "url" TEXT,
  "publishedAt" TIMESTAMP(3),
  CONSTRAINT "FareSource_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "FareRule" (
  "id" UUID NOT NULL,
  "routeId" UUID NOT NULL,
  "sourceId" UUID NOT NULL,
  "amountCentavos" INTEGER NOT NULL,
  "discountType" TEXT,
  "effectiveFrom" TIMESTAMP(3) NOT NULL,
  "effectiveTo" TIMESTAMP(3),
  CONSTRAINT "FareRule_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "SavedTrip" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "routeId" UUID NOT NULL,
  "label" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SavedTrip_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "CommunityReport" (
  "id" UUID NOT NULL,
  "authorId" UUID,
  "routeId" UUID,
  "category" "ReportCategory" NOT NULL,
  "description" TEXT NOT NULL,
  "placeLabel" TEXT NOT NULL,
  "geom" geography(Point,4326),
  "status" "ReportStatus" NOT NULL DEFAULT 'PENDING',
  "isSample" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "CommunityReport_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "ReportVerification" (
  "reportId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "confirms" BOOLEAN NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ReportVerification_pkey" PRIMARY KEY ("reportId", "userId")
);
CREATE TABLE "ReportHistory" (
  "id" UUID NOT NULL,
  "reportId" UUID NOT NULL,
  "status" "ReportStatus" NOT NULL,
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ReportHistory_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "RouteAlert" (
  "id" UUID NOT NULL,
  "routeId" UUID NOT NULL,
  "message" TEXT NOT NULL,
  "source" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "RouteAlert_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Achievement" (
  "code" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  CONSTRAINT "Achievement_pkey" PRIMARY KEY ("code")
);
CREATE TABLE "UserAchievement" (
  "userId" UUID NOT NULL,
  "code" TEXT NOT NULL,
  "earnedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "UserAchievement_pkey" PRIMARY KEY ("userId", "code")
);
CREATE TABLE "Notification" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "message" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "readAt" TIMESTAMP(3),
  "expiresAt" TIMESTAMP(3),
  CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "AuditLog" (
  "id" UUID NOT NULL,
  "actorId" UUID,
  "action" TEXT NOT NULL,
  "target" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "_PermissionToRole" (
  "A" TEXT NOT NULL,
  "B" "RoleName" NOT NULL,
  CONSTRAINT "_PermissionToRole_AB_pkey" PRIMARY KEY ("A","B")
);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE INDEX "Session_userId_idx" ON "Session"("userId");
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");
CREATE INDEX "Location_geom_gist" ON "Location" USING GIST ("geom");
CREATE INDEX "Location_name_idx" ON "Location"("name");
CREATE INDEX "Terminal_locationId_idx" ON "Terminal"("locationId");
CREATE INDEX "Stop_locationId_idx" ON "Stop"("locationId");
CREATE INDEX "Route_geom_gist" ON "Route" USING GIST ("geom");
CREATE INDEX "Route_originId_destinationId_idx" ON "Route"("originId", "destinationId");
CREATE INDEX "RouteStop_stopId_idx" ON "RouteStop"("stopId");
CREATE INDEX "FareRule_routeId_effectiveFrom_idx" ON "FareRule"("routeId", "effectiveFrom");
CREATE UNIQUE INDEX "SavedTrip_userId_routeId_key" ON "SavedTrip"("userId", "routeId");
CREATE INDEX "CommunityReport_geom_gist" ON "CommunityReport" USING GIST ("geom");
CREATE INDEX "CommunityReport_status_createdAt_idx" ON "CommunityReport"("status", "createdAt");
CREATE INDEX "ReportHistory_reportId_idx" ON "ReportHistory"("reportId");
CREATE INDEX "RouteAlert_routeId_expiresAt_idx" ON "RouteAlert"("routeId", "expiresAt");
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");
CREATE INDEX "_PermissionToRole_B_index" ON "_PermissionToRole"("B");
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserRole" ADD CONSTRAINT "UserRole_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserRole" ADD CONSTRAINT "UserRole_role_fkey" FOREIGN KEY ("role") REFERENCES "Role"("name") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Terminal" ADD CONSTRAINT "Terminal_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Stop" ADD CONSTRAINT "Stop_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Route" ADD CONSTRAINT "Route_originId_fkey" FOREIGN KEY ("originId") REFERENCES "Location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Route" ADD CONSTRAINT "Route_destinationId_fkey" FOREIGN KEY ("destinationId") REFERENCES "Location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Route" ADD CONSTRAINT "Route_modeCode_fkey" FOREIGN KEY ("modeCode") REFERENCES "TransportMode"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "RouteStop" ADD CONSTRAINT "RouteStop_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "Route"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RouteStop" ADD CONSTRAINT "RouteStop_stopId_fkey" FOREIGN KEY ("stopId") REFERENCES "Stop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FareRule" ADD CONSTRAINT "FareRule_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "Route"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FareRule" ADD CONSTRAINT "FareRule_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "FareSource"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "SavedTrip" ADD CONSTRAINT "SavedTrip_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SavedTrip" ADD CONSTRAINT "SavedTrip_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "Route"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CommunityReport" ADD CONSTRAINT "CommunityReport_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CommunityReport" ADD CONSTRAINT "CommunityReport_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "Route"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ReportVerification" ADD CONSTRAINT "ReportVerification_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "CommunityReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ReportVerification" ADD CONSTRAINT "ReportVerification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ReportHistory" ADD CONSTRAINT "ReportHistory_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "CommunityReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RouteAlert" ADD CONSTRAINT "RouteAlert_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "Route"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "UserAchievement" ADD CONSTRAINT "UserAchievement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserAchievement" ADD CONSTRAINT "UserAchievement_code_fkey" FOREIGN KEY ("code") REFERENCES "Achievement"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "_PermissionToRole" ADD FOREIGN KEY ("A") REFERENCES "Permission"("key") ON DELETE CASCADE;
ALTER TABLE "_PermissionToRole" ADD FOREIGN KEY ("B") REFERENCES "Role"("name") ON DELETE CASCADE;
ALTER TABLE "FareRule" ADD CONSTRAINT "FareRule_amount_check" CHECK ("amountCentavos" >= 0);
INSERT INTO "Role" ("name") VALUES ('COMMUTER'),('CONTRIBUTOR'),('MODERATOR'),('DATA_MANAGER'),('ADMIN');
