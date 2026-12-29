import { useState, useEffect, Suspense } from "react";
import { AnimatePresence } from "framer-motion";
import Providers from "./providers";
import Router, { PAGES_WITH_NAVBAR, PAGES_WITH_FOOTER } from "./router";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PageTransition from "@/components/shared/PageTransition";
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
      <div className="min-h-screen bg-white flex flex-col">
        {PAGES_WITH_NAVBAR.has(page) && <Navbar />}
        <main className="flex-1">
          <AnimatePresence mode="wait">
            <PageTransition key={page} pageKey={page}>
              <Suspense fallback={
                <div className="min-h-screen grid place-items-center">
                  <div className="w-9 h-9 rounded-full border-[3px] border-green-100 border-t-green-600 animate-spin" role="status" aria-label="جارٍ التحميل" />
                </div>
              }>
                <Router page={page} state={state} />
              </Suspense>
            </PageTransition>
          </AnimatePresence>
        </main>
        {PAGES_WITH_FOOTER.has(page) && <Footer />}
      </div>
    </Providers>
  );
}
