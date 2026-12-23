
import { NextRequest, NextResponse } from "next/server";
import mongoose, { Types } from "mongoose";

import { getSession } from "@/lib/server";
import Order from "@/models/Order";
import Product from "@/models/Product";
import { capturePayPalOrder } from "@/utils/paypal";
import db from "@/utils/db";

export const runtime = "nodejs";

type UnknownRecord = Record<string, unknown>;

type RequestedSize = {
  label: string;
  isCustom: boolean;
  measurementType?: "top" | "bottom" | "head";
  measurements?: Record<string, string>;
};

type RequestedColor = {
  name: string;
  hex: string;
};

type StoredOrderItem = {
  productId: Types.ObjectId;
  sellerId: Types.ObjectId;
  name: string;
  slug: string;
  image: {
    url: string;
    public_id: string;
  };
  size: RequestedSize;
  color?: RequestedColor;
  quantity: number;
  unitPrice: number;
  total: number;
};

type ShippingAddress = {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
};

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

function getString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function parseShippingAddress(value: unknown): ShippingAddress {
  if (!isRecord(value)) {
    throw new Error("A shipping address is required.");
  }

  const address = {
    fullName: getString(value.fullName),
    phone: getString(value.phone),
    street: getString(value.street),
    city: getString(value.city),
    state: getString(value.state),
    postalCode: getString(value.postalCode),
    country: getString(value.country),
  };

  if (Object.values(address).some((field) => !field)) {
    throw new Error("Please provide a complete shipping address.");
  }

  return address;
}

function getCapturedAmount(paypalOrder: UnknownRecord): number {
  const purchaseUnits = Array.isArray(paypalOrder.purchase_units)
    ? paypalOrder.purchase_units
    : [];

  const purchaseUnit = purchaseUnits[0];

  if (!isRecord(purchaseUnit) || !isRecord(purchaseUnit.payments)) {
    return Number.NaN;
  }

  const captures = Array.isArray(purchaseUnit.payments.captures)
    ? purchaseUnit.payments.captures
    : [];

  const capture = captures[0];

  if (!isRecord(capture) || !isRecord(capture.amount)) {
    return Number.NaN;
  }

  return Number(capture.amount.value);
}

function getCapturedCurrency(paypalOrder: UnknownRecord): string {
  const purchaseUnits = Array.isArray(paypalOrder.purchase_units)
    ? paypalOrder.purchase_units
    : [];

  const purchaseUnit = purchaseUnits[0];

  if (!isRecord(purchaseUnit) || !isRecord(purchaseUnit.payments)) {
    return "";
  }

  const captures = Array.isArray(purchaseUnit.payments.captures)
    ? purchaseUnit.payments.captures
    : [];

  const capture = captures[0];

  if (!isRecord(capture) || !isRecord(capture.amount)) {
    return "";
  }

  return getString(capture.amount.currency_code).toUpperCase();
}

function getCaptureId(paypalOrder: UnknownRecord): string {
  const purchaseUnits = Array.isArray(paypalOrder.purchase_units)
    ? paypalOrder.purchase_units
    : [];

  const purchaseUnit = purchaseUnits[0];

  if (!isRecord(purchaseUnit) || !isRecord(purchaseUnit.payments)) {
    return "";
  }

  const captures = Array.isArray(purchaseUnit.payments.captures)
    ? purchaseUnit.payments.captures
    : [];

  const capture = captures[0];

  return isRecord(capture) ? getString(capture.id) : "";
}

