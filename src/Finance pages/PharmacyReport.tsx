import React from 'react';
import { SettingsProvider as PharmacySettingsProvider } from '@/Pharmacy contexts/PharmacySettingsContext';
import SummaryReportClean from '@/components/Pharmacy components/SummaryReportClean';
import PageHeader from '@/components/shared/PageHeader';
import { Pill } from 'lucide-react';

export default function PharmacyReport() {
  return (
    <div className="space-y-6 text-foreground">
      <PageHeader
        title="Pharmacy Summary"
        description="Financial breakdown of pharmacy sales, purchases, expenses, and net profit"
        icon={<Pill className="h-5 w-5" />}
      />
      <PharmacySettingsProvider>
        <SummaryReportClean isUrdu={false} />
      </PharmacySettingsProvider>
    </div>
  );
}
