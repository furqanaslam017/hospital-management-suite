import React, { useState, useEffect } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '../contexts/AuthContext';
import TokenGenerator from '../components/TokenGenerator';
import PatientSearch from '../components/PatientSearch';
import Reports from '../components/Reports';
import Settings from '../components/Settings';
import TodayTokens from '../components/TodayTokens';
import DepartmentOverview from '../components/DepartmentOverview';
import DoctorManagement from '../components/DoctorManagement';
import UsersManagement from '../components/UsersManagement';
import Backup from '../components/Backup';
import AdminLayout from '@/layouts/AdminLayout';
import {
  ClipboardList,
  BarChart3,
  CalendarDays,
  Search,
  Stethoscope,
  Users,
  FileBarChart2,
  DatabaseBackup,
  Settings as SettingsIcon,
} from 'lucide-react';

const Index = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('tokens');
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const urlTab = searchParams.get('tab');
    const roleDefault = user?.role === 'receptionist' ? 'today-tokens' : 'tokens';
    const next = urlTab || roleDefault;
    if (next !== activeTab) setActiveTab(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, location.search]);

  useEffect(() => {
    const current = searchParams.get('tab');
    if (activeTab && current !== activeTab) {
      const next = new URLSearchParams(searchParams);
      next.set('tab', activeTab);
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  useEffect(() => {
    const handleOpenTokenWithData = () => setActiveTab('tokens');
    const handleOpenAnalytics = () => setActiveTab('analytics');

    window.addEventListener('openTokenWithData', handleOpenTokenWithData);
    window.addEventListener('openAnalytics', handleOpenAnalytics);
    return () => {
      window.removeEventListener('openTokenWithData', handleOpenTokenWithData);
      window.removeEventListener('openAnalytics', handleOpenAnalytics);
    };
  }, []);

  const isAdmin = user?.role === 'admin';
  const isReceptionist = user?.role === 'receptionist';

  const triggerClass =
    'inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors text-muted-foreground hover:text-foreground hover:bg-accent data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-none';

  return (
    <AdminLayout>
      <div className="min-h-screen bg-background text-foreground">
        <main className="w-full max-w-none px-4 sm:px-6 lg:px-8 py-6">
          <div className="bg-card rounded-lg border border-border overflow-hidden w-full">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <div className="border-b border-border bg-muted/30 px-3 py-2 overflow-x-auto">
                <TabsList className="flex flex-wrap gap-1.5 bg-transparent h-auto p-0">
                  <TabsTrigger
                    value="tokens"
                    className={triggerClass}
                    hidden={user?.role === 'doctor'}
                  >
                    <ClipboardList className="w-4 h-4 shrink-0" />
                    <span>Generate Token</span>
                  </TabsTrigger>
                  <TabsTrigger value="analytics" className={triggerClass}>
                    <BarChart3 className="w-4 h-4 shrink-0" />
                    <span>Analytics</span>
                  </TabsTrigger>
                  <TabsTrigger value="today-tokens" className={triggerClass}>
                    <CalendarDays className="w-4 h-4 shrink-0" />
                    <span>Today&apos;s Tokens</span>
                  </TabsTrigger>

                  {isAdmin && (
                    <>
                      <TabsTrigger value="search" className={triggerClass}>
                        <Search className="w-4 h-4 shrink-0" />
                        <span>Search Patients</span>
                      </TabsTrigger>
                      <TabsTrigger value="doctors" className={triggerClass}>
                        <Stethoscope className="w-4 h-4 shrink-0" />
                        <span>Doctors</span>
                      </TabsTrigger>
                      <TabsTrigger value="users" className={triggerClass}>
                        <Users className="w-4 h-4 shrink-0" />
                        <span>Users</span>
                      </TabsTrigger>
                      <TabsTrigger value="reports" className={triggerClass}>
                        <FileBarChart2 className="w-4 h-4 shrink-0" />
                        <span>Reports</span>
                      </TabsTrigger>
                      <TabsTrigger value="backup" className={triggerClass}>
                        <DatabaseBackup className="w-4 h-4 shrink-0" />
                        <span>Backup</span>
                      </TabsTrigger>
                      <TabsTrigger value="settings" className={triggerClass}>
                        <SettingsIcon className="w-4 h-4 shrink-0" />
                        <span>Settings</span>
                      </TabsTrigger>
                    </>
                  )}

                  {isReceptionist && (
                    <TabsTrigger value="search" className={triggerClass}>
                      <Search className="w-4 h-4 shrink-0" />
                      <span>Search Patients</span>
                    </TabsTrigger>
                  )}
                </TabsList>
              </div>
              <div className="p-4 md:p-6 overflow-x-auto">
                <TabsContent value="today-tokens" className="space-y-6 mt-0">
                  <TodayTokens />
                </TabsContent>
                <TabsContent value="analytics" className="space-y-6 mt-0">
                  <DepartmentOverview />
                </TabsContent>
                <TabsContent value="tokens" className="space-y-6 mt-0">
                  <TokenGenerator />
                </TabsContent>
                <TabsContent value="search" className="space-y-6 mt-0">
                  <PatientSearch />
                </TabsContent>
                <TabsContent value="doctors" className="space-y-6 mt-0">
                  <DoctorManagement />
                </TabsContent>
                <TabsContent value="users" className="space-y-6 mt-0">
                  <UsersManagement />
                </TabsContent>
                <TabsContent value="reports" className="space-y-6 mt-0">
                  <Reports />
                </TabsContent>
                <TabsContent value="backup" className="space-y-6 mt-0">
                  <Backup />
                </TabsContent>
                <TabsContent value="settings" className="space-y-6 mt-0">
                  <Settings />
                </TabsContent>
              </div>
            </Tabs>
          </div>
        </main>
      </div>
    </AdminLayout>
  );
};

export default Index;
