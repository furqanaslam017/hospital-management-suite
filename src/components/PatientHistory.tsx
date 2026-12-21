import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/shared/StatCard';
import { EmptyState } from '@/components/shared/EmptyState';
import {
  ArrowLeft,
  Calendar,
  User,
  Activity,
  Clipboard,
  Phone,
  MapPin,
  Clock,
  DollarSign,
  Stethoscope,
  Trash2
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
// IPD functionality removed

type Visit = {
  dateTime: string;
  doctor: string;
  department: string;
  fee: string;
  symptoms: string;
  diagnosis: string;
  prescription: string;
};

type Patient = {
  name: string;
  mrNumber: string;
  phone: string;
  age: string;
  gender: string;
  address: string;
  visits: Visit[];
};

const PatientHistory = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const patient: Patient | undefined = location.state?.patient;
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [visits, setVisits] = React.useState<Visit[]>(patient?.visits || []);

  // Try to fetch richer patient data by MR number (server authoritative)
  // If user is a doctor, use doctor route that also returns OPD visits derived from tokens/prescriptions
  // For non-doctors, use public patients history endpoint that also returns visits
  const { data: serverPatient } = useQuery<Patient | undefined>({
    queryKey: ['patient-history', patient?.mrNumber],
    queryFn: async () => {
      if (!patient?.mrNumber) return undefined;
      const token = localStorage.getItem('token');
      const mr = encodeURIComponent(patient.mrNumber);
      const url = `/api/patients/history/mr/${mr}`; // returns patient + visits
      const res = await fetch(url, { headers: { 'Authorization': `Bearer ${token || ''}` } });
      if (!res.ok) {
        // Graceful fallback when forbidden or not found
        if (res.status === 403 || res.status === 404) return undefined;
        throw new Error('Failed to load patient history');
      }
      const data = await res.json();
      return data || undefined;
    },
    enabled: !!patient?.mrNumber,
  });

  const patientId = (serverPatient as any)?._id || (patient as any)?._id || (serverPatient as any)?.id || (patient as any)?.id;

  // IPD admissions removed

  React.useEffect(() => {
    if (serverPatient?.visits?.length) {
      // Prefer server visits when available
      setVisits(serverPatient.visits.sort((a,b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime()));
      return;
    }
    // Fallback: build from local tokens
    if (!patient?.visits?.length) {
      const allTokens = JSON.parse(localStorage.getItem('tokens') || '[]');
      const relevant = allTokens.filter((t: any) => (t.mrNumber && patient?.mrNumber && t.mrNumber === patient.mrNumber) || (t.phone && patient?.phone && t.phone === patient.phone));
      const built = buildVisitsFromTokens(relevant);
      setVisits(built);
    }
  }, [serverPatient, patient?.mrNumber, patient?.phone]);

  // build combined timeline entries (OPD visits + IPD admit/discharge)
  const combinedTimeline = React.useMemo(() => {
    const items: { date: string; kind: 'visit'; title: string; detail?: string }[] = [];
    for (const v of visits) {
      items.push({ date: v.dateTime, kind: 'visit', title: `OPD visit — ${v.department || ''}`, detail: v.doctor ? `Doctor: ${v.doctor}` : undefined });
    }
    return items
      .filter(it => it.date)
      .sort((a,b)=> new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [visits]);

  // Prescriptions feature removed
  // IPD admission removed

  if (!patient) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold">Patient Not Found</h1>
          <p className="text-muted-foreground">
            No patient data was found. Please try searching again.
          </p>
        </div>
        <Button onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Return to Search
        </Button>
      </div>
    );
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const handleDeleteVisit = (visit: Visit) => {
    if (!window.confirm('Delete this visit permanently?')) return;
    const allTokens = JSON.parse(localStorage.getItem('tokens') || '[]');
    const remaining = allTokens.filter((t: any) => {
      const samePatient = (t.mrNumber === patient.mrNumber || t.phone === patient.phone);
      return !(samePatient && t.dateTime === visit.dateTime);
    });
    localStorage.setItem('tokens', JSON.stringify(remaining));

    const newVisits = visits.filter(v => v.dateTime !== visit.dateTime);
    setVisits(newVisits);
  };


  return (
    <div className="container mx-auto px-4 py-8 space-y-6 bg-background text-foreground">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" onClick={() => navigate(-1)} aria-label="Go back">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Patient Medical History</h1>
      </div>

      {/* Patient Profile Card */}
      <Card>
        <CardHeader className="bg-muted/30 border-b border-border rounded-t-lg">
          <div className="flex flex-wrap items-center gap-4">
            <Avatar className="h-14 w-14 border border-border">
              <AvatarFallback className="bg-primary/10 text-primary text-lg font-semibold">
                {getInitials(patient.name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-grow min-w-0">
              <CardTitle className="text-xl flex flex-wrap items-center gap-2 text-foreground">
                <User className="h-5 w-5 text-primary" />
                <span>{patient.name}</span>
                <Badge variant="outline" className="tabular-nums">
                  MR#: {patient.mrNumber}
                </Badge>
              </CardTitle>
              <CardDescription className="flex flex-wrap gap-x-4 gap-y-1.5 mt-1.5">
                <span className="flex items-center gap-1 tabular-nums"><Phone className="h-3.5 w-3.5" /> {patient.phone}</span>
                <span className="flex items-center gap-1"><User className="h-3.5 w-3.5" /> {patient.age} years, {patient.gender}</span>
                {patient.address && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {patient.address}</span>}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Visits"
            value={visits.length}
            icon={<Calendar className="h-5 w-5" />}
            tone="primary"
          />
          {visits.length > 0 && (
            <>
              <StatCard
                label="Last Visit"
                value={new Date(visits[0].dateTime).toLocaleDateString()}
                icon={<Clock className="h-5 w-5" />}
                tone="success"
              />
              <StatCard
                label="Last Department"
                value={visits[0].department}
                icon={<Stethoscope className="h-5 w-5" />}
                tone="primary"
              />
              <StatCard
                label="Last Fee"
                value={`Rs. ${visits[0].fee}`}
                icon={<DollarSign className="h-5 w-5" />}
                tone="secondary"
              />
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="bg-muted/30 border-b border-border rounded-t-lg">
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            <span>Patient Timeline</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          {combinedTimeline.length > 0 ? (
            <div className="space-y-4">
              {combinedTimeline.map((item, index) => {
                const visit = visits.find(v => v.dateTime === item.date);
                return (
                  <div key={index} className="border-l-2 border-primary/30 pl-6 pb-6 relative">
                    <div className="absolute -left-2.5 top-0 h-5 w-5 rounded-full bg-primary border-4 border-card" />
                    <div className="bg-card border border-border rounded-lg p-5 space-y-3">
                      <div className="flex justify-between items-start gap-2">
                        <h3 className="text-base font-semibold flex flex-wrap items-center gap-2 text-foreground">
                          <span>OPD Visit</span>
                          <Badge variant="outline" className="tabular-nums">
                            {new Date(item.date).toLocaleDateString()}
                          </Badge>
                        </h3>
                        {isAdmin && visit && (
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleDeleteVisit(visit)}
                            className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 w-8"
                            aria-label="Delete visit"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-1">
                          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                            <Stethoscope className="h-3.5 w-3.5" /> Doctor
                          </p>
                          <p className="font-medium text-sm text-foreground">{visit?.doctor}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                            <Activity className="h-3.5 w-3.5" /> Department
                          </p>
                          <p className="font-medium text-sm text-foreground">{visit?.department}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                            <DollarSign className="h-3.5 w-3.5" /> Fee
                          </p>
                          <p className="font-medium text-sm text-foreground tabular-nums">Rs. {visit?.fee}</p>
                        </div>
                      </div>

                      {visit?.symptoms && (
                        <div className="bg-primary/5 border border-primary/20 p-3 rounded-md">
                          <p className="text-sm flex items-start gap-2 text-foreground">
                            <Activity className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                            <span><span className="font-semibold">Symptoms:</span> {visit.symptoms}</span>
                          </p>
                        </div>
                      )}

                      {visit?.diagnosis && (
                        <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-md">
                          <p className="text-sm text-foreground">
                            <span className="font-semibold">Diagnosis:</span> {visit.diagnosis}
                          </p>
                        </div>
                      )}

                      {visit?.prescription && (
                        <div className="bg-muted/40 border border-border p-3 rounded-md">
                          <p className="text-sm flex items-start gap-2 text-foreground">
                            <Clipboard className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                            <span><span className="font-semibold">Prescription:</span> {visit.prescription}</span>
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="No OPD history found"
              description="No OPD visit timeline records are available for this patient."
              className="py-8"
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default PatientHistory;

function buildVisitsFromTokens(tokens: any[]): Visit[] {
  return tokens.map(t => ({
    dateTime: t.dateTime,
    doctor: t.doctor,
    department: t.department,
    fee: t.finalFee?.toString() || t.fee?.toString() || '0',
    symptoms: t.symptoms || '',
    diagnosis: t.diagnosis || '',
    prescription: t.prescription || ''
  })).sort((a,b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());
}