function parseStoredItems(value: unknown): StoredOrderItem[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error("The saved checkout has no valid items.");
  }

  return value.map((item, index) => {
    if (!isRecord(item)) {
      throw new Error(`Saved checkout item ${index + 1} is invalid.`);
    }

    const productId = String(item.productId ?? "");
    const sellerId = String(item.sellerId ?? "");

    if (
      !Types.ObjectId.isValid(productId) ||
      !Types.ObjectId.isValid(sellerId)
    ) {
      throw new Error(`Saved checkout item ${index + 1} has invalid IDs.`);
    }

    const name = getString(item.name);
    const slug = getString(item.slug);
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice);
    const total = Number(item.total);

    if (
      !name ||
      !slug ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      !Number.isFinite(unitPrice) ||
      unitPrice < 0 ||
      !Number.isFinite(total) ||
      total < 0
    ) {
      throw new Error(`Saved checkout item ${index + 1} has invalid details.`);
    }

    if (!isRecord(item.image) || !getString(item.image.url)) {
      throw new Error(`Saved checkout item ${index + 1} has no valid image.`);
    }

    if (!isRecord(item.size) || !getString(item.size.label)) {
      throw new Error(`Saved checkout item ${index + 1} has no valid size.`);
    }

    let color: RequestedColor | undefined;

    if (isRecord(item.color)) {
      const colorName = getString(item.color.name);
      const colorHex = getString(item.color.hex);

      if (colorName && colorHex) {
        color = { name: colorName, hex: colorHex };
      }
    }

    const size: RequestedSize = {
      label: getString(item.size.label),
      isCustom: item.size.isCustom === true,
    };

    const measurementType = getString(item.size.measurementType);

    if (
      measurementType === "top" ||
      measurementType === "bottom" ||
      measurementType === "head"
    ) {
      size.measurementType = measurementType;
    }

    if (isRecord(item.size.measurements)) {
      size.measurements = Object.fromEntries(
        Object.entries(item.size.measurements).map(([key, val]) => [
          key,
          String(val),
        ]),
      );
    }

    return {
      productId: new Types.ObjectId(productId),
      sellerId: new Types.ObjectId(sellerId),
      name,
      slug,
      image: {
        url: getString(item.image.url),
        public_id: getString(item.image.public_id),
      },
      size,
      color,
      quantity,
      unitPrice,
      total,
    };
  });
}

