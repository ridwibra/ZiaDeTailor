//api/paypal/capture-order

import { NextRequest, NextResponse } from "next/server";
import mongoose, { Types } from "mongoose";

import { getSession } from "@/lib/server";
import Order from "@/models/Order";
import Product from "@/models/Product";
import ShippingRate from "@/models/ShippingRate";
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

type RequestedItem = {
  productId: string;
  quantity: number;
  size: RequestedSize;
  color?: RequestedColor;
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

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function normalizeMeasurements(
  value: unknown,
): Record<string, string> | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const measurements = Object.fromEntries(
    Object.entries(value)
      .map(([key, measurement]) => [
        key.trim(),
        typeof measurement === "string"
          ? measurement.trim()
          : String(measurement ?? "").trim(),
      ])
      .filter(([key, measurement]) => key && measurement)
      .sort(([a], [b]) => a.localeCompare(b)),
  );

  return Object.keys(measurements).length ? measurements : undefined;
}

function parseSize(value: unknown): RequestedSize | null {
  if (!isRecord(value)) {
    return null;
  }

  const label = getString(value.label);
  const isCustom = value.isCustom === true;
  const rawMeasurementType = getString(value.measurementType);

  const measurementType =
    rawMeasurementType === "top" ||
    rawMeasurementType === "bottom" ||
    rawMeasurementType === "head"
      ? rawMeasurementType
      : undefined;

  const measurements = normalizeMeasurements(value.measurements);

  if (!label || (isCustom && (!measurementType || !measurements))) {
    return null;
  }

  return {
    label,
    isCustom,
    measurementType,
    measurements,
  };
}

function parseColor(value: unknown): RequestedColor | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const name = getString(value.name);
  const hex = getString(value.hex);

  return name && hex ? { name, hex } : undefined;
}

function parseItems(value: unknown): RequestedItem[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error("Your cart is empty.");
  }

  if (value.length > 50) {
    throw new Error("An order cannot contain more than 50 line items.");
  }

  return value.map((rawItem, index) => {
    if (!isRecord(rawItem)) {
      throw new Error(`Cart item ${index + 1} is invalid.`);
    }

    const productId = getString(rawItem.productId);
    const quantity = Number(rawItem.quantity);
    const size = parseSize(rawItem.size);
    const color = parseColor(rawItem.color);

    if (!Types.ObjectId.isValid(productId)) {
      throw new Error(`Cart item ${index + 1} has an invalid product ID.`);
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error(`Cart item ${index + 1} has an invalid quantity.`);
    }

    if (!size) {
      throw new Error(`Cart item ${index + 1} has an invalid selected size.`);
    }

    return { productId, quantity, size, color };
  });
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

function getSizePrice(product: UnknownRecord, label: string): number {
  const sizes = Array.isArray(product.sizes) ? product.sizes : [];

  const size = sizes.find(
    (entry) =>
      isRecord(entry) &&
      getString(entry.size).toLowerCase() === label.toLowerCase(),
  );

  return isRecord(size) ? Number(size.price) : Number.NaN;
}

function validateColor(
  product: UnknownRecord,
  requestedColor?: RequestedColor,
): RequestedColor | undefined {
  if (!requestedColor) {
    return undefined;
  }

  const colors = Array.isArray(product.colors) ? product.colors : [];

  const color = colors.find(
    (entry) =>
      isRecord(entry) &&
      getString(entry.hex).toLowerCase() ===
        requestedColor.hex.toLowerCase(),
  );

  if (!isRecord(color)) {
    throw new Error(
      `The selected color "${requestedColor.name}" is no longer available.`,
    );
  }

  return {
    name: getString(color.name),
    hex: getString(color.hex),
  };
}

