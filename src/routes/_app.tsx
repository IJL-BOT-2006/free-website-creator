import { useEffect, useState, useRef, useLayoutEffect, type CSSProperties } from "react";
import { Link, Outlet, createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Archive,
  NotebookPen,
  BellRing,
  BookOpenText,
  CalendarCheck,
  ClipboardList,
  FileBarChart,
  FolderOpen,
  Gauge,
  GraduationCap,
  Inbox,
  ListChecks,
  Loader2,
  LogOut,
  Menu,
  ScrollText,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";

import { useAuth } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { ROLE_LABELS, type AppRole } from "@/lib/constants";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";
import { menuSwipe } from "@/lib/menu-swipe";

export const Route = createFileRoute("/_app")({
  ssr: false,
  component: AppLayout,
});

type NavItem = {
  to: string;
  label: string;
  icon: typeof Gauge;
  roles?: AppRole[];
};

const NAV: NavItem[] = [
  { to: "/dashboard", label: "لوحة التحكم", icon: Gauge },
  { to: "/circles", label: "الحلقات", icon: BookOpenText },
  { to: "/students", label: "الطالبات", icon: GraduationCap },
  { to: "/attendance", label: "الحضور والغياب", icon: CalendarCheck },
  { to: "/reports", label: "تقارير الحفظ", icon: FileBarChart },
  { to: "/records", label: "سجل الطالبات", icon: NotebookPen },
  { to: "/old-records", label: "السجلات القديمة", icon: Archive },
  { to: "/exams", label: "الاختبار التجريبي", icon: ClipboardList, roles: ["manager", "deputy", "supervisor", "teacher"] },
  { to: "/teachers", label: "المعلمات والمشرفات", icon: Users, roles: ["manager", "deputy", "supervisor"] },
  { to: "/requests", label: "الطلبات", icon: Inbox },
  { to: "/tasks", label: "المهام", icon: ListChecks },
  { to: "/announcements", label: "الإعلانات", icon: BellRing },
  { to: "/resources", label: "المكتبة", icon: FolderOpen },
  { to: "/assistant", label: "المساعد الذكي", icon: Sparkles },
  { to: "/logs", label: "سجل النظام", icon: ScrollText, roles: ["manager", "deputy"] },
  { to: "/settings", label: "حسابي", icon: Settings },
];

/** لمسة لون مميزة لكل صفحة، مبنية على نفس نظام OKLCH للهوية */
const PAGE_ACCENT: Record<string, string> = {
  "/dashboard": "oklch(0.45 0.1 160)",
  "/circles": "oklch(0.5 0.11 190)",
  "/students": "oklch(0.55 0.12 300)",
  "/attendance": "oklch(0.58 0.11 230)",
  "/reports": "oklch(0.62 0.13 85)",
  "/teachers": "oklch(0.52 0.12 20)",
  "/requests": "oklch(0.55 0.12 265)",
  "/tasks": "oklch(0.55 0.13 135)",
  "/announcements": "oklch(0.62 0.14 55)",
  "/resources": "oklch(0.5 0.09 210)",
  "/assistant": "oklch(0.56 0.13 320)",
  "/logs": "oklch(0.48 0.05 175)",
  "/settings": "oklch(0.5 0.08 160)",
};

function accentFor(pathname: string) {
  const key = Object.keys(PAGE_ACCENT).find(
    (k) => pathname === k || pathname.startsWith(`${k}/`),
  );
  return key ? PAGE_ACCENT[key] : "var(--color-primary)";
}


function AppLayout() {
  const { session, loading, profile, role, signOut } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const [indicator, setIndicator] = useState({ top: 0, height: 0 });
  useLayoutEffect(() => {
    const nav = navRef.current; if (!nav) return;
    const update = () => { const link = Array.from(nav.querySelectorAll<HTMLElement>("[data-nav-path]")).find(el => el.dataset["navPath"] === (target ?? pathname)); if (link) setIndicator(old=>old.top===link.offsetTop&&old.height===link.offsetHeight?old:{top:link.offsetTop,height:link.offsetHeight}); };
    update(); const resize = new ResizeObserver(update); resize.observe(nav); return () => resize.disconnect();
  }, [target, pathname, role, open, loading, session?.user.id]);

  useEffect(() => {
    if (!loading && !session) navigate({ to: "/", replace: true });
  }, [loading, session, navigate]);

  useEffect(() => {
    if (!target || target !== pathname) return;
    // Keep the drawer visible until the traveling highlight is finished.
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer=window.setTimeout(()=>{setOpen(false);setTarget(null);},reduced?0:540);
    return ()=>window.clearTimeout(timer);
  }, [pathname,target]);

  useEffect(() => {
    let startX: number | null = null;
    let startY = 0;
    let fromEdge = false;
    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      startY = t.clientY;
      if (e.touches.length!==1 || window.innerWidth >= 1280 || (e.target instanceof Element && e.target.closest("input,textarea,select,[role=dialog],.overflow-x-auto"))) { startX = null; return; }
      fromEdge = window.innerWidth - t.clientX < 56 || (e.target instanceof Element && !!e.target.closest("[data-menu-swipe]"));
      startX = fromEdge || open ? t.clientX : null;
    };
    const onEnd = (e: TouchEvent) => {
      const t = e.changedTouches[0];
      if (startX === null || !t) return;
      const next=menuSwipe({open,fromEdge,startX,startY,endX:t.clientX,endY:t.clientY});
      if(next!==null)setOpen(next);
      startX = null;
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    const cancel = () => { startX = null; };
    window.addEventListener("touchcancel", cancel, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchend", onEnd); window.removeEventListener("touchcancel", cancel);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", closeOnEscape);
    const media = window.matchMedia("(min-width: 1280px)");
    const reset = () => { if (media.matches) setOpen(false); };
    media.addEventListener("change", reset);
    return () => { window.removeEventListener("keydown", closeOnEscape); media.removeEventListener("change", reset); };
  }, [open]);

  if (loading || !session) {
    return (
      <div className="surface-hero flex min-h-screen flex-col items-center justify-center gap-4 bg-background">
        <Logo className="size-20 animate-pulse" glow />
        <Loader2 className="size-5 animate-spin text-primary" />
      </div>
    );
  }

  const items = NAV.filter((item) => !item.roles || (role && item.roles.includes(role)));
  const restricted = NAV.find(item => item.roles && (pathname === item.to || pathname.startsWith(`${item.to}/`)));
  const denied = !role || (restricted?.roles && !restricted.roles.includes(role));

  return (
    <div
      className="app-shell min-h-dvh min-w-0 bg-background"
      style={{ "--page-accent": accentFor(pathname) } as CSSProperties}
    >

      <aside id="app-sidebar"
        className={cn(
          "fixed inset-y-0 right-0 z-50 w-72 max-w-[calc(100vw-2rem)] overscroll-contain overflow-y-auto border-l border-sidebar-border bg-sidebar bg-[linear-gradient(190deg,color-mix(in_oklab,var(--color-sidebar-accent)_60%,var(--color-sidebar))_0%,var(--color-sidebar)_45%)] px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-sidebar-foreground shadow-[var(--shadow-lift)] transition-transform duration-200 xl:translate-x-0",
          open ? "translate-x-0" : "translate-x-full xl:translate-x-0",
        )}
      >
        <div className="mb-6 flex items-center gap-3 px-2">
          <Logo className="size-14 shrink-0" />
          <div className="leading-tight">
            <p className="font-display text-base font-bold">حبل الله المتين</p>
            <p className="text-xs text-sidebar-foreground/70">نظام إدارة المقرأة</p>
          </div>
          <button
            type="button"
            className="mr-auto xl:hidden"
            aria-label="إغلاق القائمة"
            onClick={() => setOpen(false)}
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="gold-divider mb-5" />

        <nav ref={navRef} className="relative space-y-1">
          <span aria-hidden className="nav-liquid-indicator" style={{top:indicator.top,height:indicator.height,opacity:indicator.height?1:0}} />
          {items.map((item) => {
            const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
            return (
              <Link
                key={item.to}
                to={item.to}
                data-nav-path={item.to}
                aria-current={active ? "page" : undefined}
                onClick={(e) => {if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;setTarget(item.to);}}
                preload="intent"
                className={cn(
                  "group relative flex items-center gap-3 overflow-hidden rounded-xl px-3 py-2.5 text-sm transition-all duration-200",
                  active
                    ? "font-semibold text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent/30 hover:text-sidebar-accent-foreground",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-y-1.5 right-0 w-1 rounded-full bg-sidebar-primary transition-opacity",
                    "opacity-0",
                  )}
                />
                <item.icon
                  className={cn(
                    "size-4.5 shrink-0 transition-colors",
                    active ? "text-sidebar-primary" : "",
                  )}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>


        <button
          type="button"
          onClick={async () => {
            await signOut();
            navigate({ to: "/", replace: true });
          }}
          className="mt-8 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent/60"
        >
          <LogOut className="size-4.5" />
          تسجيل الخروج
        </button>
      </aside>

      <div aria-hidden data-menu-swipe className="menu-edge-swipe fixed inset-y-24 right-0 z-30 w-3 xl:hidden" />
      {open && (
        <div
          className="fixed inset-0 z-40 bg-foreground/40 xl:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="min-w-0 xl:pr-72">
        <header data-menu-swipe className="sticky top-0 z-30 flex min-w-0 items-center gap-2 sm:gap-3 border-b border-border bg-background/80 px-3 pb-3 pt-[max(.75rem,env(safe-area-inset-top))] sm:px-4 shadow-[var(--shadow-soft)] backdrop-blur-sm xl:px-8">
          <button
            type="button"
            className="grid size-10 shrink-0 place-items-center xl:hidden"
            aria-label="فتح القائمة"
            aria-expanded={open}
            aria-controls="app-sidebar"
            onClick={() => setOpen(true)}
          >
            <Menu className="size-5" />
          </button>
          <Logo className="size-10 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <ClipboardList className="hidden size-4 text-primary sm:block" />
            <span className="min-w-0 break-words font-semibold">{profile?.full_name ?? "—"}</span>
            <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">
              {role ? ROLE_LABELS[role] : "بدون رتبة"}
            </span>
          </div>
          <div className="mr-auto shrink-0">
            <ThemeToggle />
          </div>
        </header>
        <main className="app-content mx-auto w-full min-w-0 max-w-[1600px] px-3 py-5 sm:px-5 lg:px-6 xl:py-8 xl:px-10">
          {denied ? <div role="alert" className="card-panel mx-auto max-w-xl p-6 text-center"><p className="font-semibold">هذه الصفحة غير متاحة لصلاحيات حسابك</p><Link to="/" className="mt-4 inline-block text-sm font-semibold text-primary underline">العودة للرئيسية</Link></div> : <Outlet />}
        </main>
      </div>

    </div>
  );
}
