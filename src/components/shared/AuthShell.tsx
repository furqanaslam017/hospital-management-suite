import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, AlertCircle } from 'lucide-react';

interface AuthShellProps {
  title: string;
  subtitle: string;
  badgeText?: string;
  icon: React.ReactNode;
  error?: string | null;
  children: React.ReactNode;
  footer?: React.ReactNode;
  companyName?: string;
}

export const AuthShell: React.FC<AuthShellProps> = ({
  title,
  subtitle,
  badgeText,
  icon,
  error,
  children,
  footer,
  companyName = 'Hospital Management Suite',
}) => {
  return (
    <div className="min-h-screen w-full bg-background text-foreground flex flex-col justify-between p-4 sm:p-6">
      {/* Top navigation bar */}
      <div className="w-full max-w-6xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm shadow-sm">
            HMS
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold tracking-tight text-foreground">Hospital Management Suite</span>
            {badgeText && (
              <span className="rounded-md border border-border bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                {badgeText}
              </span>
            )}
          </div>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <ArrowLeft className="h-4 w-4 text-muted-foreground" />
          <span>Portal</span>
        </Link>
      </div>

      {/* Centered auth container (Rule P4: constrained form width) */}
      <main className="w-full max-w-md mx-auto my-8">
        <div className="rounded-lg border border-border bg-card text-card-foreground shadow-sm p-6 sm:p-8">
          <div className="flex items-start gap-4 mb-6 pb-6 border-b border-border">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
              {icon}
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-foreground">{title}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-md border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
            >
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {children}
        </div>

        {footer && <div className="mt-4">{footer}</div>}
      </main>

      {/* Bottom Legal Footer */}
      <footer className="w-full max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground pt-4 border-t border-border/60">
        <span>&copy; {new Date().getFullYear()} {companyName}. All rights reserved.</span>
        <a
          href="#"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-primary hover:underline"
        >
 hospital-management-suite
        </a>
      </footer>
    </div>
  );
};

export default AuthShell;
