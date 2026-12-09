import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import App from "./app/App";
import { handleReferral } from "./lib/referral";
import "./styles/index.css";

// The team CRM (/crm) and the partner page (/partner/<token>) are loaded as
// separate chunks, so public visitors never download them.
const CrmApp = lazy(() => import("./crm/CrmApp"));
const PartnerPortal = lazy(() => import("./crm/PartnerPortal"));

const path = window.location.pathname;
const redirecting = handleReferral();
const isCrm = /^\/crm(\/|$)/.test(path);
const partnerToken = path.match(/^\/partner\/([a-f0-9]{32,64})\/?$/i)?.[1];

if (!redirecting) {
  createRoot(document.getElementById("root")!).render(
    isCrm ? (
      <Suspense fallback={null}><CrmApp /></Suspense>
    ) : partnerToken ? (
      <Suspense fallback={null}><PartnerPortal token={partnerToken} /></Suspense>
    ) : (
      <App />
    ),
  );
}
