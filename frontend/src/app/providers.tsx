"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode, useState } from "react";
import { AuthProvider } from "@/lib/auth";
import { CartProvider } from "@/lib/cart";
import { ToastProvider } from "@/lib/toast";
import { UIProvider } from "@/lib/ui-state";
import { WishlistProvider } from "@/lib/wishlist";
import { I18nProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";
import { CurrencyProvider } from "@/lib/currency";
import type { Lang } from "@/lib/translate";

export default function Providers({ children, lang }: { children: ReactNode; lang: Lang }) {
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: 1 } } }));
  return (
    <QueryClientProvider client={qc}>
      <I18nProvider initial={lang}>
        <ThemeProvider>
          <CurrencyProvider>
            <ToastProvider>
              <UIProvider>
                <AuthProvider>
                  <CartProvider>
                    <WishlistProvider>{children}</WishlistProvider>
                  </CartProvider>
                </AuthProvider>
              </UIProvider>
            </ToastProvider>
          </CurrencyProvider>
        </ThemeProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}
