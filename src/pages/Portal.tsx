import React from 'react';
import { Link } from 'react-router-dom';
import {
  Stethoscope,
  FlaskConical,
  Pill,
  Wallet,
  Users2,
  Building2,
  ExternalLink,
  ShieldCheck,
  ArrowRight,
  Activity,
} from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';

export default function Portal() {
  const modules = [
    {
      title: 'Hospital & OPD',
      desc: 'Patient registration, appointments, MR number, doctor ledger, and treatment plans.',
      to: '/login',
      icon: <Stethoscope className="w-5 h-5" />,
      tag: 'OPD Core',
    },
    {
      title: 'Diagnostic Laboratory',
      desc: 'Pathology tests, test orders, 500+ master directory, samples, and report generation.',
      to: '/lab/login',
      icon: <FlaskConical className="w-5 h-5" />,
      tag: 'Pathology',
    },
    {
      title: 'Outdoor Pharmacy',
      desc: 'High-speed Point-of-Sale (POS), inventory stock alerts, batches, purchases, and sales.',
      to: '/pharmacy/login',
      icon: <Pill className="w-5 h-5" />,
      tag: 'Retail POS',
    },
    {
      title: 'Indoor Pharmacy',
      desc: 'Dedicated indoor ward dispensary, admitted patient prescriptions, and replenishment.',
      to: '/indoor/login',
      icon: <Building2 className="w-5 h-5" />,
      tag: 'IPD Stock',
    },
    {
      title: 'Finance & Accounts',
      desc: 'General ledger, expense tracking, daily transactions, doctor commissions, and profit analysis.',
      to: '/finance/login',
      icon: <Wallet className="w-5 h-5" />,
      tag: 'Accounts',
    },
    {
      title: 'Reception & Tokens',
      desc: "Instant token dispenser, queue display, today's token list, and fast patient check-in.",
      to: '/login',
      icon: <Users2 className="w-5 h-5" />,
      tag: 'Front Desk',
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Navigation Bar */}
      <nav className="border-b border-border bg-card sticky top-0 z-40 px-4 sm:px-8 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm tracking-wide shadow-sm">
 HMS
            </div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-foreground tracking-tight">Hospital Management Suite</span>
              <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground border border-border">
Enterprise
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <span className="w-2 h-2 rounded-full bg-emerald-600" aria-hidden="true" />
              <span>System Online</span>
            </div>
            <ThemeToggle />
            <a
              href="#"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-md bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border transition-colors"
            >
hospital-management-suite <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
            </a>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-8 pt-10 pb-16 flex-1">
        <div className="max-w-3xl mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-card border border-border text-primary text-xs font-medium mb-4 shadow-sm">
            <Activity className="w-3.5 h-3.5" />
            Clinical Operating Environment
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground mb-3">
            Hospital Management Suite
          </h1>

          <p className="text-muted-foreground text-base leading-relaxed">
            Select an operational workstation to proceed. Unified electronic health records, OPD queue management, diagnostic pathology reports, and pharmacy ledger.
          </p>
        </div>

        {/* Modules Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {modules.map((mod, idx) => (
            <Link key={idx} to={mod.to} className="group outline-none block rounded-lg focus-visible:ring-2 focus-visible:ring-ring">
              <div className="h-full bg-card border border-border rounded-lg p-6 transition-colors duration-150 hover:border-primary/50 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-11 h-11 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/80 flex items-center justify-center transition-colors group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary">
                      {mod.icon}
                    </div>
                    <span className="text-xs font-medium px-2.5 py-0.5 rounded-md bg-secondary text-secondary-foreground border border-border">
                      {mod.tag}
                    </span>
                  </div>

                  <h2 className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors mb-2">
                    {mod.title}
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {mod.desc}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-border flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                    Open Workstation
                  </span>
                  <div className="w-8 h-8 rounded-md bg-secondary text-secondary-foreground group-hover:bg-primary group-hover:text-primary-foreground flex items-center justify-center transition-colors">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* License Status Strip */}
        <div className="mt-12 pt-8 border-t border-border">
          <div className="bg-card border border-border rounded-lg p-5 max-w-2xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3 text-left">
              <div className="w-10 h-10 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/80 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-foreground">Enterprise License Active</div>
                <div className="text-xs text-muted-foreground">Cryptographically Signed Offline Node Verification</div>
              </div>
            </div>
            <a
              href="#"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold px-4 py-2.5 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground transition-colors shrink-0 shadow-sm"
            >
              Documentation
            </a>
          </div>
        </div>
      </main>

      <footer className="border-t border-border bg-card/50 py-5 px-4 text-center text-xs text-muted-foreground">
        &copy; {new Date().getFullYear()} <strong className="text-foreground">Hospital Management Suite</strong>. All rights reserved. &bull;{' '}
        <a
          href="#"
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline font-medium"
        >
          #
        </a>
      </footer>
    </div>
  );
}
