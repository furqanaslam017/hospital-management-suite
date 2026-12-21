import React, { useEffect, useMemo, useState } from 'react';
import { Building2, Users, Calendar, Download, Plus, Eye, Pencil, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { EmptyState } from '@/components/shared/EmptyState';
import { useDepartments, useTokens, useAllPatients } from '@/hooks/useApi';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { API_URL } from '@/lib/api';

interface Token {
  dateTime?: string | Date;
  department?: string;
  mrNumber?: string;
  phone?: string;
}

const formatDate = (d: Date) => d.toLocaleDateString('en-CA');

const DepartmentOverview: React.FC = () => {
  const today = formatDate(new Date());
  const [fromDate, setFromDate] = useState<string>(today);
  const [toDate, setToDate] = useState<string>(today);
  const rangeActive = fromDate !== toDate;

  const { data: departments = [], refetch: refetchDepartments } = useDepartments();
  // If a range is active, load all tokens and filter client-side; else load a single date
  const { data: tokens = [], refetch, isFetching } = useTokens(rangeActive ? undefined : fromDate);
  const { data: allPatients = [] } = useAllPatients();

  useEffect(() => {
    refetch();
  }, [fromDate, toDate, rangeActive, refetch]);

  const filteredTokens = useMemo(() => {
    const arr: Token[] = Array.isArray(tokens) ? (tokens as Token[]) : [];
    if (!arr.length) return [] as Token[];
    const start = new Date(fromDate);
    const end = new Date(toDate);
    end.setHours(23, 59, 59, 999);
    return arr.filter((t) => {
      if (!t.dateTime) return false;
      const d = new Date(t.dateTime);
      return d >= start && d <= end;
    });
  }, [tokens, fromDate, toDate]);

  const counts = useMemo(() => {
    const map = new Map<string, { tokens: number; patients: number }>();
    const patientsSet = new Map<string, Set<string>>();

    // Helper to ensure key exists
    const ensure = (key: string) => {
      if (!map.has(key)) {
        map.set(key, { tokens: 0, patients: 0 });
      }
      if (!patientsSet.has(key)) {
        patientsSet.set(key, new Set<string>());
      }
    };

  

    // Count from tokens (date-filtered)
    (filteredTokens as Token[]).forEach((t) => {
      const dept = (t.department || 'Unassigned').toString().toLowerCase();
      const id = (t.mrNumber || t.phone || '').toString();
      ensure(dept);
      map.get(dept)!.tokens += 1;
      if (id) patientsSet.get(dept)!.add(id);
    });

    // Fallback and merge from Patients DB (for departments with patients but no tokens in range)
    (Array.isArray(allPatients) ? allPatients : []).forEach((p: any) => {
      const dept = (p.department || 'Unassigned').toString().toLowerCase();
      const id = (p.mrNumber || p.phone || p._id || '').toString();
      if (!id) return;
      ensure(dept);
      patientsSet.get(dept)!.add(id);
    });

    // Finalize patient counts from sets
    patientsSet.forEach((set, key) => {
      ensure(key);
      map.get(key)!.patients = set.size;
    });

    return { map, patientsSet };
  }, [filteredTokens, allPatients]);

  // Add Department dialog state
  const [addOpen, setAddOpen] = useState(false);
  const [addName, setAddName] = useState('');
  const [addDesc, setAddDesc] = useState('');
  // Track which derived departments are hidden by user
  const [hiddenDerived, setHiddenDerived] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addDepartment = async () => {
    const name = addName.trim();
    if (!name) { setError('Name is required'); return; }
    setSaving(true);
    setError(null);
    try {
      const token = localStorage.getItem('token') || '';
      const res = await fetch(`${API_URL}/api/departments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ name, description: addDesc.trim() || undefined })
      });
      if (!res.ok) throw new Error(await res.text());
      setAddOpen(false);
      setAddName('');
      setAddDesc('');
      await refetchDepartments();
    } catch (e: any) {
      setError(typeof e?.message === 'string' ? e.message : 'Failed to add department');
    } finally {
      setSaving(false);
    }
  };

  const openAddWithName = (name: string) => {
    setAddName(name || '');
    setAddDesc('');
    setError(null);
    setAddOpen(true);
  };

  const exportCsv = () => {
    const rows = (Array.isArray(departments) ? departments : []).map((d: any) => {
      const key = (d?.name || 'Unassigned').toString().toLowerCase();
      const row = counts.map.get(key) || { tokens: 0, patients: 0 };
      return {
        Department: d?.name || 'Unassigned',
        Tokens: row.tokens,
        Patients: row.patients,
      };
    });
    // Include any departments present only in tokens
    counts.map.forEach((v, k) => {
      const present = (departments as any[]).some((d: any) => (d?.name || '').toString().toLowerCase() === k);
      if (!present) rows.push({ Department: k, Tokens: v.tokens, Patients: v.patients });
    });

    const header = Object.keys(rows[0] || { Department: '', Tokens: 0, Patients: 0 });
    const csv = [header.join(','), ...rows.map(r => header.map(h => String((r as any)[h] ?? '')).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `department-overview-${fromDate}${rangeActive ? `_to_${toDate}` : ''}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // View patients dialog: state and handler
  const [viewOpen, setViewOpen] = useState(false);
  const [viewTitle, setViewTitle] = useState('');
  const [viewPatients, setViewPatients] = useState<any[]>([]);

  const openView = (deptName: string) => {
    const deptKey = (deptName || 'Unassigned').toString().toLowerCase();
    const tok = (filteredTokens as Token[]).filter(
      (t) => (t.department || 'Unassigned').toString().toLowerCase() === deptKey
    );
    const pats = (Array.isArray(allPatients) ? allPatients : []).filter(
      (p: any) => (p.department || 'Unassigned').toString().toLowerCase() === deptKey
    );
    const byId = new Map<string, any>();
    tok.forEach((t: any) => {
      const id = (t.mrNumber || t.phone || '').toString();
      if (!byId.has(id)) byId.set(id, t);
    });
    pats.forEach((p: any) => {
      const id = (p.mrNumber || p.phone || p._id || '').toString();
      if (!byId.has(id)) byId.set(id, p);
    });
    setViewPatients(Array.from(byId.values()));
    setViewTitle(`${deptName} — Patients`);
    setViewOpen(true);
  };

  // Edit/Delete dialogs and handlers
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editOriginalName, setEditOriginalName] = useState<string | null>(null);

  const openEdit = (d: any) => {
    // Supports real department object or derived name string
    const isString = typeof d === 'string';
    setEditId(isString ? null : (d?._id || null));
    setEditName(isString ? d : (d?.name || ''));
    setEditDesc(isString ? '' : (d?.description || ''));
    setEditOriginalName(isString ? String(d) : null);
    setEditError(null);
    setEditOpen(true);
  };

  const saveEdit = async () => {
    const name = editName.trim();
    if (!name) { setEditError('Name is required'); return; }
    setEditSaving(true);
    setEditError(null);
    try {
      const token = localStorage.getItem('token') || '';
      const url = editId ? `${API_URL}/api/departments/${editId}` : `${API_URL}/api/departments`;
      const method = editId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method: method as any,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name, description: editDesc.trim() || '' }),
      });
      if (!res.ok) throw new Error(await res.text());
      setEditOpen(false);
      await refetchDepartments();
      // If we converted a derived card, hide the original derived key so it doesn't appear as a duplicate
      if (!editId && editOriginalName) {
        const key = editOriginalName.trim().toLowerCase();
        setHiddenDerived(prev => {
          const next = new Set(prev);
          next.add(key);
          return next;
        });
        setEditOriginalName(null);
      }
    } catch (e: any) {
      setEditError(typeof e?.message === 'string' ? e.message : 'Failed to save changes');
    } finally {
      setEditSaving(false);
    }
  };

  // Custom delete confirmation modal state
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'real' | 'derived'; id?: string; name: string } | null>(null);

  const requestDeleteReal = (d: any) => {
    if (!d) return;
    setDeleteTarget({ type: 'real', id: d._id, name: d.name });
    setDeleteOpen(true);
  };

  const requestDeleteDerived = (name: string) => {
    setDeleteTarget({ type: 'derived', name });
    setDeleteOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'derived') {
      setHiddenDerived(prev => new Set(prev).add(deleteTarget.name.toLowerCase()));
      setDeleteOpen(false);
      setDeleteTarget(null);
      return;
    }
    try {
      const token = localStorage.getItem('token') || '';
      const res = await fetch(`${API_URL}/api/departments/${deleteTarget.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(await res.text());
      await refetchDepartments();
    } catch (e) {
      console.error(e);
    } finally {
      setDeleteOpen(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              <span>Departments</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="h-9 w-40" />
              <span className="text-xs text-muted-foreground">to</span>
              <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="h-9 w-40" />
              <Button type="button" variant="outline" onClick={exportCsv} className="h-9">
                <Download className="h-4 w-4" />
                <span>Export</span>
              </Button>
              <Button type="button" onClick={() => setAddOpen(true)} className="h-9">
                <Plus className="h-4 w-4" />
                <span>Add Department</span>
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isFetching && (
            <div className="text-sm text-muted-foreground mb-3">Loading...</div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(Array.isArray(departments) ? departments : []).map((d: any) => {
              const key = (d?.name || 'Unassigned').toString().toLowerCase();
              const row = counts.map.get(key) || { tokens: 0, patients: 0 };
              return (
                <div key={d._id || d.name} className="border border-border rounded-lg p-4 bg-card hover:border-primary/40 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-base font-semibold text-foreground truncate">{d.name}</div>
                        <div className="text-xs text-muted-foreground tabular-nums">
                          {d.createdAt ? new Date(d.createdAt).toLocaleDateString() : '-'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button type="button" variant="outline" size="icon" className="h-8 w-8" title="View patients" aria-label="View patients" onClick={() => openView(d.name)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button type="button" variant="outline" size="icon" className="h-8 w-8" title="Edit" aria-label="Edit department" onClick={() => openEdit(d)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button type="button" variant="destructive" size="icon" className="h-8 w-8" title="Delete" aria-label="Delete department" onClick={() => requestDeleteReal(d)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-4 flex items-end justify-between text-sm">
                    <div className="flex items-center gap-1.5 text-muted-foreground tabular-nums">
                      <Users className="h-4 w-4 text-primary" />
                      <span className="font-medium text-foreground">{row.tokens}</span>
                      <span className="text-xs">tokens</span>
                    </div>
                    <div className="text-right">
                      <div className="text-foreground font-bold text-xl tabular-nums leading-none">{row.patients}</div>
                      <div className="text-xs text-muted-foreground mt-1">Patients</div>
                    </div>
                  </div>
                  {d.description && (
                    <p className="text-xs text-muted-foreground truncate mt-2 pt-2 border-t border-border">
                      {d.description}
                    </p>
                  )}
                </div>
              );
            })}
            {/* Derived departments present only in tokens */}
            {Array.from(counts.map.entries())
              .filter(([k]) => k.trim() !== 'unassigned')
              .filter(([k]) => !(departments as any[]).some((d: any) => (d?.name || '').toString().trim().toLowerCase() === k.toString().trim().toLowerCase()))
              .filter(([k]) => !hiddenDerived.has(k))
              .map(([k, v]) => (
              <div key={k} className="border border-border rounded-lg p-4 bg-card hover:border-primary/40 transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-lg bg-secondary text-secondary-foreground border border-border flex items-center justify-center shrink-0">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-base font-semibold text-foreground truncate capitalize">{k}</div>
                      <div className="text-xs text-muted-foreground">Derived from tokens</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button type="button" variant="outline" size="icon" className="h-8 w-8" title="View patients" aria-label="View patients" onClick={() => openView(k)}>
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" className="h-8 w-8" title="Edit" aria-label="Edit derived department" onClick={() => openEdit(k)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button type="button" variant="destructive" size="icon" className="h-8 w-8" title="Delete" aria-label="Delete derived department" onClick={() => requestDeleteDerived(k)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="mt-4 flex items-end justify-between text-sm">
                  <div className="flex items-center gap-1.5 text-muted-foreground tabular-nums">
                    <Users className="h-4 w-4 text-primary" />
                    <span className="font-medium text-foreground">{v.tokens}</span>
                    <span className="text-xs">tokens</span>
                  </div>
                  <div className="text-right">
                    <div className="text-foreground font-bold text-xl tabular-nums leading-none">{v.patients}</div>
                    <div className="text-xs text-muted-foreground mt-1">Patients</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Add Department Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Department</DialogTitle>
            <DialogDescription>Create a new clinical or administrative department.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="addDeptName">Name</Label>
              <Input id="addDeptName" value={addName} onChange={e=>setAddName(e.target.value)} placeholder="Department name" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="addDeptDesc">Description</Label>
              <Textarea id="addDeptDesc" className="min-h-24" value={addDesc} onChange={e=>setAddDesc(e.target.value)} placeholder="Optional description" />
            </div>
            {error && <div className="text-xs text-destructive">{error}</div>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={()=> setAddOpen(false)} disabled={saving}>Cancel</Button>
            <Button type="button" onClick={addDepartment} disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Patients Dialog */}
      <ViewPatientsDialog
        open={viewOpen}
        onOpenChange={setViewOpen}
        title={viewTitle}
        patients={viewPatients}
      />

      {/* Edit Department Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editId ? 'Edit Department' : 'Create Department'}</DialogTitle>
            <DialogDescription>{editId ? 'Update the department name and description.' : 'Convert this derived department into a saved department.'}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="editDeptName">Name</Label>
              <Input id="editDeptName" value={editName} onChange={e=>setEditName(e.target.value)} placeholder="Department name" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="editDeptDesc">Description</Label>
              <Textarea id="editDeptDesc" className="min-h-24" value={editDesc} onChange={e=>setEditDesc(e.target.value)} placeholder="Optional description" />
            </div>
            {editError && <div className="text-xs text-destructive">{editError}</div>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={()=> setEditOpen(false)} disabled={editSaving}>Cancel</Button>
            <Button type="button" onClick={saveEdit} disabled={editSaving}>{editSaving ? 'Saving...' : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Delete</DialogTitle>
            <DialogDescription>Are you sure you want to delete {deleteTarget?.name}? This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)}>No</Button>
            <Button type="button" variant="destructive" onClick={confirmDelete}>Yes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Helper dialog component to view patients list
const ViewPatientsDialog: React.FC<{ open: boolean; onOpenChange: (v:boolean)=>void; title: string; patients: any[] }>=({ open, onOpenChange, title, patients })=>{
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Patients in this department for the selected period and from the master list.</DialogDescription>
        </DialogHeader>
        <div className="max-h-[60vh] overflow-y-auto space-y-2">
          {patients.length === 0 && (
            <EmptyState title="No patients found" description="No patient records found for this department in the selected window." className="py-8" />
          )}
          {patients.map((p:any, idx:number)=> (
            <div key={idx} className="p-3 border border-border rounded-md bg-muted/20 flex items-center justify-between gap-3">
              <div>
                <div className="font-medium text-foreground">
                  {p.name || p.patientName || '-'} {p.age ? `, ${p.age}` : ''} {p.gender ? `, ${p.gender}` : ''}
                </div>
                <div className="text-xs text-muted-foreground tabular-nums">
                  MR: {p.mrNumber || '-'} &bull; Phone: {p.phone || '-'}
                </div>
              </div>
              <div className="text-xs text-muted-foreground tabular-nums shrink-0">
                {p.dateTime ? new Date(p.dateTime).toLocaleString() : ''}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DepartmentOverview;
