import { Inter } from "next/font/google";
import "./globals.css";
import { CloudWiseProvider } from "@/components/providers/CloudWiseProvider";
import AppShell from "@/components/layout/AppShell";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata = {
  title: "CloudWise — Cloud Service Model & Cost Advisor",
  description:
    "Evaluate IaaS, PaaS, SaaS, and deployment models, compare monthly cloud TCO, and simulate 24-hour elastic scaling.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased">
        <CloudWiseProvider>
          <AppShell>{children}</AppShell>
        </CloudWiseProvider>
      </body>
    </html>
  );
}
