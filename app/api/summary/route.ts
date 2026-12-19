// app/api/summary/route.ts
import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

import User from "@/models/User";
import Product from "@/models/Product";
import Order from "@/models/Order";
import db from "@/utils/db";

type SalesRange = "day" | "week" | "month" | "year" | "all";

const validRanges: SalesRange[] = ["day", "week", "month", "year", "all"];

function getSalesRange(value: string | null): SalesRange {
  return validRanges.includes(value as SalesRange)
    ? (value as SalesRange)
    : "month";
}

function getRangeConfiguration(range: SalesRange) {
  const now = new Date();

  switch (range) {
    case "day":
      return {
        startDate: new Date(now.getTime() - 24 * 60 * 60 * 1000),
        dateFormat: "%I %p",
      };

    case "week":
      return {
        startDate: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
        dateFormat: "%a",
      };

    case "month":
      return {
        startDate: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
        dateFormat: "%b %d",
      };

    case "year":
      return {
        startDate: new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000),
        dateFormat: "%b",
      };

    case "all":
      return {
        startDate: null,
        dateFormat: "%Y-%m",
      };
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    const role = (
      session?.user as
        | { role?: "user" | "staff" | "admin" }
        | undefined
    )?.role;

    if (!session || (role !== "admin" && role !== "staff")) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await db.connect();

    const range = getSalesRange(
      request.nextUrl.searchParams.get("range"),
    );

    const { startDate, dateFormat } = getRangeConfiguration(range);

    const paidOrderFilter = {
      "payment.status": "paid",
    };

    const rangeOrderFilter = startDate
      ? {
          ...paidOrderFilter,
          createdAt: {
            $gte: startDate,
          },
        }
      : paidOrderFilter;

    const orderTotalExpression = {
      $convert: {
        input: {
          $ifNull: ["$total", "$totalPrice"],
        },
        to: "double",
        onError: 0,
        onNull: 0,
      },
    };

    const [usersCount, productsCount, ordersAgg, salesAgg] =
      await Promise.all([
        User.countDocuments({}).exec(),

        Product.countDocuments({}).exec(),

        Order.aggregate<{
          total: number;
          count: number;
        }>([
          {
            $match: paidOrderFilter,
          },
          {
            $group: {
              _id: null,
              total: {
                $sum: orderTotalExpression,
              },
              count: {
                $sum: 1,
              },
            },
          },
        ]).exec(),

        Order.aggregate<{
          _id: string;
          totalSales: number;
          sortDate: Date;
        }>([
          {
            $match: rangeOrderFilter,
          },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: dateFormat,
                  date: "$createdAt",
                  timezone: "America/New_York",
                },
              },
              totalSales: {
                $sum: orderTotalExpression,
              },
              sortDate: {
                $min: "$createdAt",
              },
            },
          },
          {
            $sort: {
              sortDate: 1,
            },
          },
          {
            $project: {
              _id: 1,
              totalSales: 1,
            },
          },
        ]).exec(),
      ]);

    return NextResponse.json({
      ordersPrice: Number(ordersAgg[0]?.total ?? 0),
      ordersCount: Number(ordersAgg[0]?.count ?? 0),
      productsCount,
      usersCount,
      salesData: salesAgg.map((item) => ({
        _id: item._id,
        totalSales: Number(item.totalSales ?? 0),
      })),
    });
  } catch (error) {
    console.error("Failed to load summary:", error);

    return NextResponse.json(
      { message: "Failed to load summary" },
      { status: 500 },
    );
  }
}