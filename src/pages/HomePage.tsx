import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRightCircle, CalendarCheck, Menu, Sparkles, UsersRound, X } from "lucide-react";
import { Link } from "react-router-dom";
import { DayflowLogo } from "../components/brand/DayflowLogo";

const navLinks = ["Platform", "Solutions", "Company", "Resources", "Help"];
const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.15, duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

export function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <main className="relative min-h-screen w-full overflow-hidden font-body text-[var(--color-text)]">
      <video className="absolute inset-0 z-0 h-full w-full object-cover" autoPlay muted loop playsInline aria-hidden="true">
        <source src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260518_003132_8b7edcb6-c64d-4a52-a9ca-879942e122ad.mp4" type="video/mp4" />
      </video>
      <header className="relative z-10 mx-auto flex w-full max-w-[1280px] items-center justify-between px-5 py-4 sm:px-8 sm:py-5">
        <DayflowLogo />
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
          {navLinks.map((link) => <Link key={link} to="/login" className="text-sm font-medium transition-opacity hover:opacity-60">{link}</Link>)}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <Link to="/login" className="rounded-full bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110">Start For Free</Link>
          <Link to="/login" className="rounded-full bg-[var(--color-login-bg)] px-5 py-2.5 text-sm font-semibold transition hover:brightness-95">Sign In</Link>
        </div>
        <button type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)} className="rounded-full p-2 md:hidden">
          {menuOpen ? <X size={25} /> : <Menu size={25} />}
        </button>
      </header>
      <section className="relative z-10 mx-auto flex w-full max-w-[1280px] px-5 pb-16 sm:px-8">
        <div className="w-full max-w-[560px]" style={{ paddingTop: "clamp(40px, 8vw, 72px)" }}>
          <motion.h1 custom={0} initial="hidden" animate="visible" variants={fadeUp} className="mb-6 max-w-[560px] font-heading text-[clamp(1.65rem,5vw,3rem)] leading-[1.05] tracking-[-0.01em]">
            <Sparkles size={24} className="mr-2 inline-block align-baseline" />
            Make Every Workday Flow
            <CalendarCheck size={24} className="mx-2 inline-block align-baseline" />
            with Clarity
            <UsersRound size={24} className="ml-2 inline-block align-baseline" />
          </motion.h1>
          <motion.p custom={1} initial="hidden" animate="visible" variants={fadeUp} className="max-w-[560px] text-[clamp(0.9rem,2.5vw,1.1rem)] leading-[1.65] opacity-80">
            Less admin, more momentum. Dayflow brings your people, attendance, leave, and payroll together in one thoughtful workspace.
          </motion.p>
          <motion.div custom={2} initial="hidden" animate="visible" variants={fadeUp}>
            <Link to="/login" className="mt-7 flex min-w-[210px] max-w-[260px] items-center justify-between gap-8 rounded-[50px] bg-[var(--color-accent)] px-6 py-[17px] font-semibold text-white shadow-[0_4px_24px_rgba(115,66,226,0.28)]">
              <span>Start For Free</span><ArrowRightCircle size={20} />
            </Link>
          </motion.div>
        </div>
      </section>
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.button type="button" aria-label="Close menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenuOpen(false)} className="fixed inset-0 z-40 bg-[rgba(25,40,55,0.35)] backdrop-blur-[4px] md:hidden" />
            <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="fixed right-0 top-0 z-50 flex h-[100dvh] w-[min(88vw,360px)] flex-col bg-[#CFC8C5] p-6 shadow-[-12px_0_48px_rgba(25,40,55,0.18)] md:hidden">
              <div className="flex items-center justify-between"><DayflowLogo /><button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={25} /></button></div>
              <div className="my-5 h-px bg-[rgba(25,40,55,0.18)]" />
              <nav className="flex flex-col">
                {navLinks.map((link, i) => (
                  <motion.div key={link} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.18 + i * 0.07, duration: 0.35 }}>
                    <Link to="/login" onClick={() => setMenuOpen(false)} className="block border-b border-[rgba(25,40,55,0.12)] py-4 text-lg font-medium">{link}</Link>
                  </motion.div>
                ))}
              </nav>
              <div className="mt-auto flex flex-col gap-3">
                <Link to="/login" onClick={() => setMenuOpen(false)} className="rounded-full bg-[var(--color-accent)] px-5 py-3 text-center font-semibold text-white">Start For Free</Link>
                <Link to="/login" onClick={() => setMenuOpen(false)} className="rounded-full bg-[var(--color-login-bg)] px-5 py-3 text-center font-semibold">Sign In</Link>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </main>
  );
}
