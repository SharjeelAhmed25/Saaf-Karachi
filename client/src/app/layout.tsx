import type { Metadata } from "next";
import { AuthProvider } from "@/features/auth/auth-context";
import { RouteProgress } from "@/components/route-progress";
import { ToastProvider } from "@/components/toast-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Saaf Karachi | A cleaner city starts together",
  description: "Smart waste management and civic monitoring for Karachi.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col"><AuthProvider><ToastProvider><RouteProgress />{children}</ToastProvider></AuthProvider></body>
    </html>
  );
}
