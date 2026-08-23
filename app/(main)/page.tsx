import ProductList from "@/components/ProductList";
import HomeBanner from "@/components/shared/Banner";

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
    <main className="min-h-screen space-y-12 bg-gray-50 px-2  pt-[80px] dark:bg-gray-950 sm:px-4 sm:pt-16 lg:px-6">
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
