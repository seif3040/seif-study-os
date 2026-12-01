import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export default function AccountSettings() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const create = trpc.accounts.create.useMutation({
    onSuccess: result => {
      toast.success("اتضاف حساب " + result.email);
      setName(""); setEmail(""); setPassword(""); setConfirmation("");
    },
    onError: error => toast.error(error.message),
  });
  return <section className="surface space-y-3 p-5">
    <h2 className="text-lg font-bold">إضافة حساب مستقل</h2>
    <p className="text-sm text-muted-foreground">الحساب الجديد بيسجّل دخوله بنفسه، وبيبدأ ببيانات مذاكرة مستقلة.</p>
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={event => {
      event.preventDefault();
      create.mutate({ name, email, password });
    }}>
      <label className="grid gap-1 text-sm">الاسم<Input required maxLength={100} value={name} onChange={event => setName(event.target.value)} /></label>
      <label className="grid gap-1 text-sm">البريد الإلكتروني<Input type="email" dir="ltr" required maxLength={320} autoComplete="off" value={email} onChange={event => setEmail(event.target.value)} /></label>
      <label className="grid gap-1 text-sm">كلمة المرور<Input type="password" dir="ltr" required minLength={12} maxLength={256} autoComplete="new-password" placeholder="12 حرف أو أكتر" value={password} onChange={event => setPassword(event.target.value)} /></label>
      <label className="grid gap-1 text-sm">تأكيد كلمة المرور<Input type="password" dir="ltr" required autoComplete="new-password" value={confirmation} onChange={event => setConfirmation(event.target.value)} /></label>
      <Button disabled={create.isPending || !name.trim() || !email.trim() || password.length < 12 || confirmation !== password}>{create.isPending ? "جارٍ إنشاء الحساب…" : "إنشاء الحساب"}</Button>
    </form>
  </section>;
}