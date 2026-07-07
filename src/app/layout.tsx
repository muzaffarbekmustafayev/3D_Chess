import type { Metadata } from "next";
import { Cinzel, Inter } from "next/font/google";
import "./globals.css";

// Premium type pairing: Cinzel (display/serif) for headings, Inter for body.
const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Royal Chess 3D — Premium 3D Chess",
  description:
    "A premium, browser-based 3D chess game with AI (minimax + alpha-beta) and local two-player modes. Built with Next.js, Three.js and TypeScript.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cinzel.variable} ${inter.variable}`}>
      <head>
        {/* Tailwind via CDN (per project requirement). We append the CDN script
            ourselves and set the config in its onload, so the theme is always
            applied regardless of script ordering / framework hoisting. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                var s = document.createElement('script');
                s.src = 'https://cdn.tailwindcss.com';
                s.onload = function () {
                  tailwind.config = {
                    theme: {
                      extend: {
                        fontFamily: {
                          display: ['var(--font-display)', 'serif'],
                          body: ['var(--font-body)', 'sans-serif'],
                        },
                        colors: { gold: '#f5c451', teal: '#4fd1c5', royal: '#2a2150' },
                      },
                    },
                  };
                };
                document.head.appendChild(s);
              })();
            `,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
