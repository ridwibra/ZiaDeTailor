import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Package, ShoppingBag } from "lucide-react";

export const metadata: Metadata = {
  title: "Order Confirmed",
  description: "Your ZiaDeTailor order has been received.",
  robots: {
    index: false,
    follow: false,
  },
};

type OrderSuccessPageProps = {
  searchParams: Promise<{
    orderId?: string;
  }>;
};

export default async function OrderSuccessPage({
  searchParams,
}: OrderSuccessPageProps) {
  const { orderId } = await searchParams;

  return (
    <main className="min-h-screen bg-gray-50 px-4 pb-12 pt-24 text-gray-900 dark:bg-gray-950 dark:text-gray-100 sm:px-6 sm:pt-28 lg:px-8 lg:pt-32">
      <div className="mx-auto max-w-2xl">
        <section className="rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300">
            <CheckCircle2 className="h-9 w-9" />
          </div>

          <p className="mt-6 text-sm font-semibold uppercase tracking-[0.16em] text-green-700 dark:text-green-300">
            Payment successful
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Thank you for your order!
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-gray-600 dark:text-gray-300 sm:text-base">
            Your payment was completed successfully. We have received your order
            and will begin processing it soon.
          </p>

          {orderId ? (
            <div className="mt-6 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-left dark:border-gray-700 dark:bg-gray-900">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Order reference
              </p>

              <p className="mt-1 break-all font-mono text-sm text-gray-900 dark:text-white">
                {orderId}
              </p>
            </div>
          ) : null}

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <Link
              href="/profile"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-500/30 dark:bg-teal-500 dark:text-gray-950 dark:hover:bg-teal-400"
            >
              <Package className="h-4 w-4" />
              View my orders
            </Link>

            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-800 transition hover:bg-gray-100 focus:outline-none focus:ring-4 focus:ring-gray-300/30 dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-700"
            >
              <ShoppingBag className="h-4 w-4" />
              Continue shopping
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
