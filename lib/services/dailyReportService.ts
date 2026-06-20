import { prisma } from "@/lib/prisma";
import { DailyReport } from "@/lib/types";

export async function getDailyReport(date: string): Promise<DailyReport> {
  const targetDate = new Date(date);
  const startOfDay = new Date(targetDate);
  startOfDay.setUTCHours(0, 0, 0, 0);
  const endOfDay = new Date(targetDate);
  endOfDay.setUTCHours(23, 59, 59, 999);

  const approvedWhere = {
    status: "approved" as const,
    transactionDate: { gte: startOfDay, lte: endOfDay },
  };

  const [omsetResult, totalTransactions, items] = await Promise.all([
    // Sum of final_amount for approved transactions on given date
    prisma.transaction.aggregate({
      where: approvedWhere,
      _sum: { finalAmount: true },
    }),

    // Count approved transactions
    prisma.transaction.count({ where: approvedWhere }),

    // Fetch items to compute profit: (sellingPrice - minPrice) * quantity
    // Prisma aggregate cannot perform field-to-field arithmetic, so we do it in JS
    prisma.transactionItem.findMany({
      where: {
        transaction: {
          status: "approved",
          transactionDate: { gte: startOfDay, lte: endOfDay },
        },
      },
      select: {
        sellingPrice: true,
        minPrice: true,
        quantity: true,
      },
    }),
  ]);

  const totalProfit = items.reduce((sum: number, item) => {
    const profit =
      (Number(item.sellingPrice) - Number(item.minPrice)) *
      Number(item.quantity);
    return sum + profit;
  }, 0);

  return {
    date,
    totalOmset: Number(omsetResult._sum.finalAmount ?? 0),
    totalProfit,
    totalTransactions,
  };
}
