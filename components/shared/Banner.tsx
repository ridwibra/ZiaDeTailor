"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination, Navigation } from "swiper/modules";

import "swiper/css";
import "swiper/css/pagination";
import "swiper/css/navigation";

type Banner = {
  _id: string;
  title: string;
  subtitle?: string;
  link?: string;
  active?: boolean;
  order?: number;
  createdAt: string;
  image?: {
    url?: string;
  };
};

function sortBanners(items: Banner[]): Banner[] {
  return [...items]
    .filter(
      (banner) =>
        banner.active !== false &&
        Boolean(banner._id) &&
        Boolean(banner.image?.url),
    )
    .sort((a, b) => {
      /*
       * `order` can be missing from legacy/API response records.
       * Both resulting values are guaranteed numbers.
       */
      const aOrder =
        typeof a.order === "number" && Number.isFinite(a.order)
          ? a.order
          : Number.MAX_SAFE_INTEGER;

      const bOrder =
        typeof b.order === "number" && Number.isFinite(b.order)
          ? b.order
          : Number.MAX_SAFE_INTEGER;

      if (aOrder !== bOrder) {
        return aOrder - bOrder;
      }

      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
}

export default function HomeBanner() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    const fetchBanners = async () => {
      try {
        const res = await fetch("/api/banner", {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
          cache: "no-store",
          signal: controller.signal,
        });

        const contentType = res.headers.get("content-type") || "";

        if (!res.ok) {
          const errorText = await res.text().catch(() => "");

          throw new Error(
            errorText || `Failed to load banners (${res.status})`,
          );
        }

        if (!contentType.includes("application/json")) {
          const text = await res.text().catch(() => "");

          throw new Error(`Expected JSON, got: ${text.slice(0, 80)}`);
        }

        const data: unknown = await res.json();

        const rawBanners =
          typeof data === "object" &&
          data !== null &&
          "banners" in data &&
          Array.isArray(data.banners)
            ? (data.banners as Banner[])
            : [];

        setBanners(sortBanners(rawBanners));
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        console.error("Failed to load banners:", error);
        setBanners([]);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void fetchBanners();

    return () => controller.abort();
  }, []);

  const bannerClassName =
    "w-full aspect-[4/3] overflow-hidden rounded-xl bg-black sm:aspect-[16/9] lg:aspect-[2/1] xl:aspect-[21/9]";

  if (loading) {
    return (
      <div
        className={`flex items-center justify-center bg-gray-100 ${bannerClassName}`}
      >
        <p className="text-gray-500">Loading banners...</p>
      </div>
    );
  }

  if (!banners.length) {
    return (
      <div
        className={`flex items-center justify-center bg-gray-100 ${bannerClassName}`}
      >
        <p className="text-gray-500">No banners available</p>
      </div>
    );
  }

  return (
    <section className="w-full">
      <Swiper
        /*
         * The key makes Swiper rebuild after async banner data arrives,
         * preventing stale loop/slide state.
         */
        key={banners.map((banner) => banner._id).join("-")}
        modules={[Autoplay, Pagination, Navigation]}
        slidesPerView={1}
        spaceBetween={0}
        autoplay={{
          delay: 3500,
          disableOnInteraction: false,
        }}
        pagination={{ clickable: true }}
        navigation={banners.length > 1}
        loop={banners.length > 1}
        watchOverflow
        observer
        observeParents
        className={bannerClassName}
      >
        {banners.map((banner, index) => {
          const imageUrl = banner.image?.url;

          if (!imageUrl) {
            return null;
          }

          return (
            <SwiperSlide key={banner._id}>
              <div className="relative h-full w-full bg-black">
                <Image
                  src={imageUrl}
                  alt={banner.title || "Banner image"}
                  fill
                  sizes="100vw"
                  className="object-contain"
                  priority={index === 0}
                  loading={index === 0 ? "eager" : "lazy"}
                />

                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 px-4 text-center text-white">
                  <h2 className="mb-2 text-2xl font-bold sm:text-3xl md:text-4xl lg:text-5xl">
                    {banner.title}
                  </h2>

                  {banner.subtitle && (
                    <p className="max-w-3xl text-base sm:text-lg md:text-xl lg:text-2xl">
                      {banner.subtitle}
                    </p>
                  )}

                  {banner.link && (
                    <Link
                      href={banner.link}
                      className="mt-4 inline-block rounded-md bg-white px-4 py-2 text-sm font-semibold text-black shadow transition hover:bg-gray-200 sm:px-6 sm:text-base"
                    >
                      Explore Now
                    </Link>
                  )}
                </div>
              </div>
            </SwiperSlide>
          );
        })}
      </Swiper>
    </section>
  );
}
