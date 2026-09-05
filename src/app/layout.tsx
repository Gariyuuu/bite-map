import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { PaletteProvider } from "@/components/shared/palette-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CLERK_ENABLED } from "@/lib/env";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://bite-map.vercel.app";
const SITE_DESCRIPTION =
  "Discover restaurants, track everywhere you've eaten, and journal food memories with the people you eat with.";

export const metadata: Metadata = {
  // metadataBase feeds every OG/Twitter preview URL — without it the shared
  // card resolves against whatever host rendered the page.
  metadataBase: new URL(SITE_URL),
  title: { default: "Bite Map — Your Food Exploration OS", template: "%s · Bite Map" },
  description: SITE_DESCRIPTION,
  applicationName: "Bite Map",
  authors: [{ name: "Gary Wang" }],
  creator: "Gary Wang",
  manifest: "/manifest.webmanifest",
  // opengraph-image.tsx / twitter-image.tsx in this directory fill in the images.
  openGraph: {
    type: "website",
    siteName: "Bite Map",
    title: "Bite Map — Your Food Exploration OS",
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Bite Map — Your Food Exploration OS",
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  // lets the floating bottom nav sit correctly against the home indicator
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fefefe" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <PaletteProvider>
        <TooltipProvider delay={200}>
          {children}
          <Toaster />
        </TooltipProvider>
      </PaletteProvider>
    </ThemeProvider>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  const body = (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <Providers>{children}</Providers>
      </body>
    </html>
  );

  if (!CLERK_ENABLED) return body;

  return <ClerkProvider>{body}</ClerkProvider>;
}
