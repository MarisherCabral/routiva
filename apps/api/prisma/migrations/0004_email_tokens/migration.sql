CREATE TABLE "EmailToken" (
  "tokenHash" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "userId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EmailToken_pkey" PRIMARY KEY ("tokenHash")
);
CREATE INDEX "EmailToken_userId_kind_idx" ON "EmailToken"("userId", "kind");
ALTER TABLE "EmailToken" ADD CONSTRAINT "EmailToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
