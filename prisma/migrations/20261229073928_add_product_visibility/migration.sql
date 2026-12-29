-- Products copied before merchants could choose were all shown, and stay so
ALTER TABLE "Product" ADD COLUMN "isShown" BOOLEAN NOT NULL DEFAULT true;

-- New products stay hidden until the merchant chooses them
ALTER TABLE "Product" ALTER COLUMN "isShown" SET DEFAULT false;
