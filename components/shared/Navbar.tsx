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
  const [sessionFailed, setSessionFailed] = useState(false);

  const sessionResult = authClient.useSession();

  const session = sessionFailed ? null : sessionResult.data;
  const user = session?.user as (UserType & { id: string }) | undefined;

  const cartItemsCount = useStore((state) =>
    state.cartItems.reduce((total, item) => total + item.quantity, 0),
  );

  const clearItems = useStore((state) => state.clearItems);

  /*
   * Do not show any cart count until Better Auth has resolved the session.
   * A cart badge is visible only when an authenticated user exists.
   */
  const sessionIsLoading =
    !sessionFailed && !sessionResult.data && !sessionResult.error;

  const visibleCartItemsCount = !sessionIsLoading && user ? cartItemsCount : 0;

  const role = user?.role;
  const canAccessAdmin = role === "admin" || role === "staff";

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (sessionResult.error) {
      setSessionFailed(true);
    }
  }, [sessionResult.error]);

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

      /*
       * Clear the client cart even if the sign-out request fails, so a
       * following user on this browser cannot see the previous cart.
       */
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
    <nav className="fixed left-0 top-0 z-50 flex w-full items-center justify-between border-b border-gray-200 bg-white px-4 py-2 dark:border-gray-700 dark:bg-gray-900">
      <Link href="/" className="flex items-center gap-2">
        <Image
          src="/images/logo.jpeg"
          alt={`${SITE_NAME} logo`}
          width={120}
          height={120}
          className="rounded-md"
          priority
        />

        <p
          className={`hidden text-2xl font-bold text-gray-900 md:block dark:text-gray-100 ${pacifico.className}`}
        >
          {SITE_NAME}
        </p>
      </Link>

      <div className="flex items-center gap-6">
        <div className="ml-2 flex w-28 items-center gap-2 rounded-md bg-white px-2 py-1 shadow-sm ring-1 ring-gray-200 transition-colors duration-300 sm:w-40 md:w-56 dark:bg-gray-800 dark:ring-gray-700">
          <Search className="h-3 w-3 text-gray-500 sm:h-4 sm:w-4 dark:text-gray-300" />

          <input
            id="search"
            type="search"
            placeholder="Search..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full bg-transparent text-xs text-gray-700 outline-none sm:text-sm dark:text-gray-200"
          />
        </div>

        <Link href="/" aria-label="Home">
          <Home className="h-5 w-5 text-gray-600 transition-colors dark:text-gray-300" />
        </Link>

        <Link href="/cart" className="relative" aria-label="Shopping cart">
          <ShoppingCart className="h-5 w-5 text-gray-600 transition-colors dark:text-gray-300" />

          {visibleCartItemsCount > 0 && (
            <span className="absolute -right-2 -top-2 rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
              {visibleCartItemsCount}
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          className="relative flex h-6 w-6 items-center justify-center"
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

        {sessionIsLoading ? null : user ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowDropdown((value) => !value)}
              className="group flex cursor-pointer items-center gap-2"
              aria-expanded={showDropdown}
              aria-label="Open user menu"
            >
              {avatarUrl ? (
                <div className="relative h-8 w-8 overflow-hidden rounded-full border border-gray-200 dark:border-gray-700">
                  <Image
                    src={avatarUrl}
                    alt={user.name || "User"}
                    fill
                    sizes="32px"
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800">
                  <UserIcon className="h-4 w-4 text-gray-500" />
                </div>
              )}

              <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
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
            className="text-sm font-medium text-gray-700 hover:text-black dark:text-gray-200 dark:hover:text-white"
          >
            Login
          </Link>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
