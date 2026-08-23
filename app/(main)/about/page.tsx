import type { Metadata } from "next";
import {
  CheckCircle2,
  CircleAlert,
  PackageCheck,
  RotateCcw,
  Shirt,
  Truck,
} from "lucide-react";

export const metadata: Metadata = {
  title: "About, Shipping & Returns",
  description:
    "Learn about ZiaDeTailor, our shipping process, and our returns and refund policy.",
};

const SUPPORT_EMAIL = "support@ziadetailor.com";

const SectionHeading = ({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
}) => {
  return (
    <div className="mb-6 flex items-start gap-3 sm:mb-8">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
        {icon}
      </div>

      <div>
        <h2 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-white">
          {title}
        </h2>

        {description && (
          <p className="mt-1 text-sm leading-relaxed text-gray-600 sm:text-base dark:text-gray-300">
            {description}
          </p>
        )}
      </div>
    </div>
  );
};

const PolicyCard = ({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  return (
    <section
      className={`rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7 dark:border-gray-700 dark:bg-gray-800 ${className}`}
    >
      {children}
    </section>
  );
};

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 pb-12 pt-[64px] text-gray-900 dark:bg-gray-950 dark:text-gray-100 sm:px-6 sm:pt-20 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 rounded-2xl bg-gradient-to-br from-teal-700 via-cyan-700 to-slate-900 px-5 py-10 text-white shadow-lg sm:mb-10 sm:px-10 sm:py-14">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-100">
            ZiaDeTailor
          </p>

          <h1 className="mt-3 max-w-3xl text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
            Crafted for your culture, confidence, and personal style.
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-cyan-50 sm:text-lg">
            Learn about our custom tailoring, shipping process, and policies for
            returns, exchanges, and refunds.
          </p>
        </header>

        <div className="space-y-6 sm:space-y-8">
          <PolicyCard>
            <SectionHeading
              icon={<Shirt className="h-6 w-6" />}
              title="About ZiaDeTailor"
              description="Custom tailoring and African-inspired fashion made with care."
            />

            <div className="space-y-4 text-sm leading-7 text-gray-700 sm:text-base sm:leading-8 dark:text-gray-300">
              <p>
                ZiaDeTailor creates custom clothing and African-inspired fashion
                designed to celebrate culture, confidence, and individual style.
                We offer thoughtfully made garments for men, women, and
                children, including custom tailoring, alterations, embroidery,
                and made-to-measure pieces.
              </p>

              <p>
                Our collections feature vibrant fabrics, timeless silhouettes,
                and detailed craftsmanship. Whether you are shopping for
                everyday wear, a special occasion, cultural attire, or a fully
                custom design, we aim to help you find clothing that feels
                personal and fits beautifully.
              </p>

              <p>
                We appreciate every customer who supports ZiaDeTailor. Follow us
                on social media and subscribe to our newsletter for new
                arrivals, special offers, and updates.
              </p>
            </div>
          </PolicyCard>

          <PolicyCard>
            <SectionHeading
              icon={<Truck className="h-6 w-6" />}
              title="Shipping Policy"
              description="How we prepare, ship, and support your order."
            />

            <ul className="space-y-3 text-sm leading-6 text-gray-700 sm:text-base sm:leading-7 dark:text-gray-300">
              <li className="flex gap-3">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-300" />
                <span>
                  Ready-to-ship products are generally prepared within 1–3
                  business days.
                </span>
              </li>

              <li className="flex gap-3">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-300" />
                <span>
                  Custom, made-to-measure, embroidered, altered, or personalized
                  items may require additional production time. Estimated timing
                  will be provided during checkout or after your order is
                  confirmed.
                </span>
              </li>

              <li className="flex gap-3">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-300" />
                <span>
                  Delivery estimates begin after an order is processed and
                  shipped. Shipping estimates use business days and exclude
                  weekends and public holidays.
                </span>
              </li>

              <li className="flex gap-3">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-300" />
                <span>
                  Carrier delays, weather, customs processing, and other
                  circumstances outside our control may affect delivery dates.
                </span>
              </li>

              <li className="flex gap-3">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-300" />
                <span>
                  Please confirm your shipping address before placing an order.
                  ZiaDeTailor is not responsible for delays or losses caused by
                  an incorrect or incomplete address submitted by the customer.
                </span>
              </li>

              <li className="flex gap-3">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-300" />
                <span>
                  Inspect your order promptly after delivery. Contact us within
                  3 business days if an item is missing, damaged, or incorrect.
                </span>
              </li>
            </ul>
          </PolicyCard>

          <PolicyCard>
            <SectionHeading
              icon={<PackageCheck className="h-6 w-6" />}
              title="Damaged, Defective, or Incorrect Items"
              description="Please inspect your order when it arrives."
            />

            <div className="space-y-4 text-sm leading-7 text-gray-700 sm:text-base sm:leading-8 dark:text-gray-300">
              <p>
                If your item is defective, damaged in transit, or different from
                what you ordered, contact us as soon as possible. Please include
                your order number, a description of the issue, and clear photos
                of the item, packaging, and shipping label when relevant.
              </p>

              <p>
                We will review the request and work toward an appropriate
                resolution. Depending on the situation, this may include a
                replacement, repair, store credit, or refund.
              </p>
            </div>
          </PolicyCard>

          <PolicyCard>
            <SectionHeading
              icon={<RotateCcw className="h-6 w-6" />}
              title="Returns, Exchanges & Refunds"
              description="Please read these conditions before requesting a return."
            />

            <div className="space-y-8">
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  Return eligibility
                </h3>

                <p className="mt-2 text-sm leading-7 text-gray-700 sm:text-base dark:text-gray-300">
                  Eligible non-custom items may be returned within 30 days after
                  delivery. To qualify, an item must be unworn, unused,
                  unwashed, free from damage, returned with original tags and
                  packaging, and accompanied by proof of purchase or an order
                  number.
                </p>
              </div>

              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  Non-returnable items
                </h3>

                <ul className="mt-3 space-y-3 text-sm leading-6 text-gray-700 sm:text-base sm:leading-7 dark:text-gray-300">
                  <li className="flex gap-3">
                    <CircleAlert className="mt-1 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                    <span>
                      Custom-made, made-to-measure, personalized, altered, or
                      embroidered items.
                    </span>
                  </li>

                  <li className="flex gap-3">
                    <CircleAlert className="mt-1 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                    <span>Special-order products and final-sale items.</span>
                  </li>

                  <li className="flex gap-3">
                    <CircleAlert className="mt-1 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                    <span>
                      Items that have been worn, used, washed, damaged, or
                      changed after delivery.
                    </span>
                  </li>

                  <li className="flex gap-3">
                    <CircleAlert className="mt-1 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                    <span>
                      Earrings or hygiene-sensitive accessories, where
                      applicable, and gift cards.
                    </span>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  Exchanges
                </h3>

                <p className="mt-2 text-sm leading-7 text-gray-700 sm:text-base dark:text-gray-300">
                  If you need a different eligible ready-to-ship item, contact
                  us before returning the original item. Availability is not
                  guaranteed. Custom and altered garments generally cannot be
                  exchanged unless there is a verified defect or an error on our
                  part.
                </p>
              </div>

              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  Refunds
                </h3>

                <p className="mt-2 text-sm leading-7 text-gray-700 sm:text-base dark:text-gray-300">
                  After we receive and inspect an authorized return, we will
                  notify you whether it is approved. Approved refunds are issued
                  to the original payment method. Your bank, card issuer, or
                  payment provider may take 1–10 business days to post the
                  credit.
                </p>

                <p className="mt-2 text-sm leading-7 text-gray-700 sm:text-base dark:text-gray-300">
                  Original shipping charges are non-refundable unless the return
                  is due to a verified ZiaDeTailor error, defective item, or
                  incorrect item.
                </p>
              </div>
            </div>
          </PolicyCard>

          <PolicyCard className="border-teal-200 bg-teal-50 dark:border-teal-900 dark:bg-teal-950/30">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Need help with an order?
                </h2>

                <p className="mt-1 text-sm leading-6 text-gray-700 dark:text-gray-300">
                  Contact us before returning an item. We will provide the
                  appropriate return instructions and authorization details.
                </p>
              </div>

              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="inline-flex shrink-0 items-center justify-center rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-500/30 dark:bg-teal-500 dark:text-gray-950 dark:hover:bg-teal-400"
              >
                Contact support
              </a>
            </div>
          </PolicyCard>
        </div>
      </div>
    </main>
  );
}
