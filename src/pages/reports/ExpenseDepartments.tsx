import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { FolderTree } from 'lucide-react';

const ExpenseDepartmentsPage: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newName, setNewName] = useState('');
  const [saving, setSaving] = useState(false);

  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/expense-departments');
      if (!res.ok) throw new Error('Failed to load expense departments');
      const list = await res.json();
      setItems(Array.isArray(list) ? list : []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load expense departments');
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createItem = async () => {
    if (!newName.trim()) return;
    try {
      setSaving(true);
      setError(null);
      const res = await fetch('/api/expense-departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim() }),
      });
      if (!res.ok) throw new Error('Failed to create expense department');
      setNewName('');
      await load();
    } catch (e: any) {
      setError(e?.message || 'Failed to create expense department');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (item: any) => {
    setEditId(item._id);
    setEditName(item.name || '');
  };

  const cancelEdit = () => {
    setEditId(null);
    setEditName('');
  };

  const saveEdit = async () => {
    if (!editId) return;
    try {
      setSaving(true);
      setError(null);
      const res = await fetch(`/api/expense-departments/${editId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName.trim() }),
      });
      if (!res.ok) throw new Error('Failed to update expense department');
      cancelEdit();
      await load();
    } catch (e: any) {
      setError(e?.message || 'Failed to update expense department');
    } finally {
      setSaving(false);
    }
  };

  const deleteItem = async (id: string) => {
    if (!confirm('Delete this expense department?')) return;
    try {
      setDeletingId(id);
      setError(null);
      const res = await fetch(`/api/expense-departments/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete expense department');
      await load();
    } catch (e: any) {
      setError(e?.message || 'Failed to delete expense department');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-6 bg-background text-foreground">
      <PageHeader
        title="Expense Departments"
        description="Create and manage cost centers used to categorize operational expenses."
        icon={<FolderTree className="h-5 w-5" />}
      />

      <Card>
        <CardContent className="p-5 space-y-2">
          <Label htmlFor="new-expdep">New Department Name</Label>
          <div className="flex gap-2 max-w-md">
            <Input
              id="new-expdep"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Utilities, Maintenance"
            />
            <Button type="button" onClick={createItem} disabled={saving || !newName.trim()}>
              Add
            </Button>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="p-3 rounded-md border border-destructive/30 bg-destructive/10 text-destructive text-sm">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {loading ? (
          <div className="text-sm text-muted-foreground">Loading…</div>
        ) : items.length === 0 ? (
          <Card>
            <CardContent className="p-6">
              <EmptyState
                title="No expense departments yet"
                description="Add your first cost center above to categorize hospital expenses."
              />
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {items.map((item) => (
              <div
                key={item._id}
                className="flex items-center justify-between gap-3 p-3.5 border border-border rounded-lg bg-card"
              >
                <div className="flex-1 min-w-0">
                  {editId === item._id ? (
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="max-w-md"
                    />
                  ) : (
                    <div className="font-medium text-foreground truncate">{item.name}</div>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {editId === item._id ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        onClick={saveEdit}
                        disabled={saving || !editName.trim()}
                      >
                        Save
                      </Button>
                      <Button type="button" size="sm" variant="outline" onClick={cancelEdit}>
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button type="button" size="sm" variant="outline" onClick={() => startEdit(item)}>
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        onClick={() => deleteItem(item._id)}
                        disabled={deletingId === item._id}
                      >
                        Delete
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ExpenseDepartmentsPage;
