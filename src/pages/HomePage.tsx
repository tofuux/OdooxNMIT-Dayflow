import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { Link } from "react-router-dom";
import { DayflowLogo } from "../components/brand/DayflowLogo";

const navLinks = [
  { id: "features" as const, label: "Features", href: "#features" },
  { id: "how-it-works" as const, label: "How it works", href: "#how-it-works" },
];

const featureItems = [
  { title: "Attendance & Work Hours", description: "Presence, check-ins, and hours in one quiet view." },
  { title: "Leave Management", description: "Requests and balances without the back-and-forth." },
  { title: "Payroll Overview", description: "A clear read of pay cycles and status." },
  { title: "Workforce Insights", description: "Patterns that help HR decide with confidence." },
  { title: "Alignment Engine", description: "Keep people, priorities, and work in rhythm." },
];

const howItWorksSteps = [
  "Manage your people",
  "Track the workday",
  "Turn workforce data into useful insights",
];
const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.15, duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

function LandingNavMenu({
  id,
  label,
  href,
  open,
  onOpen,
  onClose,
  children,
}: {
  id: string;
  label: string;
  href: string;
  open: boolean;
  onOpen: (id: string) => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const closeTimer = useRef<number | undefined>(undefined);

  const cancelClose = () => {
    window.clearTimeout(closeTimer.current);
  };

  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = window.setTimeout(onClose, 120);
  };

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  return (
    <div
      className="landing-nav-item"
      onMouseEnter={() => { cancelClose(); onOpen(id); }}
      onMouseLeave={scheduleClose}
    >
      <a
        href={href}
        className={`landing-nav-link${open ? " is-open" : ""}`}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={(event) => {
          event.preventDefault();
          if (open) onClose();
          else onOpen(id);
        }}
      >
        {label}
      </a>
      <AnimatePresence>
        {open && (
          <div className="landing-nav-dropdown" role="menu" onMouseEnter={cancelClose} onMouseLeave={scheduleClose}>
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openNav, setOpenNav] = useState<string | null>(null);
  const desktopNavRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!desktopNavRef.current?.contains(event.target as Node)) setOpenNav(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenNav(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <main className="landing-page relative min-h-screen w-full overflow-hidden font-body text-[var(--color-text)]">
      <video className="absolute inset-0 z-0 h-full w-full object-cover" autoPlay muted loop playsInline aria-hidden="true">
        <source src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260518_003132_8b7edcb6-c64d-4a52-a9ca-879942e122ad.mp4" type="video/mp4" />
      </video>
      <header className="relative z-20 mx-auto flex w-full max-w-[1280px] items-center justify-between px-5 py-4 sm:px-8 sm:py-5">
        <DayflowLogo lockup />
        <nav ref={desktopNavRef} className="landing-nav hidden items-center gap-8 md:flex" aria-label="Main navigation">
          <LandingNavMenu id="features" label="Features" href="#features" open={openNav === "features"} onOpen={setOpenNav} onClose={() => setOpenNav(null)}>
            <div className="landing-nav-panel landing-nav-panel-features">
              {featureItems.map((item) => (
                <a key={item.title} href="#features" className="landing-nav-feature" role="menuitem" onClick={() => setOpenNav(null)}>
                  <strong>{item.title}</strong>
                  <span>{item.description}</span>
                </a>
              ))}
            </div>
          </LandingNavMenu>
          <LandingNavMenu id="how-it-works" label="How it works" href="#how-it-works" open={openNav === "how-it-works"} onOpen={setOpenNav} onClose={() => setOpenNav(null)}>
            <div className="landing-nav-panel landing-nav-panel-steps">
              <ol>
                {howItWorksSteps.map((step, index) => (
                  <li key={step}>
                    <span>{index + 1}</span>
                    <p>{step}</p>
                  </li>
                ))}
              </ol>
            </div>
          </LandingNavMenu>
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <Link to="/login" className="rounded-full bg-[var(--color-login-bg)] px-5 py-2.5 text-sm font-semibold transition hover:brightness-95">Sign In</Link>
        </div>
        <button type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)} className="rounded-full p-2 md:hidden">
          {menuOpen ? <X size={25} /> : <Menu size={25} />}
        </button>
      </header>
      <section className="relative z-10 mx-auto flex w-full max-w-[1280px] px-5 pb-16 sm:px-8">
        <div className="w-full max-w-[560px]" style={{ paddingTop: "clamp(40px, 8vw, 72px)" }}>
          <motion.h1 custom={0} initial="hidden" animate="visible" variants={fadeUp} className="mb-6 max-w-[560px] font-heading text-[clamp(1.65rem,5vw,3rem)] leading-[1.05] tracking-[-0.01em]">
            Work flows better<br />when people do too.
          </motion.h1>
          <motion.p custom={1} initial="hidden" animate="visible" variants={fadeUp} className="max-w-[560px] text-[clamp(0.9rem,2.5vw,1.1rem)] leading-[1.65] opacity-80">
            Dayflow brings attendance, leave, payroll, and workforce insights into one intelligent workspace — helping people stay aligned and HR make better decisions.
          </motion.p>
        </div>
      </section>
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.button type="button" aria-label="Close menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenuOpen(false)} className="fixed inset-0 z-40 bg-[rgba(25,40,55,0.35)] backdrop-blur-[4px] md:hidden" />
            <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="fixed right-0 top-0 z-50 flex h-[100dvh] w-[min(88vw,360px)] flex-col bg-[#CFC8C5] p-6 shadow-[-12px_0_48px_rgba(25,40,55,0.18)] md:hidden">
              <div className="flex items-center justify-between"><DayflowLogo compact /><button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={25} /></button></div>
              <div className="my-5 h-px bg-[rgba(25,40,55,0.18)]" />
              <nav className="flex flex-col">
                {navLinks.map((link, i) => (
                  <motion.div key={link.label} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.18 + i * 0.07, duration: 0.35 }}>
                    <a href={link.href} onClick={() => setMenuOpen(false)} className="block border-b border-[rgba(25,40,55,0.12)] py-4 text-lg font-medium">{link.label}</a>
                  </motion.div>
                ))}
              </nav>
              <div className="mt-auto flex flex-col gap-3">
                <Link to="/login" onClick={() => setMenuOpen(false)} className="rounded-full bg-[var(--color-login-bg)] px-5 py-3 text-center font-semibold">Sign In</Link>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </main>
  );
}