function aggregateProductQuantities(items: RequestedItem[]) {
  const totals = new Map<string, number>();

  for (const item of items) {
    totals.set(item.productId, (totals.get(item.productId) ?? 0) + item.quantity);
  }

  return totals;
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
    const shippingRateId = getString(body.shippingRateId);
    const requestedItems = parseItems(body.items);
    const shippingAddress = parseShippingAddress(body.shippingAddress);

    if (!paypalOrderId) {
      return NextResponse.json(
        { error: "A PayPal order ID is required." },
        { status: 400 },
      );
    }

    if (!Types.ObjectId.isValid(shippingRateId)) {
      return NextResponse.json(
        { error: "Please select a valid shipping rate." },
        { status: 400 },
      );
    }

    await db.connect();

    const ownerId = new Types.ObjectId(userId);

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

    const shippingRate = await ShippingRate.findOne({
      _id: shippingRateId,
      isActive: true,
    }).lean();

    if (!shippingRate) {
      return NextResponse.json(
        { error: "The selected shipping rate is no longer available." },
        { status: 409 },
      );
    }

    const quantityByProductId = aggregateProductQuantities(requestedItems);

    const products = await Product.find({
      _id: {
        $in: [...quantityByProductId.keys()].map(
          (id) => new Types.ObjectId(id),
        ),
      },
    }).lean();

    const productsById = new Map(
      products.map((product) => [String(product._id), product as UnknownRecord]),
    );

    const trustedItems = requestedItems.map((item, index) => {
      const product = productsById.get(item.productId);

      if (!product) {
        throw new Error(
          `The product for cart item ${index + 1} was not found.`,
        );
      }

      const name = getString(product.name);
      const slug = getString(product.slug);
      const sellerId = product.addedBy;
      const unitPrice = getSizePrice(product, item.size.label);
      const requiredQuantity = quantityByProductId.get(item.productId) ?? 0;

      if (!name || !slug || !sellerId) {
        throw new Error(`Product ${item.productId} is incomplete.`);
      }

      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        throw new Error(
          `Size "${item.size.label}" is unavailable for "${name}".`,
        );
      }

      const images = Array.isArray(product.images) ? product.images : [];
      const firstImage = images.find(isRecord);

      if (!isRecord(firstImage) || !getString(firstImage.url)) {
        throw new Error(`"${name}" does not have a valid product image.`);
      }

      const stock = Number(product.countInStock);

      if (!Number.isInteger(stock) || stock < requiredQuantity) {
        throw new Error(`"${name}" no longer has enough stock.`);
      }

      return {
        productId: new Types.ObjectId(item.productId),
        sellerId: new Types.ObjectId(String(sellerId)),
        name,
        slug,
        image: {
          url: getString(firstImage.url),
          public_id: getString(firstImage.public_id),
        },
        size: item.size,
        color: validateColor(product, item.color),
        quantity: item.quantity,
        unitPrice: roundMoney(unitPrice),
        total: roundMoney(unitPrice * item.quantity),
      };
    });

    const subtotal = roundMoney(
      trustedItems.reduce((sum, item) => sum + item.total, 0),
    );

    // const shippingFee = roundMoney(Number(shippingRate.price));
    // const tax = 0;
    // const discount = 0;



    const shippingFee = roundMoney(Number(shippingRate.price));
const tax = roundMoney(subtotal * 0.08);
const discount = 0;
    const expectedTotal = roundMoney(
      subtotal + shippingFee + tax - discount,
    );

    if (!Number.isFinite(shippingFee) || shippingFee < 0) {
      throw new Error("The selected shipping rate has an invalid price.");
    }

    /*
     * Capture happens before the database transaction because PayPal cannot
     * participate in MongoDB transactions. We verify the exact paid amount
     * before changing local inventory or saving the order.
     */
    const paypalOrder = await capturePayPalOrder(paypalOrderId);

    if (paypalOrder.status !== "COMPLETED") {
      throw new Error("PayPal did not complete the payment.");
    }

    const paypalOrderData = paypalOrder as UnknownRecord;
    const capturedAmount = getCapturedAmount(paypalOrderData);
    const paypalCaptureId = getCaptureId(paypalOrderData);
const paymentSource =
  isRecord(paypalOrderData.payment_source) &&
  isRecord(paypalOrderData.payment_source.card)
    ? "card"
    : "paypal";



    if (!Number.isFinite(capturedAmount)) {
      throw new Error("Unable to verify the captured PayPal amount.");
    }

    if (Math.abs(capturedAmount - expectedTotal) > 0.001) {
      throw new Error(
        "The captured PayPal amount does not match the server order total.",
      );
    }

    if (!paypalCaptureId) {
      throw new Error("PayPal did not return a capture transaction ID.");
    }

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