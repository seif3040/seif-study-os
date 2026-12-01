import FullOfflineStatus from "@/components/FullOfflineStatus";
import DownloadApp from "@/components/DownloadApp";
import { PlatformWorkspaceProvider } from "@/components/PlatformWorkspace";
import ExtensionStudySync from "@/components/ExtensionStudySync";
import { StudyInbox } from "@/components/StudyInbox";
import { TodayLayoutControl, TodayLayoutProvider } from "@/components/TodayLayout";
import StudyAlerts from "@/components/StudyAlerts";
import ActivityPoints from "@/components/ActivityPoints";
import StudyPrompts from "@/components/StudyPrompts";
import { StudyReminders } from "@/components/StudyReminders";
import OfflineTools from "@/components/OfflineTools";
import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, useSidebar } from "@/components/ui/sidebar";
import { startLogin } from "@/const";
import { useIsMobile } from "@/hooks/useMobile";
import { LogOut, PanelRight, Search } from "lucide-react";
import { menu, mobileLabels } from "@/lib/navigation";
import { defaultDesktopTabs, desktopNavigation, mobileNavigation } from "@shared/navigation";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { QuickThemePicker } from "@/components/ThemePicker";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useState } from "react";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { loading, user } = useAuth();
  if (loading || !user) return <SignInGate />;
  return <TodayLayoutProvider key={user.id} ownerId={user.id}><PlatformWorkspaceProvider><StudyNavigation><FullOfflineStatus />{children}<StudyPrompts key={user.id} /><ActivityPoints /><ExtensionStudySync /><StudyAlerts ownerId={user.id} /></StudyNavigation></PlatformWorkspaceProvider></TodayLayoutProvider>;
}

function SignInGate() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  async function signIn(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch("/api/private-auth/sign-in", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) { toast.error(result.message ?? "تعذّر تسجيل الدخول."); return; }
      localStorage.removeItem("seif-local-signed-out");
      await window.StudyOffline?.forget();
      window.location.reload();
    } catch { toast.error("تعذّر الاتصال بخدمة تسجيل الدخول."); }
    finally { setBusy(false); }
  }
  return <div className="app-shell flex min-h-screen items-center justify-center p-5">
    <form onSubmit={signIn} className="surface w-full max-w-md p-8">
      <div className="mb-5 flex justify-center"><DownloadApp /></div>
      <img src="/study-logo.svg" alt="" className="mx-auto mb-5 size-16 rounded-2xl" />
      <h1 className="text-center text-2xl font-bold">Seif Study OS</h1>
      <p className="mt-2 text-center text-sm text-muted-foreground">سجّل دخولك لحسابك وخطة مذاكرتك.</p>
      <div className="mt-6 space-y-3">
        <label className="grid gap-1 text-sm">البريد الإلكتروني<Input type="email" dir="ltr" required autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} /></label>
        <label className="grid gap-1 text-sm">كلمة المرور<Input type="password" dir="ltr" required autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} /></label>
      </div>
      <Button disabled={!email.trim() || !password || busy} className="mt-6 w-full">{busy ? "جارٍ التحقق…" : "تسجيل الدخول"}</Button>
    </form>
  </div>;
}
function StudySidebarToggle() {
  const { toggleSidebar, open, openMobile, isMobile } = useSidebar();
  const expanded = isMobile ? openMobile : open;
  const label = expanded ? "اطوِ الشريط الجانبي" : "افتح الشريط الجانبي";
  return <Button variant="ghost" size="icon" aria-expanded={expanded} aria-label={label} title={label} onClick={toggleSidebar}>
    <PanelRight />
  </Button>;
}

