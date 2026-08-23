"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Home,
  ShoppingCart,
  Search,
  Sun,
  Moon,
  User as UserIcon,
  LogOut,
  UserCircle,
  LayoutDashboard,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Pacifico } from "next/font/google";

import { SITE_NAME } from "@/utils/constants";
import { authClient } from "@/lib/auth-client";
import { useStore } from "@/store/Store";
import { UserType } from "@/utils/types";

const pacifico = Pacifico({
  subsets: ["latin"],
  weight: "400",
});

const Navbar = () => {
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  const [mounted, setMounted] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [search, setSearch] = useState("");

  const sessionResult = authClient.useSession();
  const session = sessionResult.data;
  const user = session?.user as (UserType & { id: string }) | undefined;

  const cartItemsCount = useStore((state) =>
    state.cartItems.reduce((total, item) => total + item.quantity, 0),
  );

  const clearItems = useStore((state) => state.clearItems);

  /*
   * Only show a cart number for an authenticated user.
   * Do not render the badge while Better Auth is still checking the session.
   */
  const sessionIsPending = sessionResult.isPending;
  const visibleCartItemsCount = !sessionIsPending && user ? cartItemsCount : 0;

  const role = user?.role;
  const canAccessAdmin = role === "admin" || role === "staff";

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const query = search.trim();

    const timeout = window.setTimeout(() => {
      router.push(query ? `/?query=${encodeURIComponent(query)}` : "/", {
        scroll: false,
      });
    }, 250);

    return () => window.clearTimeout(timeout);
  }, [search, router]);

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const handleLogout = async () => {
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            clearItems();
            setShowDropdown(false);
            router.refresh();
            router.push("/login");
          },
        },
      });
    } catch (error) {
      console.error("Logout failed:", error);

      clearItems();
      setShowDropdown(false);
      router.refresh();
      router.push("/login");
    }
  };

  const avatarUrl = user?.avatar?.image_url || user?.image || null;
  const firstName = user?.name?.trim().split(/\s+/)[0] || "User";
  const isDark = mounted && theme === "dark";

  return (
    <nav className="fixed inset-x-0 top-0 z-50 border-b border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
      <div className="mx-auto flex min-h-16 w-full max-w-screen-2xl items-center justify-between gap-3 px-3 py-2 sm:gap-4 sm:px-4 lg:px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2"
          aria-label={`${SITE_NAME} home`}
        >
          <Image
            src="/images/logo.jpeg"
            alt={`${SITE_NAME} logo`}
            width={120}
            height={120}
            className="h-10 w-10 rounded-md object-cover sm:h-11 sm:w-11"
            priority
          />

          <p
            className={`hidden text-2xl font-bold text-gray-900 md:block dark:text-gray-100 ${pacifico.className}`}
          >
            {SITE_NAME}
          </p>
        </Link>

        <div className="order-3 flex w-full items-center sm:order-2 sm:w-auto sm:flex-1 sm:justify-center">
          <div className="flex w-full max-w-md items-center gap-2 rounded-md bg-white px-2 py-1 shadow-sm ring-1 ring-gray-200 transition-colors dark:bg-gray-800 dark:ring-gray-700">
            <Search className="h-4 w-4 shrink-0 text-gray-500 dark:text-gray-300" />

            <input
              id="search"
              type="search"
              placeholder="Search..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full bg-transparent py-1 text-sm text-gray-700 outline-none placeholder:text-gray-400 dark:text-gray-200 dark:placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className="order-2 flex shrink-0 items-center gap-3 sm:order-3 sm:gap-4">
          <Link
            href="/"
            aria-label="Home"
            className="rounded p-1 transition hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <Home className="h-5 w-5 text-gray-600 dark:text-gray-300" />
          </Link>

          <Link
            href="/cart"
            className="relative rounded p-1 transition hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label={
              visibleCartItemsCount > 0
                ? `Shopping cart with ${visibleCartItemsCount} items`
                : "Shopping cart"
            }
          >
            <ShoppingCart className="h-5 w-5 text-gray-600 dark:text-gray-300" />

            {visibleCartItemsCount > 0 && (
              <span className="absolute -right-2 -top-2 min-w-4 rounded-full bg-red-600 px-1 py-0.5 text-center text-[10px] font-bold leading-none text-white">
                {visibleCartItemsCount > 99 ? "99+" : visibleCartItemsCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            className="relative flex h-7 w-7 items-center justify-center rounded transition hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label="Toggle theme"
          >
            <Moon
              className={`absolute h-4 w-4 text-gray-600 transition-all dark:text-gray-300 ${
                isDark
                  ? "scale-0 -rotate-90 opacity-0"
                  : "scale-100 rotate-0 opacity-100"
              }`}
            />

            <Sun
              className={`absolute h-4 w-4 text-gray-600 transition-all dark:text-gray-300 ${
                isDark
                  ? "scale-100 rotate-0 opacity-100"
                  : "scale-0 rotate-90 opacity-0"
              }`}
            />
          </button>

          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowDropdown((value) => !value)}
                className="flex max-w-32 items-center gap-2 rounded px-1 py-1 transition hover:bg-gray-100 dark:hover:bg-gray-800 sm:max-w-48"
                aria-expanded={showDropdown}
                aria-label="Open user menu"
              >
                {avatarUrl ? (
                  <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-gray-200 dark:border-gray-700">
                    <Image
                      src={avatarUrl}
                      alt={user.name || "User"}
                      fill
                      sizes="32px"
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800">
                    <UserIcon className="h-4 w-4 text-gray-500 dark:text-gray-300" />
                  </div>
                )}

                <span className="hidden truncate text-sm font-medium text-gray-700 sm:block dark:text-gray-200">
                  {firstName}
                </span>
              </button>

              {showDropdown && (
                <div className="absolute right-0 z-50 mt-2 w-48 rounded-md border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-gray-800">
                  {canAccessAdmin && (
                    <Link
                      href="/admin"
                      className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-700"
                      onClick={() => setShowDropdown(false)}
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      Admin
                    </Link>
                  )}

                  <Link
                    href="/profile"
                    className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-700"
                    onClick={() => setShowDropdown(false)}
                  >
                    <UserCircle className="h-4 w-4" />
                    Profile
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="rounded px-1 py-1 text-sm font-medium text-gray-700 transition hover:text-black dark:text-gray-200 dark:hover:text-white"
            >
              Login
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
