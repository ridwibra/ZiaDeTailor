import type { Metadata } from "next";

import ProductList from "@/components/ProductList";
import HomeBanner from "@/components/shared/Banner";

export const metadata: Metadata = {
  title: "Custom Tailoring & African Fashion",
  description:
    "Shop custom tailoring, African-inspired clothing, bespoke garments, alterations, and embroidery from ZiaDeTailor.",
  alternates: {
    canonical: "/",
  },
};

export default async function HomePage({
  searchParams,
}: {
  searchParams?: Promise<{
    category?: string;
    sort?: string;
    query?: string;
    subcategory?: string;
  }>;
}) {
  const params = searchParams ? await searchParams : {};

  return (
    <main className="min-h-screen space-y-12 bg-gray-50 px-2 pt-[64px] dark:bg-gray-950 sm:px-4 sm:pt-16 lg:px-6">
      <HomeBanner />

      <ProductList
        category={params.category || ""}
        sort={params.sort || ""}
        query={params.query || ""}
        subcategory={params.subcategory || ""}
      />
    </main>
  );
}
