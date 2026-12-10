import { useEffect, useRef, useState } from "react";
import { CheckCircle2, MessageCircle, TriangleAlert } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Btn, Card } from "../components/ui";

/**
 * Connects the WhatsApp Business *app* number to the CRM with Meta Embedded Signup
 * ("coexistence"): the number keeps working on the phone, and Meta sends every message
 * to /api/whatsapp. Public ids only here; the app secret stays on the server.
 */
const META_APP_ID = import.meta.env.VITE_META_APP_ID || "2950898581946317";
const ES_CONFIG_ID = import.meta.env.VITE_META_ES_CONFIG_ID || "1994798024811754";
const GRAPH_VERSION = "v23.0";

type SessionInfo = { waba_id?: string; phone_number_id?: string; business_id?: string };
type Status =
  | { kind: "idle" }
  | { kind: "busy"; text: string }
  | { kind: "done"; text: string }
  | { kind: "error"; text: string };

declare global {
  interface Window {
    FB?: {
      init: (opts: Record<string, unknown>) => void;
      login: (cb: (res: { authResponse?: { code?: string } | null; status?: string }) => void, opts: Record<string, unknown>) => void;
    };
    fbAsyncInit?: () => void;
  }
}

function loadSdk(): Promise<void> {
  return new Promise((resolve) => {
    if (window.FB) return resolve();
    window.fbAsyncInit = () => {
      window.FB!.init({ appId: META_APP_ID, autoLogAppEvents: false, xfbml: false, version: GRAPH_VERSION });
      resolve();
    };
    const s = document.createElement("script");
    s.src = "https://connect.facebook.net/en_US/sdk.js";
    s.async = true;
    s.defer = true;
    s.crossOrigin = "anonymous";
    document.body.appendChild(s);
  });
}

export default function WhatsAppConnectPage() {
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const session = useRef<SessionInfo>({});

  useEffect(() => {
    loadSdk().then(() => setReady(true));

    // Meta posts the new account ids (WABA + phone number) from its popup
    const onMessage = (event: MessageEvent) => {
      if (!/(^|\.)facebook\.com$/.test(new URL(event.origin).hostname)) return;
      try {
        const data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (data?.type !== "WA_EMBEDDED_SIGNUP") return;
        if (String(data.event).startsWith("FINISH")) session.current = data.data ?? {};
        else if (data.event === "CANCEL") setStatus({ kind: "error", text: "تم إلغاء الربط قبل ما يكمل." });
        else if (data.event === "ERROR") setStatus({ kind: "error", text: `Meta: ${data.data?.error_message ?? "خطأ"}` });
      } catch {
        /* not ours */
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  function connect() {
    if (!window.FB) return;
    session.current = {};
    setStatus({ kind: "busy", text: "كمّل الخطوات في نافذة Meta، وامسح الـ QR من تطبيق WhatsApp Business…" });
    window.FB.login(
      (res) => {
        const code = res.authResponse?.code;
        if (!code) {
          setStatus((s) => (s.kind === "error" ? s : { kind: "error", text: "ما كملش الربط (ما وصلناش الكود من Meta)." }));
          return;
        }
        // The session-info message can arrive a moment after the login callback
        setTimeout(() => finish(code), 1500);
      },
      {
        config_id: ES_CONFIG_ID,
        response_type: "code",
        override_default_response_type: true,
        extras: { setup: {}, featureType: "whatsapp_business_app_onboarding", sessionInfoVersion: "3" },
      },
    );
  }

  async function finish(code: string) {
    setStatus({ kind: "busy", text: "نربطو الرقم بالـ CRM…" });
    try {
      const token = (await supabase?.auth.getSession())?.data.session?.access_token;
      const res = await fetch("/api/whatsapp-onboard", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token ?? ""}` },
        body: JSON.stringify({ code, ...session.current }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
      setStatus({
        kind: "done",
        text: body.history_requested
          ? "تم الربط ✅ العملاء الجداد يدخلو وحدهم، والمحادثات القديمة راهي جاية (ساعات تاخذ شوية وقت)."
          : "تم الربط ✅ العملاء الجداد يدخلو وحدهم.",
      });
    } catch (e) {
      setStatus({ kind: "error", text: e instanceof Error ? e.message : String(e) });
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-xl font-extrabold">ربط الواتساب بالـ CRM</h1>
      <Card className="space-y-4 p-5">
        <p className="text-sm leading-7 text-neutral-700">
          الرقم يبقى يخدم في تطبيق <b>WhatsApp Business</b> في التيليفون كيما ديما، وكل رسالة جديدة تدخل للـ CRM وحدها.
        </p>
        <ol className="list-decimal space-y-1 pe-5 text-sm leading-7 text-neutral-700">
          <li>اضغط الزر، وادخل بحساب Facebook اللي هو أدمين في <b>algeria2malaysia</b>.</li>
          <li>اختار حافظة الأعمال <b>algeria2malaysia</b>، ومن بعد «ربط تطبيق WhatsApp Business».</li>
          <li>امسح الـ QR من التيليفون: WhatsApp Business ← الإعدادات ← الأجهزة المرتبطة.</li>
          <li>كي يسقسيك على <b>مشاركة سجل المحادثات</b>، قول نعم باش يدخلو العملاء القدام تاني.</li>
        </ol>
        <Btn variant="primary" onClick={connect} disabled={!ready || status.kind === "busy"} loading={status.kind === "busy"}>
          <MessageCircle className="size-4" /> {ready ? "ربط WhatsApp Business" : "جاري التحميل…"}
        </Btn>
        {status.kind !== "idle" && (
          <div
            className={
              status.kind === "error"
                ? "flex gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-800"
                : status.kind === "done"
                  ? "flex gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-800"
                  : "rounded-lg bg-neutral-100 p-3 text-sm text-neutral-700"
            }
          >
            {status.kind === "error" && <TriangleAlert className="size-4 shrink-0" />}
            {status.kind === "done" && <CheckCircle2 className="size-4 shrink-0" />}
            <span>{status.text}</span>
          </div>
        )}
      </Card>
    </div>
  );
}
