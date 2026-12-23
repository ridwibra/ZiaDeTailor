"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

const SettingPage = () => {
  const [taxRate, setTaxRate] = useState("8");
  const [discountRate, setDiscountRate] = useState("0");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await fetch("/api/settings");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch settings.");
        }

        setTaxRate(String(data.settings.taxRate));
        setDiscountRate(String(data.settings.discountRate));
      } catch (error) {
        console.error("Fetch settings error:", error);
        toast.error(
          error instanceof Error ? error.message : "Failed to load settings.",
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const handleSave = async () => {
    const tax = Number(taxRate);
    const discount = Number(discountRate);

    if (
      taxRate.trim() === "" ||
      discountRate.trim() === "" ||
      !Number.isFinite(tax) ||
      !Number.isFinite(discount) ||
      tax < 0 ||
      tax > 100 ||
      discount < 0 ||
      discount > 100
    ) {
      toast.error("Enter valid percentages between 0 and 100.");
      return;
    }

    try {
      setIsSaving(true);

      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          taxRate: tax,
          discountRate: discount,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save settings.");
      }

      setTaxRate(String(data.settings.taxRate));
      setDiscountRate(String(data.settings.discountRate));

      toast.success("Settings saved successfully.");
    } catch (error) {
      console.error("Save settings error:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to save settings.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const inputClass =
    "w-full min-w-0 rounded-xl border border-slate-300 bg-white px-4 py-3 pr-12 text-base text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:focus:border-teal-400 dark:focus:ring-teal-400/10";

  return (
    <main className="min-h-screen bg-slate-50 px-4 pb-10 pt-24 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100 sm:px-6 sm:pb-12 sm:pt-28 lg:px-8">
      <div className="mx-auto w-full max-w-4xl space-y-6 sm:space-y-8">
        <header className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-teal-700 dark:text-teal-400">
            Store Management
          </p>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Tax & Discount Settings
          </h1>

          <p className="max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400 sm:text-base">
            Manage the tax and discount percentages applied to customer orders.
          </p>
        </header>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900 sm:rounded-3xl">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800 sm:px-8 sm:py-5">
            <h2 className="text-base font-semibold sm:text-lg">
              Pricing adjustments
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Configure the percentages used when calculating customer orders.
            </p>
          </div>

          <div className="p-5 sm:p-8">
            {isLoading ? (
              <div
                className="flex min-h-56 items-center justify-center gap-3 text-sm text-slate-500 dark:text-slate-400"
                role="status"
              >
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-teal-600 dark:border-slate-700 dark:border-t-teal-400" />
                Loading settings...
              </div>
            ) : (
              <div className="space-y-7">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="min-w-0">
                    <label
                      htmlFor="taxRate"
                      className="mb-2 block text-sm font-semibold text-slate-800 dark:text-slate-200"
                    >
                      Tax percentage
                    </label>

                    <div className="relative">
                      <input
                        id="taxRate"
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={taxRate}
                        onChange={(e) => setTaxRate(e.target.value)}
                        className={inputClass}
                        placeholder="Enter tax percentage"
                      />

                      <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-400 dark:text-slate-500">
                        %
                      </span>
                    </div>

                    <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
                      Percentage added to the taxable order amount.
                    </p>
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor="discountRate"
                      className="mb-2 block text-sm font-semibold text-slate-800 dark:text-slate-200"
                    >
                      Discount percentage
                    </label>

                    <div className="relative">
                      <input
                        id="discountRate"
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={discountRate}
                        onChange={(e) => setDiscountRate(e.target.value)}
                        className={inputClass}
                        placeholder="Enter discount percentage"
                      />

                      <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-400 dark:text-slate-500">
                        %
                      </span>
                    </div>

                    <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
                      Percentage deducted from the order subtotal.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                    Changes apply to new orders after they are saved.
                  </p>

                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={isSaving}
                    className="inline-flex w-full items-center justify-center rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-500/25 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-teal-500 dark:hover:bg-teal-400 dark:focus-visible:ring-teal-400/25 sm:w-auto"
                  >
                    {isSaving ? (
                      <>
                        <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                        Saving...
                      </>
                    ) : (
                      "Save settings"
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
};

export default SettingPage;
