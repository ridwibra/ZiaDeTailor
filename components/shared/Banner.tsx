"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Autoplay, Navigation, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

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
    public_id?: string;
  };
};

const sortBanners = (items: Banner[]): Banner[] => {
  return [...items]
    .filter(
      (banner) =>
        banner.active !== false &&
        Boolean(banner._id) &&
        Boolean(banner.image?.url),
    )
    .sort((a, b) => {
      /*
       * `order` is optional in the client response type, even though the
       * Mongoose schema normally creates it. Convert both values to real
       * numbers before comparing, so TypeScript cannot see `undefined`.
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

      const aCreatedAt = new Date(a.createdAt).getTime();
      const bCreatedAt = new Date(b.createdAt).getTime();

      return bCreatedAt - aCreatedAt;
    });
};

export default function HomeBanner() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchBanners = useCallback(async (signal?: AbortSignal) => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/banner", {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
        signal,
      });

      const contentType = response.headers.get("content-type") ?? "";

      if (!response.ok) {
        const message = await response.text().catch(() => "");

        throw new Error(
          message || `Unable to load banners (${response.status}).`,
        );
      }

      if (!contentType.includes("application/json")) {
        const responseText = await response.text().catch(() => "");

        throw new Error(
          `Banner endpoint returned non-JSON content: ${responseText.slice(
            0,
            120,
          )}`,
        );
      }

      const data: unknown = await response.json();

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

      setError(
        error instanceof Error ? error.message : "Unable to load banners.",
      );

      setBanners([]);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    void fetchBanners(controller.signal);

    return () => controller.abort();
  }, [fetchBanners]);

  const bannerFrameClassName =
    "relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-gray-950 sm:aspect-[5/2] lg:aspect-[21/9]";

  if (loading) {
    return (
      <section
        className={bannerFrameClassName}
        aria-label="Loading promotional banners"
      >
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 dark:bg-gray-800">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Loading banners...
          </p>
        </div>
      </section>
    );
  }

  if (error || banners.length === 0) {
    return (
      <section
        className={bannerFrameClassName}
        aria-label="Promotional banners"
      >
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gray-100 px-4 text-center dark:bg-gray-800">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {error || "No banners are available right now."}
          </p>

          <button
            type="button"
            onClick={() => void fetchBanners()}
            className="rounded-md bg-gray-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gray-700 focus:outline-none focus:ring-4 focus:ring-gray-500/30 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200"
          >
            Try again
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="w-full" aria-label="Promotional banners">
      <Swiper
        /*
         * Recreate Swiper when the API gives a new slide list. This avoids
         * stale slide/loop state after asynchronously loading banners.
         */
        key={banners.map((banner) => banner._id).join("-")}
        modules={[Autoplay, Pagination, Navigation]}
        slidesPerView={1}
        spaceBetween={0}
        loop={banners.length > 1}
        watchOverflow
        observer
        observeParents
        autoplay={
          banners.length > 1
            ? {
                delay: 4500,
                disableOnInteraction: false,
                pauseOnMouseEnter: true,
              }
            : false
        }
        pagination={{
          clickable: true,
          dynamicBullets: true,
        }}
        navigation={banners.length > 1}
        className={`${bannerFrameClassName} home-banner-swiper`}
      >
        {banners.map((banner, index) => {
          const imageUrl = banner.image?.url;

          if (!imageUrl) {
            return null;
          }

          return (
            <SwiperSlide key={banner._id}>
              <article className="relative h-full w-full">
                <Image
                  src={imageUrl}
                  alt={banner.title || "CrowdLang promotion"}
                  fill
                  sizes="100vw"
                  priority={index === 0}
                  loading={index === 0 ? "eager" : "lazy"}
                  className="object-cover object-center"
                />

                <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/30 to-black/10" />

                <div className="absolute inset-0 flex items-center px-5 py-8 sm:px-8 md:px-12 lg:px-16">
                  <div className="max-w-[85%] text-left text-white sm:max-w-xl">
                    {banner.title && (
                      <h2 className="text-2xl font-bold leading-tight drop-shadow sm:text-3xl md:text-4xl lg:text-5xl">
                        {banner.title}
                      </h2>
                    )}

                    {banner.subtitle && (
                      <p className="mt-2 text-sm leading-relaxed text-white/95 drop-shadow sm:mt-3 sm:text-base md:text-lg lg:text-xl">
                        {banner.subtitle}
                      </p>
                    )}

                    {banner.link && (
                      <Link
                        href={banner.link}
                        className="mt-4 inline-flex rounded-md bg-white px-4 py-2 text-sm font-semibold text-gray-950 shadow transition hover:bg-gray-200 focus:outline-none focus:ring-4 focus:ring-white/40 sm:mt-5 sm:px-5 sm:py-2.5"
                      >
                        Explore now
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            </SwiperSlide>
          );
        })}
      </Swiper>

      <style jsx global>{`
        .home-banner-swiper .swiper-button-next,
        .home-banner-swiper .swiper-button-prev {
          color: white;
          text-shadow: 0 1px 4px rgb(0 0 0 / 70%);
        }

        .home-banner-swiper .swiper-button-next::after,
        .home-banner-swiper .swiper-button-prev::after {
          font-size: 1.5rem;
          font-weight: 700;
        }

        .home-banner-swiper .swiper-pagination-bullet {
          background: white;
          opacity: 0.55;
        }

        .home-banner-swiper .swiper-pagination-bullet-active {
          background: white;
          opacity: 1;
        }

        @media (max-width: 639px) {
          .home-banner-swiper .swiper-button-next,
          .home-banner-swiper .swiper-button-prev {
            display: none;
          }
        }
      `}</style>
    </section>
  );
}
