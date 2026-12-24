
import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";

import { getSession } from "@/lib/server";
import Product from "@/models/Product";
import ShippingRate from "@/models/ShippingRate";
import { createPayPalOrder } from "@/utils/paypal";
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

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

function getString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function getValidRate(value: unknown, fallback: number): number {
  const rate = Number(value);

  return Number.isFinite(rate) && rate >= 0 && rate <= 100
    ? rate
    : fallback;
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
    totals.set(
      item.productId,
      (totals.get(item.productId) ?? 0) + item.quantity,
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

    const shippingRateId = getString(body.shippingRateId);
    const requestedItems = parseItems(body.items);

    if (!Types.ObjectId.isValid(shippingRateId)) {
      return NextResponse.json(
        { error: "Please select a valid shipping rate." },
        { status: 400 },
      );
    }

    await db.connect();

    const ownerId = new Types.ObjectId(userId);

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

    const storeSettings = await Product.db
      .collection("store_settings")
      .findOne({ key: "store" });

    const taxRate = getValidRate(storeSettings?.taxRate, 8);
    const discountRate = getValidRate(storeSettings?.discountRate, 0);

    const quantityByProductId = aggregateProductQuantities(requestedItems);

    const products = await Product.find({
      _id: {
        $in: [...quantityByProductId.keys()].map(
          (id) => new Types.ObjectId(id),
        ),
      },
    }).lean();

    const productsById = new Map(
      products.map((product) => [
        String(product._id),
        product as UnknownRecord,
      ]),
    );

    // Build a trusted snapshot from database product information.
    const trustedItems = requestedItems.map((item, index) => {
      const product = productsById.get(item.productId);

      if (!product) {
        throw new Error(
          `The product for cart item ${index + 1} was not found.`,
        );
      }

      const name = getString(product.name);
      const slug = getString(product.slug);
      const sellerId = String(product.addedBy ?? "").trim();
      const unitPrice = getSizePrice(product, item.size.label);
      const requiredQuantity =
        quantityByProductId.get(item.productId) ?? 0;

      if (
        !name ||
        !slug ||
        !Types.ObjectId.isValid(sellerId)
      ) {
        throw new Error(`Product ${item.productId} is incomplete.`);
      }

      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        throw new Error(
          `Size "${item.size.label}" is unavailable for "${name}".`,
        );
      }

      const stock = Number(product.countInStock);

      if (!Number.isInteger(stock) || stock < requiredQuantity) {
        throw new Error(`"${name}" does not have enough stock available.`);
      }

      const images = Array.isArray(product.images) ? product.images : [];
      const firstImage = images.find(isRecord);

      if (!isRecord(firstImage) || !getString(firstImage.url)) {
        throw new Error(`"${name}" does not have a valid product image.`);
      }

      const color = validateColor(product, item.color);
      const roundedUnitPrice = roundMoney(unitPrice);

      return {
        productId: new Types.ObjectId(item.productId),
        sellerId: new Types.ObjectId(sellerId),
        name,
        slug,
        image: {
          url: getString(firstImage.url),
          public_id: getString(firstImage.public_id),
        },
        size: item.size,
        color,
        quantity: item.quantity,
        unitPrice: roundedUnitPrice,
        total: roundMoney(roundedUnitPrice * item.quantity),

        // PayPal's item format.
        paypalName: `${name} — ${item.size.label}`.slice(0, 127),
        unitAmount: roundedUnitPrice.toFixed(2),
      };
    });

    const subtotal = roundMoney(
      trustedItems.reduce(
        (sum, item) => sum + item.total,
        0,
      ),
    );

    const shippingFee = roundMoney(Number(shippingRate.price));

    if (!Number.isFinite(shippingFee) || shippingFee < 0) {
      throw new Error("The selected shipping rate has an invalid price.");
    }

    const discount = roundMoney(subtotal * (discountRate / 100));
    const taxableSubtotal = roundMoney(subtotal - discount);
    const tax = roundMoney(taxableSubtotal * (taxRate / 100));

    const expectedTotal = roundMoney(
      taxableSubtotal + tax + shippingFee,
    );

    if (!Number.isFinite(expectedTotal) || expectedTotal < 0) {
      throw new Error("The order total is invalid.");
    }

    const paypalItems = trustedItems.map((item) => ({
      name: item.paypalName,
      quantity: item.quantity,
      unitAmount: item.unitAmount,
    }));

    const paypalOrder = await createPayPalOrder({
      currencyCode: "USD",
      items: paypalItems,
      shippingAmount: shippingFee.toFixed(2),
      taxAmount: tax.toFixed(2),
      discountAmount: discount.toFixed(2),
    });

    if (!paypalOrder.id) {
      throw new Error("PayPal did not return an order ID.");
    }

    /*
     * Save the exact checkout details used to create this PayPal order.
     * The capture route will retrieve this record rather than trusting
     * cart items and shipping details sent again by the browser.
     */
    await Product.db.collection("paypal_checkouts").insertOne({
      paypalOrderId: paypalOrder.id,
      userId: ownerId,
      shippingRateId: new Types.ObjectId(shippingRateId),
      items: trustedItems.map(
        ({ paypalName, unitAmount, ...item }) => item,
      ),
      subtotal,
      shippingFee,
      taxRate,
      discountRate,
      tax,
      discount,
      total: expectedTotal,
      currency: "USD",
      status: "pending",
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    });

    return NextResponse.json({
      id: paypalOrder.id,
      status: paypalOrder.status,
    });
  } catch (error) {
    console.error("Failed to create PayPal order:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to create the PayPal order.",
      },
      { status: 400 },
    );
  }
}
