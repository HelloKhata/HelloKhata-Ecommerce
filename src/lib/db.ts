import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { env } from "./env";

// Kept on globalThis so that hot reloads in development do not open new connections
const store = globalThis as { prisma?: PrismaClient };

export function db(): PrismaClient {
  return (store.prisma ??= new PrismaClient({
    adapter: new PrismaPg({ connectionString: env().DATABASE_URL }),
  }));
}
