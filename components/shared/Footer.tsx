import Image from "next/image";
import Link from "next/link";

const Footer = () => {
  return (
    <footer className="mt-16 rounded-lg border-t border-gray-300 bg-gray-100 p-8 text-gray-700 transition-colors duration-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
      <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col items-center gap-4 md:items-start">
          <Link href="/" className="flex items-center gap-1">
            <Image
              src="/images/logo.jpeg"
              alt="ZiaDeTailor logo"
              width={60}
              height={60}
              className="rounded-md"
            />

            <p className="mx-5 hidden text-md font-medium tracking-wider text-gray-900 dark:text-gray-100 md:block">
              ZIADETAILOR.
            </p>
          </Link>

          <div className="text-center text-sm text-gray-600 dark:text-gray-400 md:text-left">
            <p>© {new Date().getFullYear()} ZiaDeTailor.</p>
            <p>All rights reserved.</p>
          </div>
        </div>

        <div className="flex flex-col items-center gap-2 text-sm md:items-start">
          <p className="font-semibold tracking-wide text-gray-900 underline dark:text-gray-100">
            CUSTOMER INFORMATION
          </p>

          <Link
            href="/about"
            className="text-gray-700 transition-colors hover:text-blue-600 hover:underline dark:text-gray-300 dark:hover:text-blue-400"
          >
            About, shipping & returns
          </Link>

          <Link
            href="/shippingrates"
            className="text-gray-700 transition-colors hover:text-blue-600 hover:underline dark:text-gray-300 dark:hover:text-blue-400"
          >
            Shipping rates
          </Link>
        </div>

        <div className="flex flex-col items-center gap-2 text-sm md:items-start">
          <p className="font-semibold tracking-wide text-gray-900 underline dark:text-gray-100">
            CONTACT
          </p>

          <p>
            <span className="font-semibold text-gray-900 dark:text-gray-100">
              Email:
            </span>{" "}
            <a
              href="mailto:ziadetailor@gmail.com"
              className="text-gray-700 transition-colors hover:text-blue-600 hover:underline dark:text-gray-300 dark:hover:text-blue-400"
            >
              ziadetailor@gmail.com
            </a>
          </p>

          <p>
            <span className="font-semibold text-gray-900 dark:text-gray-100">
              Phone:
            </span>{" "}
            <a
              href="tel:+16145894103"
              className="text-gray-700 transition-colors hover:text-blue-600 hover:underline dark:text-gray-300 dark:hover:text-blue-400"
            >
              +1 (614) 589-4103
            </a>
          </p>

          <p className="font-semibold text-gray-900 dark:text-gray-100">
            Address:
          </p>

          <address className="text-center not-italic leading-tight text-gray-700 dark:text-gray-300 md:text-left">
            1422 Weldon Avenue
            <br />
            Columbus, OH 43224
            <br />
            USA
          </address>

          <a
            href="https://www.google.com/maps/place/40%C2%B001'39.2%22N+82%C2%B058'28.1%22W/@40.0275459,-82.9770469,17z/data=!3m1!4b1!4m4!3m3!8m2!3d40.0275459!4d-82.974472?hl=en&entry=ttu"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 transition-colors hover:underline dark:text-blue-400"
          >
            View on Google Maps
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
