import { createHash } from "node:crypto";

type PayPalOrderItem = {
  name: string;
  quantity: number;
  unitAmount: string;
};

type CreatePayPalOrderInput = {
  currencyCode?: string;
  items: PayPalOrderItem[];
  shippingAmount: string;
  taxAmount?: string;
  discountAmount?: string;
};

const paypalBaseUrl =
  process.env.PAYPAL_ENV === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";

function getPayPalCredentials() {
  const clientId = process.env.PAYPAL_CLIENT_ID?.trim();
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    throw new Error(
      "Missing PAYPAL_CLIENT_ID or PAYPAL_CLIENT_SECRET environment variables.",
    );
  }

  return { clientId, clientSecret };
}

function toCents(value: string | number): number {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("Invalid checkout amount.");
  }

  return Math.round((amount + Number.EPSILON) * 100);
}

function fromCents(cents: number): string {
  return (cents / 100).toFixed(2);
}

export async function getPayPalAccessToken(): Promise<string> {
  const { clientId, clientSecret } = getPayPalCredentials();

  const basicAuth = Buffer.from(
    `${clientId}:${clientSecret}`,
  ).toString("base64");

  const response = await fetch(`${paypalBaseUrl}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });

  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.access_token) {
    console.error("PayPal token error:", {
      status: response.status,
      error: data?.error,
      errorDescription: data?.error_description,
    });

    throw new Error(
      data?.error_description || "Unable to authenticate with PayPal.",
    );
  }

  return data.access_token;
}

async function paypalFetch(path: string, options: RequestInit = {}) {
  const accessToken = await getPayPalAccessToken();

  const response = await fetch(`${paypalBaseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...options.headers,
    },
    cache: "no-store",
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    console.error("PayPal API error:", {
      status: response.status,
      name: data?.name,
      message: data?.message,
      details: data?.details,
      debugId: data?.debug_id,
    });

    throw new Error(
      data?.message || `PayPal API request failed (${response.status}).`,
    );
  }

  return data;
}

export async function createPayPalOrder({
  currencyCode = "USD",
  items,
  shippingAmount,
  taxAmount = "0.00",
  discountAmount = "0.00",
}: CreatePayPalOrderInput) {
  if (!items.length) {
    throw new Error("Cannot create a PayPal order with an empty cart.");
  }

  const formattedItems = items.map((item) => {
    if (
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      !item.name.trim()
    ) {
      throw new Error("Invalid item in checkout.");
    }

    return {
      name: item.name.trim().slice(0, 127),
      quantity: String(item.quantity),
      unit_amount: {
        currency_code: currencyCode,
        value: fromCents(toCents(item.unitAmount)),
      },
    };
  });

  const itemTotalCents = formattedItems.reduce(
    (sum, item) =>
      sum + toCents(item.unit_amount.value) * Number(item.quantity),
    0,
  );

  const shippingCents = toCents(shippingAmount);
  const taxCents = toCents(taxAmount);
  const discountCents = toCents(discountAmount);

  const totalCents =
    itemTotalCents + shippingCents + taxCents - discountCents;

  if (totalCents < 0) {
    throw new Error("Order total cannot be negative.");
  }

  return paypalFetch("/v2/checkout/orders", {
    method: "POST",
    headers: {
      "PayPal-Request-Id": crypto.randomUUID(),
      Prefer: "return=representation",
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          amount: {
            currency_code: currencyCode,
            value: fromCents(totalCents),
            breakdown: {
              item_total: {
                currency_code: currencyCode,
                value: fromCents(itemTotalCents),
              },
              shipping: {
                currency_code: currencyCode,
                value: fromCents(shippingCents),
              },
              tax_total: {
                currency_code: currencyCode,
                value: fromCents(taxCents),
              },
              discount: {
                currency_code: currencyCode,
                value: fromCents(discountCents),
              },
            },
          },
          items: formattedItems,
        },
      ],
    }),
  });
}

export async function capturePayPalOrder(orderId: string) {
  const normalizedOrderId = orderId.trim();

  if (!normalizedOrderId) {
    throw new Error("Missing PayPal order ID.");
  }

  // The same PayPal order always gets the same capture request ID.
  const requestId = createHash("sha256")
    .update(normalizedOrderId)
    .digest("hex");

  return paypalFetch(
    `/v2/checkout/orders/${encodeURIComponent(normalizedOrderId)}/capture`,
    {
      method: "POST",
      headers: {
        "PayPal-Request-Id": requestId,
        Prefer: "return=representation",
      },
      body: JSON.stringify({}),
    },
  );
}