function StudyNavigation({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth(); const [location, navigate] = useLocation(); const mobile = useIsMobile();
  const prefs = trpc.planner.list.useQuery().data?.navigation;
  const [sidebarOpen, setSidebarOpen] = useState(() => localStorage.getItem("seif-sidebar-open") !== "false");
  const desktopPaths = desktopNavigation(prefs);
  const mobilePaths = mobileNavigation(prefs);
  const pick = (paths: readonly string[]) => paths.flatMap(path => menu.filter(item => item[1] === path));
  const current = menu.find(([_, path]) => path === location)?.[0] ?? "Seif Study OS";
  return <SidebarProvider open={sidebarOpen} onOpenChange={open => { setSidebarOpen(open); localStorage.setItem("seif-sidebar-open", String(open)); }}><Sidebar side="right" collapsible="icon" className="border-l border-sidebar-border"><SidebarHeader className="study-brand h-[76px] border-b border-sidebar-border px-4 group-data-[collapsible=icon]:px-1"><button onClick={() => navigate("/")} className="flex w-full items-center gap-3 text-right"><img src="/study-logo.svg" alt="" className="study-brand-icon size-11 rounded-xl" /><div className="group-data-[collapsible=icon]:hidden"><p className="font-[Manrope] text-base font-extrabold tracking-tight">Seif Study OS</p></div></button></SidebarHeader><SidebarContent className="px-3 py-4 group-data-[collapsible=icon]:px-1"><SidebarMenu>{pick(mobile ? defaultDesktopTabs : desktopPaths).map(([label, path, Icon]) => <SidebarMenuItem key={path}><SidebarMenuButton tooltip={label} aria-label={label} isActive={location === path} onClick={() => navigate(path)} className="study-sidebar-link h-10 rounded-xl text-sidebar-foreground/85 data-[active=true]:bg-sidebar-primary data-[active=true]:font-bold data-[active=true]:text-sidebar-primary-foreground"><Icon className="size-4" /><span>{label}</span>{location === path && <span aria-hidden className="study-active-dot" />}</SidebarMenuButton></SidebarMenuItem>)}</SidebarMenu></SidebarContent><SidebarFooter className="group-data-[collapsible=icon]:hidden border-t border-sidebar-border p-3"><QuickThemePicker /><div className="flex items-center gap-3 rounded-xl bg-sidebar-accent/70 p-2.5"><Avatar className="size-9"><AvatarFallback className="bg-sidebar-primary text-sidebar-primary-foreground">{user?.name?.slice(0, 1) ?? "S"}</AvatarFallback></Avatar><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{user?.name ?? "Seif"}</p></div><button onClick={async () => { await window.StudyOffline?.forget().catch(() => undefined); await logout(); }} aria-label="تسجيل الخروج" className="rounded-lg p-2 text-sidebar-foreground/65 hover:bg-black/10"><LogOut className="size-4" /></button></div></SidebarFooter></Sidebar><SidebarInset className="app-shell min-h-screen min-w-0"><div className="study-topbar sticky top-0 z-20 flex h-[64px] items-center justify-between border-b border-border/70 bg-background/65 px-4 backdrop-blur-xl md:px-8"><div className="flex items-center gap-3"><StudySidebarToggle /><div><p className="rounded-full bg-secondary px-3 py-1.5 text-sm font-bold text-secondary-foreground">{current}</p></div></div><div className="flex items-center gap-1">{user && <><StudyInbox owner={user.id} /><StudyReminders ownerId={user.id} /><OfflineTools ownerId={user.id} /></>}<Button variant="ghost" size="icon" aria-label="ابحث" onClick={() => navigate("/search")}><Search /></Button>{location === "/today" && <TodayLayoutControl />}</div></div><main key={location} className="page-enter study-content min-h-[calc(100vh-64px)] w-full max-w-[1440px] self-center p-4 md:p-8">{children}</main><nav className="study-bottom-nav md:hidden" aria-label="تنقل الموبايل"
  style={{ gridTemplateColumns: `repeat(${mobilePaths.length}, minmax(0, 1fr))` }}>
  {pick(mobilePaths).map(([label, path, Icon]) =>
    <button key={path} type="button" aria-current={location === path ? "page" : undefined} onClick={() => navigate(path)}>
      <Icon className="size-5" aria-hidden /><span className="max-w-full truncate px-1">{mobileLabels[path] ?? label}</span>
    </button>
  )}
</nav></SidebarInset></SidebarProvider>;
}
