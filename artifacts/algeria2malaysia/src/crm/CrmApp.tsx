import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Link, Route, Router, Switch, useLocation } from "wouter";
import { LayoutDashboard, Columns3, Users, Plus, LogOut, Handshake, Wallet, MessageCircle } from "lucide-react";
import { Toaster, toast } from "sonner";
import { MotionConfig, motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { signOut, useIsMember, useLeadsRealtime, useSession } from "./lib/api";
import { SOURCE_LABEL } from "./lib/types";
import { Btn, Spinner, displayName } from "./components/ui";
import NewLeadDialog from "./components/NewLeadDialog";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import PipelinePage from "./pages/PipelinePage";
import LeadsPage from "./pages/LeadsPage";
import LeadPage from "./pages/LeadPage";
import PartnersPage from "./pages/PartnersPage";
import PartnerPage from "./pages/PartnerPage";
import CommissionsPage from "./pages/CommissionsPage";
import WhatsAppConnectPage from "./pages/WhatsAppConnectPage";
import { LeadReportPage, PipelineReportPage } from "./pages/ReportPages";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: true, retry: 1 } },
});

export default function CrmApp() {
  useEffect(() => {
    document.title = "CRM — Algeria2Malaysia";
    document.documentElement.lang = "ar";
    document.documentElement.dir = "rtl";
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement("meta");
      robots.setAttribute("name", "robots");
      document.head.appendChild(robots);
    }
    robots.setAttribute("content", "noindex, nofollow");
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <div dir="rtl" className="min-h-screen bg-neutral-50 text-neutral-900">
          <Gate />
          <Toaster position="top-center" dir="rtl" richColors />
        </div>
      </MotionConfig>
    </QueryClientProvider>
  );
}

function Gate() {
  const { session, loading } = useSession();
  const member = useIsMember(!!session);

  if (!supabase) {
    return <Centered>Supabase غير مضبوط في متغيرات البيئة (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).</Centered>;
  }
  if (loading) return <Spinner />;
  if (!session) return <LoginPage />;
  if (member.isLoading) return <Spinner label="التحقق من الصلاحيات…" />;
  if (member.error) {
    return (
      <Centered>
        <p className="mb-2 font-bold">ما قدرناش نتحقق من الصلاحيات.</p>
        <p className="mb-4 text-sm text-neutral-600">تأكد أنك شغّلت ملف <code dir="ltr">supabase/crm_schema.sql</code> في Supabase.</p>
        <Btn onClick={() => signOut()}>تسجيل الخروج</Btn>
      </Centered>
    );
  }
  if (!member.data) {
    return (
      <Centered>
        <p className="mb-2 font-bold">الحساب <span dir="ltr">{session.user.email}</span> ماهوش مفعّل في الـ CRM.</p>
        <p className="mb-4 text-sm text-neutral-600">زيد الإيميل في جدول <code dir="ltr">crm_members</code> من Supabase.</p>
        <Btn onClick={() => signOut()}>تسجيل الخروج</Btn>
      </Centered>
    );
  }

  return (
    <Router base="/crm">
      <Shell email={session.user.email ?? ""} />
    </Router>
  );
}

/** /crm/new?text=…&phone=… — opened from the phone's share sheet (iPhone Shortcut / Android) */
function readShared(): { text?: string; phone?: string } | null {
  if (!/\/crm\/new\/?$/.test(window.location.pathname)) return null;
  const q = new URLSearchParams(window.location.search);
  const text = [q.get("title"), q.get("text"), q.get("url")].filter(Boolean).join("\n").trim();
  const phone = q.get("phone")?.trim();
  return { text: text || undefined, phone: phone || undefined };
}

function Shell({ email }: { email: string }) {
  const [shared] = useState(readShared);
  const [newOpen, setNewOpen] = useState(!!shared);
  const [location, navigate] = useLocation();

  useLeadsRealtime(true, (lead) => {
    if (lead.source.startsWith("website")) {
      toast.success(`عميل جديد من ${SOURCE_LABEL[lead.source]}: ${displayName(lead)}`, {
        action: { label: "افتح", onClick: () => navigate(`/leads/${lead.id}`) },
      });
    }
  });

  return (
    <>
      <header className="sticky top-0 z-30 print:hidden border-b border-neutral-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2 font-extrabold text-brand-800">
            <span className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-900 text-xs text-white shadow-sm shadow-brand-900/20">A2M</span>
            <span className="hidden sm:inline">CRM</span>
          </Link>
          <nav className="hidden items-center gap-1 lg:flex">
            <NavItems />
          </nav>
          <div className="ms-auto flex items-center gap-2">
            <Btn variant="primary" onClick={() => setNewOpen(true)}>
              <Plus className="size-4" /> <span>عميل جديد</span>
            </Btn>
            <span className="hidden text-xs text-neutral-500 lg:inline" dir="ltr">{email}</span>
            <Btn variant="ghost" onClick={() => signOut()} title="تسجيل الخروج" aria-label="تسجيل الخروج">
              <LogOut className="size-4" />
            </Btn>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto border-t border-neutral-100 px-3 py-2 lg:hidden">
          <NavItems />
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 print:max-w-none print:p-0">
        <motion.div
          key={location.split("?")[0]}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
        <Switch>
          <Route path="/" component={DashboardPage} />
          <Route path="/pipeline" component={PipelinePage} />
          <Route path="/leads" component={LeadsPage} />
          <Route path="/leads/:id/report">{(params) => <LeadReportPage id={params.id} />}</Route>
          <Route path="/leads/:id">{(params) => <LeadPage id={params.id} />}</Route>
          <Route path="/report" component={PipelineReportPage} />
          <Route path="/partners" component={PartnersPage} />
          <Route path="/partners/:id">{(params) => <PartnerPage id={params.id} />}</Route>
          <Route path="/commissions" component={CommissionsPage} />
          <Route path="/whatsapp" component={WhatsAppConnectPage} />
          <Route path="/new" component={DashboardPage} />
          <Route><p className="py-16 text-center text-neutral-500">الصفحة غير موجودة.</p></Route>
        </Switch>
        </motion.div>
      </main>

      <NewLeadDialog
        open={newOpen}
        onClose={() => {
          setNewOpen(false);
          if (shared) navigate("/", { replace: true });
        }}
        initialText={shared?.text}
        initialPhone={shared?.phone}
      />
    </>
  );
}

function NavItems() {
  return (
    <>
      <NavItem href="/" icon={<LayoutDashboard className="size-4" />} label="لوحة القيادة" />
      <NavItem href="/pipeline" icon={<Columns3 className="size-4" />} label="Pipeline" />
      <NavItem href="/leads" icon={<Users className="size-4" />} label="العملاء" />
      <NavItem href="/partners" icon={<Handshake className="size-4" />} label="الشركاء" />
      <NavItem href="/commissions" icon={<Wallet className="size-4" />} label="العمولات" />
      <NavItem href="/whatsapp" icon={<MessageCircle className="size-4" />} label="الواتساب" />
    </>
  );
}

function NavItem({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  const [location] = useLocation();
  const active = href === "/" ? location === "/" : location.startsWith(href);
  return (
    <Link
      href={href}
      className={cn(
        "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors",
        active ? "bg-brand-50 text-brand-800" : "text-neutral-600 hover:bg-neutral-100",
      )}
    >
      {icon} {label}
    </Link>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-md rounded-2xl border border-neutral-200 bg-white p-6 text-center">{children}</div>
    </div>
  );
}