function aggregateProductQuantities(items: StoredOrderItem[]) {
  const totals = new Map<string, number>();

  for (const item of items) {
    const productId = item.productId.toString();

    totals.set(
      productId,
      (totals.get(productId) ?? 0) + item.quantity,
    );
  }

  return totals;
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    const userId = session?.user?.id;

    if (!userId || !Types.ObjectId.isValid(userId)) {
      return NextResponse.json(
        { error: "Please sign in before placing an order." },
        { status: 401 },
      );
    }

    const body: unknown = await request.json();

    if (!isRecord(body)) {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }

    const paypalOrderId = getString(body.orderId);
    const shippingAddress = parseShippingAddress(body.shippingAddress);

    if (!paypalOrderId) {
      return NextResponse.json(
        { error: "A PayPal order ID is required." },
        { status: 400 },
      );
    }

    await db.connect();

    const ownerId = new Types.ObjectId(userId);
    const checkouts = Product.db.collection("paypal_checkouts");

    // Return an existing order if this PayPal order was already processed.
    const existingOrder = await Order.findOne({
      userId: ownerId,
      "payment.paypalOrderId": paypalOrderId,
      "payment.status": "paid",
    }).lean();

    if (existingOrder) {
      return NextResponse.json({
        id: String(existingOrder._id),
        paypalOrderId,
        status: "COMPLETED",
      });
    }

    // Retrieve the server-created checkout record.
    const checkout = await checkouts.findOne({
      paypalOrderId,
      userId: ownerId,
      status: "pending",
    });

    if (!checkout) {
      return NextResponse.json(
        {
          error:
            "The checkout could not be found or has already been processed. Please restart checkout.",
        },
        { status: 409 },
      );
    }

    if (
      !(checkout.expiresAt instanceof Date) ||
      checkout.expiresAt.getTime() <= Date.now()
    ) {
      await checkouts.updateOne(
        { _id: checkout._id, status: "pending" },
        { $set: { status: "expired", updatedAt: new Date() } },
      );

      return NextResponse.json(
        { error: "This checkout has expired. Please start checkout again." },
        { status: 409 },
      );
    }

    if (checkout.currency !== "USD") {
      throw new Error("The saved checkout currency is invalid.");
    }

    const trustedItems = parseStoredItems(checkout.items);

    const subtotal = Number(checkout.subtotal);
    const shippingFee = Number(checkout.shippingFee);
    const taxRate = Number(checkout.taxRate);
    const discountRate = Number(checkout.discountRate);
    const tax = Number(checkout.tax);
    const discount = Number(checkout.discount);
    const expectedTotal = Number(checkout.total);

    const savedAmounts = [
      subtotal,
      shippingFee,
      taxRate,
      discountRate,
      tax,
      discount,
      expectedTotal,
    ];

    if (
      savedAmounts.some((amount) => !Number.isFinite(amount) || amount < 0) ||
      taxRate > 100 ||
      discountRate > 100
    ) {
      throw new Error("The saved checkout contains invalid amounts.");
    }

    const calculatedSubtotal = Math.round(
      (trustedItems.reduce((sum, item) => sum + item.total, 0) +
        Number.EPSILON) *
        100,
    ) / 100;

    const calculatedDiscount =
      Math.round((subtotal * (discountRate / 100) + Number.EPSILON) * 100) /
      100;

    const taxableSubtotal =
      Math.round((subtotal - discount + Number.EPSILON) * 100) / 100;

    const calculatedTax =
      Math.round((taxableSubtotal * (taxRate / 100) + Number.EPSILON) * 100) /
      100;

    const calculatedTotal =
      Math.round(
        (taxableSubtotal + tax + shippingFee + Number.EPSILON) * 100,
      ) / 100;

    if (
      Math.abs(calculatedSubtotal - subtotal) > 0.001 ||
      Math.abs(calculatedDiscount - discount) > 0.001 ||
      Math.abs(calculatedTax - tax) > 0.001 ||
      Math.abs(calculatedTotal - expectedTotal) > 0.001
    ) {
      throw new Error("The saved checkout totals failed validation.");
    }

    /*
     * Capture the PayPal payment using the saved server-side total.
     */
    const paypalOrder = await capturePayPalOrder(paypalOrderId);

    if (paypalOrder.status !== "COMPLETED") {
      throw new Error("PayPal did not complete the payment.");
    }

    const paypalOrderData = paypalOrder as UnknownRecord;
    const capturedAmount = getCapturedAmount(paypalOrderData);
    const capturedCurrency = getCapturedCurrency(paypalOrderData);
    const paypalCaptureId = getCaptureId(paypalOrderData);

    const paymentSource =
      isRecord(paypalOrderData.payment_source) &&
      isRecord(paypalOrderData.payment_source.card)
        ? "card"
        : "paypal";

    if (!Number.isFinite(capturedAmount)) {
      throw new Error("Unable to verify the captured PayPal amount.");
    }

    if (capturedCurrency !== "USD") {
      throw new Error("The captured PayPal currency is not USD.");
    }

    if (Math.abs(capturedAmount - expectedTotal) > 0.001) {
      throw new Error(
        "The captured PayPal amount does not match the saved checkout total.",
      );
    }

    if (!paypalCaptureId) {
      throw new Error("PayPal did not return a capture transaction ID.");
    }

    const quantityByProductId = aggregateProductQuantities(trustedItems);
    const mongoSession = await mongoose.startSession();

    try {
      let createdOrderId = "";

      await mongoSession.withTransaction(async () => {
        const duplicate = await Order.findOne({
          userId: ownerId,
          "payment.paypalOrderId": paypalOrderId,
        }).session(mongoSession);

        if (duplicate) {
          createdOrderId = duplicate._id.toString();
          return;
        }

        for (const [productId, quantity] of quantityByProductId) {
          const stockUpdate = await Product.updateOne(
            {
              _id: new Types.ObjectId(productId),
              countInStock: { $gte: quantity },
            },
            {
              $inc: {
                countInStock: -quantity,
                sales: quantity,
              },
            },
            {
              session: mongoSession,
            },
          );

          if (stockUpdate.modifiedCount !== 1) {
            throw new Error(
              "An item sold out while payment was being processed. Please contact support with your PayPal order ID.",
            );
          }
        }

        const [order] = await Order.create(
          [
            {
              userId: ownerId,
              items: trustedItems,
              subtotal,
              taxRate,
              discountRate,
              tax,
              shippingFee,
              discount,
              total: expectedTotal,
              payment: {
                method: "paypal",
                source: paymentSource,
                status: "paid",
                paypalOrderId,
                paypalCaptureId,
                paidAt: new Date(),
              },
              shippingAddress,
              fulfillment: {
                status: "pending",
              },
            },
          ],
          {
            session: mongoSession,
          },
        );

        createdOrderId = order._id.toString();

        await checkouts.updateOne(
          { _id: checkout._id, status: "pending" },
          {
            $set: {
              status: "completed",
              completedAt: new Date(),
              orderId: order._id,
            },
          },
          { session: mongoSession },
        );
      });

      return NextResponse.json({
        id: createdOrderId,
        paypalOrderId,
        paypalCaptureId,
        status: "COMPLETED",
      });
    } finally {
      await mongoSession.endSession();
    }
  } catch (error) {
    console.error("Failed to capture PayPal order:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to capture the PayPal payment.",
      },
      { status: 400 },
    );
  }
}
