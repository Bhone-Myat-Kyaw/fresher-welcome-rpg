import type { DbClient } from "@/db/prisma";
import type { Prisma } from "@/generated/prisma/client";

export const runInTransaction = async <T>(
  db: DbClient,
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
) => {
  if ("$transaction" in db) {
    return db.$transaction(fn);
  }
  return fn(db);
};
