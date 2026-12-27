import { useState, useEffect, Suspense } from "react";
import Providers from "./providers";
import Router, { PAGES_WITH_NAVBAR, PAGES_WITH_FOOTER, PAGES_WITH_OWN_CONTACT } from "./router";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PageTransition from "@/components/shared/PageTransition";
import FloatingWhatsApp from "@/components/shared/FloatingWhatsApp";
import { getNavState, subscribeNav, handlePopState } from "@/hooks/useNavigate";

export default function App() {
  const [nav, setNav] = useState(getNavState);

  useEffect(() => subscribeNav(() => setNav(getNavState())), []);

  useEffect(() => {
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const { page, state } = nav;

  return (
    <Providers>
      <div className="site min-h-screen bg-white flex flex-col">
        {PAGES_WITH_NAVBAR.has(page) && <Navbar page={page} />}
        <main className="flex-1">
          <Suspense fallback={<div className="min-h-screen grid place-items-center"><div className="loader" role="status" aria-label="جارٍ التحميل" /></div>}>
            <PageTransition pageKey={page}>
              <Router key={page} page={page} state={state} />
            </PageTransition>
          </Suspense>
        </main>
        {PAGES_WITH_FOOTER.has(page) && <Footer />}
        {!PAGES_WITH_OWN_CONTACT.has(page) && <FloatingWhatsApp page={page} />}
      </div>
    </Providers>
  );
}
