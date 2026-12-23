
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import mongoose from "mongoose";

import { auth } from "@/lib/auth";
import db from "@/utils/db";

const DEFAULT_TAX_RATE = 8;
const DEFAULT_DISCOUNT_RATE = 0;

const isStaffOrAdmin = (role?: string) =>
  role === "admin" || role === "staff";

const authorize = async (): Promise<NextResponse | null> => {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      { message: "Please sign in." },
      { status: 401 },
    );
  }

  const role = (
    session.user as { role?: "user" | "staff" | "admin" }
  ).role;

  if (!isStaffOrAdmin(role)) {
    return NextResponse.json(
      { message: "Staff or admin access is required." },
      { status: 403 },
    );
  }

  return null;
};

// GET: Fetch store settings
export async function GET() {
  try {
   
    await db.connect();

    const collection = mongoose.connection.collection("store_settings");

    const settings = await collection.findOne({ key: "store" });

    return NextResponse.json(
      {
        message: "Settings fetched successfully.",
        settings: {
          taxRate: settings?.taxRate ?? DEFAULT_TAX_RATE,
          discountRate: settings?.discountRate ?? DEFAULT_DISCOUNT_RATE,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Fetch settings error:", error);

    return NextResponse.json(
      { message: "Failed to fetch settings." },
      { status: 500 },
    );
  }
}

// PUT: Create or update store settings
export async function PUT(request: Request) {
  try {
    const authError = await authorize();

    if (authError) return authError;

    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { message: "Invalid settings data." },
        { status: 400 },
      );
    }

    const { taxRate, discountRate } = body as {
      taxRate?: unknown;
      discountRate?: unknown;
    };

    if (
      typeof taxRate !== "number" ||
      typeof discountRate !== "number" ||
      !Number.isFinite(taxRate) ||
      !Number.isFinite(discountRate) ||
      taxRate < 0 ||
      taxRate > 100 ||
      discountRate < 0 ||
      discountRate > 100
    ) {
      return NextResponse.json(
        {
          message:
            "Tax and discount must be valid percentages between 0 and 100.",
        },
        { status: 400 },
      );
    }

    await db.connect();

    const collection = mongoose.connection.collection("store_settings");

    await collection.updateOne(
      { key: "store" },
      {
        $set: {
          taxRate,
          discountRate,
          updatedAt: new Date(),
        },
        $setOnInsert: {
          createdAt: new Date(),
        },
      },
      { upsert: true },
    );

    return NextResponse.json(
      {
        message: "Settings saved successfully.",
        settings: { taxRate, discountRate },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Save settings error:", error);

    return NextResponse.json(
      { message: "Failed to save settings." },
      { status: 500 },
    );
  }
}
