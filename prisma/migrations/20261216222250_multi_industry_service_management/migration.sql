-- CreateEnum
CREATE TYPE "ServiceWorkflow" AS ENUM ('ENQUIRY', 'ESTIMATE', 'APPOINTMENT', 'RESERVATION', 'ESTIMATE_AND_BOOKING');

-- CreateEnum
CREATE TYPE "ServicePricingType" AS ENUM ('FREE', 'FIXED', 'STARTING_FROM', 'PER_UNIT', 'CUSTOM', 'QUOTE_REQUIRED');

-- CreateEnum
CREATE TYPE "ServiceStatus" AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED');

-- CreateTable
CREATE TABLE "business_industries" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "industryId" UUID NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "business_industries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "industries" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "icon" VARCHAR(100),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "industries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_categories" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "businessIndustryId" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "service_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "services" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "categoryId" UUID NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "imageUrl" VARCHAR(2048),
    "workflow" "ServiceWorkflow" NOT NULL,
    "pricingType" "ServicePricingType" NOT NULL,
    "basePrice" INTEGER,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'GBP',
    "priceUnit" VARCHAR(50),
    "durationMinutes" INTEGER,
    "status" "ServiceStatus" NOT NULL DEFAULT 'DRAFT',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "services_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "business_industries_industryId_idx" ON "business_industries"("industryId");

-- CreateIndex
CREATE INDEX "business_industries_businessId_isActive_idx" ON "business_industries"("businessId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "business_industries_businessId_industryId_key" ON "business_industries"("businessId", "industryId");

-- CreateIndex
CREATE UNIQUE INDEX "business_industries_id_businessId_key" ON "business_industries"("id", "businessId");

-- CreateIndex
CREATE UNIQUE INDEX "industries_slug_key" ON "industries"("slug");

-- CreateIndex
CREATE INDEX "industries_isActive_sortOrder_idx" ON "industries"("isActive", "sortOrder");

-- CreateIndex
CREATE INDEX "service_categories_businessId_isActive_idx" ON "service_categories"("businessId", "isActive");

-- CreateIndex
CREATE INDEX "service_categories_businessIndustryId_businessId_idx" ON "service_categories"("businessIndustryId", "businessId");

-- CreateIndex
CREATE UNIQUE INDEX "service_categories_businessId_slug_key" ON "service_categories"("businessId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "service_categories_id_businessId_key" ON "service_categories"("id", "businessId");

-- CreateIndex
CREATE INDEX "services_businessId_status_idx" ON "services"("businessId", "status");

-- CreateIndex
CREATE INDEX "services_categoryId_businessId_idx" ON "services"("categoryId", "businessId");

-- CreateIndex
CREATE UNIQUE INDEX "services_businessId_slug_key" ON "services"("businessId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "services_id_businessId_key" ON "services"("id", "businessId");

-- AddForeignKey
ALTER TABLE "business_industries" ADD CONSTRAINT "business_industries_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_industries" ADD CONSTRAINT "business_industries_industryId_fkey" FOREIGN KEY ("industryId") REFERENCES "industries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_categories" ADD CONSTRAINT "service_categories_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_categories" ADD CONSTRAINT "service_categories_businessIndustryId_businessId_fkey" FOREIGN KEY ("businessIndustryId", "businessId") REFERENCES "business_industries"("id", "businessId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "services" ADD CONSTRAINT "services_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "services" ADD CONSTRAINT "services_categoryId_businessId_fkey" FOREIGN KEY ("categoryId", "businessId") REFERENCES "service_categories"("id", "businessId") ON DELETE RESTRICT ON UPDATE CASCADE;
