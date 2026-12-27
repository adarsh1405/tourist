import type { Metadata } from "next";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import TravelProvider from "@/components/TravelProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Puri Tours | Odisha, at heart", template: "%s | Puri Tours" },
  description: "Discover a more soulful Odisha. Explore Puri, Konark, Chilika and living craft traditions. Compare stays and cabs, save journeys and build your trip estimate.",
};

// Old /#booking links open the planner. This runs before hydration because the Next.js router
// drops a hash that changes while the page is still loading, before any effect can read it.
// The router can also reset the address before hashchange fires, so use the event's own URL.
const legacyBookingRedirect = `(function () {
  function redirect(address) {
    var url = new URL(address);
    if (url.pathname === '/' && url.hash === '#booking') location.replace('/plan');
  }
  redirect(location.href);
  addEventListener('hashchange', function (event) { redirect(event.newURL); });
})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <script dangerouslySetInnerHTML={{ __html: legacyBookingRedirect }} />
        <TravelProvider>
          <a className="skip-link" href="#main-content">Skip to content</a>
          <Navigation />
          <main id="main-content">{children}</main>
          <Footer />
        </TravelProvider>
      </body>
    </html>
  );
}
