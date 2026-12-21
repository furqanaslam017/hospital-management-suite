import React, { useEffect, useState } from 'react';
import { useFinanceAuth } from '@/Finance contexts/AuthContext';
import { API_URL } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import { Users as UsersIcon, Plus, KeyRound, Mail, Trash2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

interface FinanceUser {
  _id?: string;
  username: string;
  role: 'finance' | 'admin' | 'viewer';
  active: boolean;
}

export default function FinanceUsers() {
  const { token } = useFinanceAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState<FinanceUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newUser, setNewUser] = useState<FinanceUser>({
    username: '',
    role: 'finance',
    active: true,
  });
  const [password, setPassword] = useState<string>('');

  const [pwdDialogUserId, setPwdDialogUserId] = useState<string | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');

  const LS_KEY = 'finance_portal_users';
  const API_BASE = API_URL || (import.meta as any).env?.VITE_API_URL || '';

  const loadFromLocal = () => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return [] as FinanceUser[];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [] as FinanceUser[];
    }
  };

  const submitChangePassword = async () => {
    if (!pwdDialogUserId || !newPasswordInput.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/api/finance/users/${pwdDialogUserId}/change-password`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ password: newPasswordInput.trim() }),
      });
      if (!res.ok) throw new Error('failed');
      toast({ title: 'Password updated' });
      setPwdDialogUserId(null);
      setNewPasswordInput('');
    } catch {
      toast({ title: 'Error', description: 'Failed to change password', variant: 'destructive' });
    }
  };

  const saveToLocal = (list: FinanceUser[]) => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(list));
    } catch {}
  };

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/finance/users`, {
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (!res.ok) throw new Error('network');
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];
      setUsers(list);
      saveToLocal(list);
    } catch {
      const cached = loadFromLocal();
      setUsers(cached);
      setError(cached.length === 0 ? 'Failed to load users' : null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addUser = async () => {
    if (!newUser.username) return;
    try {
      const res = await fetch(`${API_BASE}/api/finance/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ ...newUser, password }),
      });
      if (!res.ok) throw new Error('network');
      const saved = await res.json();
      const next = [saved, ...users];
      setUsers(next);
      saveToLocal(next);
      setNewUser({ username: '', role: 'finance', active: true });
      setPassword('');
      toast({ title: 'User added' });
    } catch {
      const localSaved: FinanceUser = {
        _id: `local-${Date.now()}`,
        username: newUser.username,
        role: newUser.role,
        active: newUser.active,
      };
      const next = [localSaved, ...users];
      setUsers(next);
      saveToLocal(next);
      setNewUser({ username: '', role: 'finance', active: true });
      setPassword('');
      toast({ title: 'User saved locally' });
    }
  };

  const toggleActive = async (id?: string) => {
    if (!id) return;
    const idx = users.findIndex((u) => u._id === id);
    if (idx === -1) return;
    const updated = { ...users[idx], active: !users[idx].active };
    const next = users.map((u) => (u._id === id ? updated : u));
    setUsers(next);
    saveToLocal(next);
    try {
      await fetch(`${API_BASE}/api/finance/users/${id}/toggle`, {
        method: 'POST',
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
    } catch {
      // ignore; already updated locally
    }
  };

  const deleteUser = async (id?: string) => {
    if (!id) return;
    const next = users.filter((u) => u._id !== id);
    setUsers(next);
    saveToLocal(next);
    try {
      await fetch(`${API_BASE}/api/finance/users/${id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
    } catch {
      // ignore; user already removed locally
    }
  };

  const sendResetInvite = async (id?: string) => {
    if (!id) return;
    try {
      const res = await fetch(`${API_BASE}/api/finance/users/${id}/reset-invite`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) throw new Error('network');
      toast({ title: 'Password reset invitation sent' });
    } catch {
      toast({
        title: 'Server unreachable',
        description: 'Could not contact server. Please send a manual reset or try again later.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="space-y-6 text-foreground">
      <PageHeader
        title="Finance Users"
        description="Manage finance portal users and role permissions"
        icon={<UsersIcon className="h-5 w-5" />}
      />

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Add Finance User</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
            <div className="space-y-1.5">
              <Label htmlFor="fin-username">Username</Label>
              <Input
                id="fin-username"
                placeholder="Username"
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select
                value={newUser.role}
                onValueChange={(v) => setNewUser({ ...newUser, role: v as FinanceUser['role'] })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="finance">Finance</SelectItem>
                  <SelectItem value="viewer">Viewer</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fin-password">Password</Label>
              <Input
                id="fin-password"
                placeholder="Set password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
              />
            </div>
            <label className="inline-flex items-center gap-2 h-10 px-2 text-sm text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={newUser.active}
                onChange={(e) => setNewUser({ ...newUser, active: e.target.checked })}
              />
              Active
            </label>
            <Button onClick={addUser}>
              <Plus className="h-4 w-4 mr-1.5" />
              Add User
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Users</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 text-sm text-muted-foreground">Loading...</div>
          ) : users.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<UsersIcon className="h-6 w-6" />}
                title="No users found"
                description="Add a finance portal user above to get started."
              />
            </div>
          ) : (
            <div className="divide-y divide-border">
              {users.map((u) => (
                <div
                  key={u._id || u.username}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-medium text-foreground">{u.username}</div>
                    <div className="text-xs text-muted-foreground capitalize">Role: {u.role}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={u.active ? 'success' : 'secondary'}>
                      {u.active ? 'Active' : 'Inactive'}
                    </Badge>
                    <Button size="sm" variant="outline" onClick={() => toggleActive(u._id)}>
                      Toggle
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => sendResetInvite(u._id)}>
                      <Mail className="h-3.5 w-3.5 mr-1" />
                      Send Reset
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setPwdDialogUserId(u._id || null);
                        setNewPasswordInput('');
                      }}
                    >
                      <KeyRound className="h-3.5 w-3.5 mr-1" />
                      Change Password
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-destructive hover:text-destructive"
                      onClick={() => deleteUser(u._id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" />
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(pwdDialogUserId)}
        onOpenChange={(open) => {
          if (!open) {
            setPwdDialogUserId(null);
            setNewPasswordInput('');
          }
        }}
      >
        <DialogContent className="sm:max-w-md bg-card text-card-foreground border border-border">
          <DialogHeader>
            <DialogTitle>Change User Password</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="finance-new-pwd">New Password</Label>
            <Input
              id="finance-new-pwd"
              type="password"
              placeholder="Enter new password"
              value={newPasswordInput}
              onChange={(e) => setNewPasswordInput(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setPwdDialogUserId(null);
                setNewPasswordInput('');
              }}
            >
              Cancel
            </Button>
            <Button onClick={submitChangePassword} disabled={!newPasswordInput.trim()}>
              Update Password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
