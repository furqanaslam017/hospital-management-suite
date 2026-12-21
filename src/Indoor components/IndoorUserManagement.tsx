import React from 'react';
import { indoorApi } from '@/Indoor lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import { Users, Plus, Edit, Trash2 } from 'lucide-react';

type IndoorUser = { _id: string; username: string; role: string };

const roles = [
  { value: 'admin', label: 'Admin' },
  { value: 'salesman', label: 'Salesman' },
];

const IndoorUserManagement: React.FC = () => {
  const [users, setUsers] = React.useState<IndoorUser[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [newUsername, setNewUsername] = React.useState('');
  const [newRole, setNewRole] = React.useState<'admin' | 'salesman'>('salesman');
  const [newPassword, setNewPassword] = React.useState('');

  const [editId, setEditId] = React.useState<string | null>(null);
  const [editUsername, setEditUsername] = React.useState('');
  const [editRole, setEditRole] = React.useState<'admin' | 'salesman'>('salesman');
  const [editPassword, setEditPassword] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  const [deleteTargetId, setDeleteTargetId] = React.useState<string | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await indoorApi.get('/users');
      setUsers(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchUsers();
  }, []);

  const resetNewForm = () => {
    setNewUsername('');
    setNewRole('salesman');
    setNewPassword('');
  };

  const addUser = async () => {
    if (!newUsername.trim() || !newPassword.trim()) {
      setError('Username and password are required');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await indoorApi.post('/users', {
        username: newUsername.trim(),
        password: newPassword,
        role: newRole,
      });
      resetNewForm();
      await fetchUsers();
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.message || 'Failed to add user';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (u: IndoorUser) => {
    setEditId(u._id);
    setEditUsername(u.username);
    setEditRole((u.role as any) === 'admin' ? 'admin' : 'salesman');
    setEditPassword('');
  };

  const cancelEdit = () => {
    setEditId(null);
    setEditUsername('');
    setEditPassword('');
  };

  const saveEdit = async () => {
    if (!editId) return;
    setSaving(true);
    setError(null);
    try {
      const payload: any = { username: editUsername.trim(), role: editRole };
      if (editPassword.trim()) payload.password = editPassword.trim();
      await indoorApi.put(`/users/${editId}`, payload);
      cancelEdit();
      await fetchUsers();
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.message || 'Failed to update user';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    setSaving(true);
    setError(null);
    try {
      await indoorApi.delete(`/users/${deleteTargetId}`);
      setDeleteTargetId(null);
      await fetchUsers();
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.message || 'Failed to delete user';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6 text-foreground">
      <PageHeader
        title="User Management"
        description="Manage indoor pharmacy accounts and role access"
        icon={<Users className="h-5 w-5" />}
      />

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Add New User</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div className="space-y-1">
              <Label>Username</Label>
              <Input
                placeholder="Username"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Role</Label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as 'admin' | 'salesman')}
              >
                {roles.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Password</Label>
              <Input
                type="password"
                placeholder="Password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <Button onClick={addUser} disabled={saving}>
              <Plus className="h-4 w-4 mr-1.5" />
              Add User
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">All Users</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {users.length === 0 && !loading ? (
            <div className="p-6">
              <EmptyState
                icon={<Users className="h-6 w-6" />}
                title="No users found"
                description="Create an account above to grant indoor pharmacy access."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Username</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u._id}>
                    <TableCell className="font-medium">
                      {editId === u._id ? (
                        <Input
                          value={editUsername}
                          onChange={(e) => setEditUsername(e.target.value)}
                          placeholder="Username"
                          className="h-8"
                        />
                      ) : (
                        u.username
                      )}
                    </TableCell>
                    <TableCell>
                      {editId === u._id ? (
                        <select
                          className="flex h-8 w-full rounded-md border border-input bg-background px-2.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          value={editRole}
                          onChange={(e) => setEditRole(e.target.value as 'admin' | 'salesman')}
                        >
                          {roles.map((r) => (
                            <option key={r.value} value={r.value}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <Badge variant="outline" className="capitalize">
                          {u.role}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {editId === u._id ? (
                        <div className="flex items-center justify-end gap-2">
                          <Input
                            type="password"
                            placeholder="New Password (optional)"
                            value={editPassword}
                            onChange={(e) => setEditPassword(e.target.value)}
                            className="h-8 max-w-[180px]"
                          />
                          <Button size="sm" onClick={saveEdit} disabled={saving}>
                            Save
                          </Button>
                          <Button size="sm" variant="outline" onClick={cancelEdit}>
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-2">
                          <Button size="sm" variant="outline" onClick={() => startEdit(u)}>
                            <Edit className="h-3.5 w-3.5 mr-1" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleteTargetId(u._id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 mr-1" />
                            Delete
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {loading && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground py-6">
                      Loading...
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(deleteTargetId)}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetId(null);
        }}
      >
        <DialogContent className="sm:max-w-md bg-card text-card-foreground border border-border">
          <DialogHeader>
            <DialogTitle>Delete User</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this indoor pharmacy user? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTargetId(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={saving}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default IndoorUserManagement;
