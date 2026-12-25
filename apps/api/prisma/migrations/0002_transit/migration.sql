ALTER TABLE "Location" ALTER COLUMN "geom" DROP NOT NULL;
ALTER TABLE "Route" ADD COLUMN "colorName" TEXT, ADD COLUMN "colorHex" TEXT, ADD COLUMN "sourceId" UUID;
ALTER TABLE "Route" ADD CONSTRAINT "Route_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "FareSource"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE TABLE "FareTariff" (
  "id" UUID NOT NULL, "code" TEXT NOT NULL, "label" TEXT NOT NULL, "baseCentavos" INTEGER NOT NULL CHECK ("baseCentavos" >= 0),
  "baseKm" INTEGER NOT NULL, "perKmCentavos" INTEGER NOT NULL CHECK ("perKmCentavos" >= 0), "discountedBaseCentavos" INTEGER,
  "discountPercent" INTEGER NOT NULL, "maxPassengers" INTEGER NOT NULL, "sourceId" UUID NOT NULL,
  "effectiveFrom" TIMESTAMP(3) NOT NULL, "effectiveTo" TIMESTAMP(3), CONSTRAINT "FareTariff_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "FareTariff_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "FareSource"("id") ON DELETE RESTRICT ON UPDATE CASCADE);
CREATE UNIQUE INDEX "FareTariff_code_effectiveFrom_key" ON "FareTariff"("code", "effectiveFrom");
CREATE TABLE "ServiceZone" (
  "code" TEXT NOT NULL, "colorName" TEXT NOT NULL, "colorHex" TEXT NOT NULL, "barangays" TEXT[], "sourceId" UUID NOT NULL,
  CONSTRAINT "ServiceZone_pkey" PRIMARY KEY ("code"),
  CONSTRAINT "ServiceZone_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "FareSource"("id") ON DELETE RESTRICT ON UPDATE CASCADE);
