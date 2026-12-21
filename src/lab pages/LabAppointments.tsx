import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import { Calendar, Loader2, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

interface LabAppt {
  _id: string;
  patientName: string;
  date: string;
  time: string;
  type: string;
  status: string;
}

interface LabAppointmentsProps {
  onNavigateBack?: () => void;
}

const LabAppointmentsPage: React.FC<LabAppointmentsProps> = ({ onNavigateBack }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [catalog, setCatalog] = useState<{ _id: string; name: string; price?: number }[]>([]);
  const [selectedTests, setSelectedTests] = useState<string[]>([]);
  const [modalApptId, setModalApptId] = useState<string | null>(null);
  const [discount, setDiscount] = useState<string>("0");

  const [appts, setAppts] = useState<LabAppt[]>([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [apptType, setApptType] = useState("Walk-in");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get<LabAppt[]>("/labtech/appointments");
      setAppts(data);
    } catch (err) {
      console.error(err);
      setAppts([]);
    } finally {
      setLoading(false);
    }
  };

  const createAppointment = async () => {
    setError(null);
    if (!patientName || !patientPhone || !date || !time || !apptType) {
      setError("Please fill in all required fields.");
      return;
    }
    try {
      await api.post("/labtech/appointments", {
        patientName,
        patientPhone,
        date,
        time,
        type: apptType,
        notes: notes || undefined,
        status: "Pending",
      });
      setCreateOpen(false);
      setPatientName("");
      setPatientPhone("");
      setDate("");
      setTime("");
      setApptType("Walk-in");
      setNotes("");
      await load();
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.message || "Failed to create appointment";
      setError(msg);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openModal = async (id: string) => {
    setModalApptId(id);
    setSelectedTests([]);
    if (catalog.length === 0) {
      try {
        const { data } = await api.get<{ _id: string; name: string; price?: number }[]>(
          "/labtech/tests"
        );
        setCatalog(data);
      } catch (e) {
        console.error(e);
      }
    }
    setModalOpen(true);
  };

  const submitSample = async () => {
    if (!modalApptId) return;
    try {
      const disc = Math.max(0, Number(discount) || 0);
      await api.post(`/labtech/appointments/${modalApptId}/samples`, {
        tests: selectedTests,
        discount: disc,
      });
      setModalOpen(false);
      await load();
    } catch (e) {
      console.error(e);
      const msg =
        (e as any)?.response?.data?.message || (e as any)?.message || "Failed to create sample";
      toast({ title: "Error", description: msg, variant: "destructive" });
    }
  };

  const finalize = async (id: string) => {
    try {
      await api.put(`/labtech/appointments/${id}/complete`, { reportData: {} });
      await load();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <>
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg bg-card text-card-foreground border border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="w-4 h-4 text-primary" /> Add Appointment
            </DialogTitle>
          </DialogHeader>
          {error && <div className="text-destructive text-sm font-medium">{error}</div>}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 py-1">
            <Input
              placeholder="Patient Name"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
            />
            <Input
              placeholder="Phone"
              value={patientPhone}
              onChange={(e) => setPatientPhone(e.target.value)}
            />
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            <Select value={apptType} onValueChange={(v) => setApptType(v)}>
              <SelectTrigger>
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Walk-in">Walk-in</SelectItem>
                <SelectItem value="Referred">Referred</SelectItem>
                <SelectItem value="Home Collection">Home Collection</SelectItem>
              </SelectContent>
            </Select>
            <div className="md:col-span-2">
              <Textarea
                placeholder="Notes (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={createAppointment}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md bg-card text-card-foreground border border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="w-4 h-4 text-primary" /> Select Tests
            </DialogTitle>
          </DialogHeader>
          <div className="max-h-60 overflow-auto border border-border rounded-lg divide-y divide-border">
            {catalog.map((t) => (
              <label
                key={t._id}
                className="flex items-center gap-2.5 px-3 py-2 cursor-pointer hover:bg-muted/40"
              >
                <input
                  type="checkbox"
                  checked={selectedTests.includes(t._id)}
                  onChange={(e) => {
                    setSelectedTests((prev) =>
                      e.target.checked
                        ? [...prev, t._id]
                        : prev.filter((id) => id !== t._id)
                    );
                  }}
                />
                <span className="flex-1 text-sm">{t.name}</span>
                {typeof t.price === "number" && (
                  <span className="text-sm text-muted-foreground tabular-nums">
                    Rs. {Number(t.price || 0).toLocaleString()}
                  </span>
                )}
              </label>
            ))}
          </div>

          <div className="border border-border rounded-lg p-3 space-y-2 bg-muted/40">
            {(() => {
              const map = new Map(catalog.map((c) => [c._id, c] as const));
              const subtotal = selectedTests.reduce(
                (sum, id) => sum + Number(map.get(id)?.price || 0),
                0
              );
              const disc = Math.max(0, Number(discount) || 0);
              const net = Math.max(0, subtotal - disc);
              return (
                <>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="tabular-nums">Rs. {subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm gap-2">
                    <Label htmlFor="appt-discount" className="text-muted-foreground">
                      Discount
                    </Label>
                    <Input
                      id="appt-discount"
                      className="h-8 w-28 text-right tabular-nums"
                      value={discount}
                      onChange={(e) => setDiscount(e.target.value)}
                    />
                  </div>
                  <div className="flex justify-between font-semibold border-t border-border pt-2">
                    <span>Net Amount</span>
                    <span className="tabular-nums">Rs. {net.toLocaleString()}</span>
                  </div>
                </>
              );
            })()}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button disabled={selectedTests.length === 0} onClick={submitSample}>
              Create Sample
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="p-6 space-y-6 text-foreground">
        <PageHeader
          title="Patient Appointments"
          description="Schedule appointments and start laboratory sample collections"
          icon={<Calendar className="h-5 w-5" />}
          actions={
            <Button
              onClick={() => {
                setError(null);
                setCreateOpen(true);
              }}
            >
              <Plus className="w-4 h-4 mr-1.5" /> Add Appointment
            </Button>
          }
        />

        <Card>
          <CardContent className="p-0 overflow-x-auto">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : appts.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={<Calendar className="h-6 w-6" />}
                  title="No appointments scheduled"
                  description="Create an appointment to collect samples or assign tests."
                  action={
                    <Button
                      onClick={() => {
                        setError(null);
                        setCreateOpen(true);
                      }}
                    >
                      <Plus className="w-4 h-4 mr-1.5" /> Add Appointment
                    </Button>
                  }
                />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Patient</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {appts.map((a) => (
                    <TableRow key={a._id}>
                      <TableCell className="font-medium">{a.patientName}</TableCell>
                      <TableCell className="tabular-nums">
                        {new Date(a.date).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="tabular-nums">{a.time}</TableCell>
                      <TableCell>{a.type}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            a.status === "Completed"
                              ? "success"
                              : a.status === "In-Progress"
                                ? "default"
                                : "warning"
                          }
                        >
                          {a.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {a.status === "Pending" && (
                          <Button size="sm" onClick={() => openModal(a._id)}>
                            Start Sample
                          </Button>
                        )}
                        {a.status === "In-Progress" && (
                          <Button size="sm" onClick={() => finalize(a._id)}>
                            Finalize
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {onNavigateBack && (
          <Button variant="outline" onClick={onNavigateBack}>
            Back
          </Button>
        )}
      </div>
    </>
  );
};

export default LabAppointmentsPage;
