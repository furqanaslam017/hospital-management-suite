import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import TokenGenerator from '@/components/TokenGenerator';
import TodayTokens from '@/components/TodayTokens';
import PatientSearch from '@/components/PatientSearch';
import ThemeToggle from '@/components/ThemeToggle';
import { LogOut, Ticket, Calendar, Search, Home } from 'lucide-react';

type Tab = 'tokens' | 'today-tokens' | 'search';

const ReceptionPortal: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('tokens');

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'tokens', label: 'Generate Token', icon: <Ticket className="w-4 h-4" /> },
    { id: 'today-tokens', label: "Today's Tokens", icon: <Calendar className="w-4 h-4" /> },
    { id: 'search', label: 'Search Patients', icon: <Search className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-40">
        <div className="flex items-center justify-between px-4 md:px-6 py-3 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-md bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm shrink-0">
 HMS
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base font-semibold text-foreground leading-tight truncate">
                  Reception Portal
                </h1>
                <span className="text-xs font-medium px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 hidden sm:inline-flex">
 HMS
                </span>
              </div>
              <p className="text-xs text-muted-foreground truncate">
                Welcome, {user?.name || user?.username || 'Receptionist'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium h-9 px-3 rounded-md border border-border text-foreground hover:bg-accent transition-colors"
              title="Go to Module Portal"
            >
              <Home className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Portal</span>
            </Link>
            <ThemeToggle />
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-destructive/30 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <nav className="flex gap-1 px-4 md:px-6 pb-2.5 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              type="button"
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Content */}
      <main className="p-4 md:p-6">
        {activeTab === 'tokens' && <TokenGenerator />}
        {activeTab === 'today-tokens' && <TodayTokens />}
        {activeTab === 'search' && <PatientSearch />}
      </main>
    </div>
  );
};

export default ReceptionPortal;
