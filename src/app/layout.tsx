import type { Metadata } from "next";
import { Albert_Sans } from "next/font/google";
import "./globals.css";
import "./theme-bridge.css";
import ReduxProvider from "@/providers/ReduxProvider";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { Toaster } from "react-hot-toast";
// Albert Sans: one geometric family for headings, numerals and body (bento theme).
// Both variables point at it so every existing font-[family-name:var(--font-display)] keeps working.
const display = Albert_Sans({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const body = Albert_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "EmoTales Admin",
  description: "Manage the EmoTales story library, members and plans.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ReduxProvider>
          {children}

          <ToastContainer
            position="top-right"
            autoClose={3000}
            hideProgressBar={false}
            newestOnTop
            closeOnClick
            pauseOnHover
            theme="light"
            
          />
          <Toaster position="top-right" />
        </ReduxProvider>
      </body>
    </html>
  );
}