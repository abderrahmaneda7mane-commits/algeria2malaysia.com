import { useState } from "react";
import { Lock } from "lucide-react";
import { signIn } from "../lib/api";
import { Btn, Field, TextInput } from "../components/ui";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signIn(email.trim(), password);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      setError(/invalid/i.test(msg) ? "الإيميل أو كلمة السر غالطين." : msg || "ما قدرناش ندخلوك.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-white p-7 shadow-2xl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 grid size-12 place-items-center rounded-xl bg-brand-700 text-white">
            <Lock className="size-5" />
          </div>
          <h1 className="text-xl font-extrabold text-neutral-900">Algeria2Malaysia CRM</h1>
          <p className="mt-1 text-sm text-neutral-500">خاص بفريق العمل</p>
        </div>
        <div className="space-y-4">
          <Field label="البريد الإلكتروني">
            <TextInput dir="ltr" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="كلمة السر">
            <TextInput dir="ltr" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <Btn type="submit" variant="primary" loading={loading} className="w-full py-2.5">دخول</Btn>
        </div>
      </form>
    </div>
  );
}
