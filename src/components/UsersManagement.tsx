import React, { useState, useEffect } from 'react';
import { UserPlus, Edit, Trash2, Shield, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EmptyState } from '@/components/shared/EmptyState';
import { useUsers, useCreateUser, useUpdateUser, useDeleteUser, checkUsernameExists } from '@/hooks/useApi';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface User {
  id: string;
  username: string;
  role: 'admin' | 'receptionist' | 'doctor' | 'ipd';
  password?: string;
}

const emptyForm = {
  username: '',
  role: 'receptionist' as 'admin' | 'receptionist' | 'doctor' | 'ipd',
  password: '',
};

const UsersManagement: React.FC = () => {
  const { data: usersData } = useUsers();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();

  const [users, setUsers] = useState<User[]>([]);
  const [form, setForm] = useState<typeof emptyForm>(emptyForm);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<string | null>(null);

  useEffect(() => {
    if (usersData) {
      setUsers(
        usersData.map((u: any) => ({
          id: u._id || u.id,
          username: u.username,
          role: u.role,
        }))
      );
    }
  }, [usersData]);

  const handleChange = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingUser) {
      const payload: any = { ...form };
      if (!payload.password) delete payload.password;
      updateUser.mutate(
        { id: editingUser.id, payload },
        {
          onSuccess: () => {
            toast.success('User updated successfully');
            setEditingUser(null);
            setForm(emptyForm);
            setShowForm(false);
          },
          onError: (error) => {
            toast.error(`Error updating user: ${error.message}`);
          },
        }
      );
    } else {
      try {
        const res = await checkUsernameExists(form.username);
        if (res && (res.exists === true || res.exists === 1)) {
          toast.error('Username already exists. Please choose another.');
          return;
        }
      } catch (_) {
        // server validates as fallback
      }
      createUser.mutate(form, {
        onSuccess: () => {
          toast.success('User created successfully');
          setForm(emptyForm);
          setShowForm(false);
        },
        onError: (error: any) => {
          const msg = error?.message || 'Error creating user';
          toast.error(msg);
        },
      });
    }
  };

  const startEdit = (user: User) => {
    setEditingUser(user);
    setForm({ username: user.username, role: user.role, password: '' });
    setShowForm(true);
  };

  const confirmDelete = (userId: string) => {
    setUserToDelete(userId);
    setDeleteDialogOpen(true);
  };

  const deleteUserHandler = () => {
    if (userToDelete) {
      deleteUser.mutate(userToDelete, {
        onSuccess: () => {
          toast.success('User deleted successfully');
          setDeleteDialogOpen(false);
        },
        onError: (error) => {
          toast.error(`Error deleting user: ${error.message}`);
        },
      });
    }
  };

  return (
    <div className="p-2 md:p-4 space-y-6">
      <Card>
        <CardHeader className="flex flex-row flex-wrap justify-between items-center gap-3 space-y-0">
          <CardTitle className="flex items-center gap-2 text-lg font-semibold">
            <Users className="w-5 h-5 text-primary" />
            <span>User Management</span>
          </CardTitle>
          <Button
            type="button"
            onClick={() => {
              setShowForm(true);
              setEditingUser(null);
              setForm(emptyForm);
            }}
          >
            <UserPlus className="w-4 h-4" />
            <span>Add User</span>
          </Button>
        </CardHeader>
        <CardContent>
          {users.length === 0 ? (
            <EmptyState
              icon={<Users className="w-6 h-6" />}
              title="No users found"
              description="Add staff accounts to grant Hospital Console access."
            />
          ) : (
            <div className="space-y-2.5">
              {users.map((user) => (
                <div
                  key={user.id}
                  className="flex justify-between items-center gap-3 p-3.5 border border-border rounded-lg bg-card hover:border-primary/40 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground truncate">{user.username}</p>
                    <div className="mt-1">
                      <Badge variant="outline" className="gap-1 capitalize">
                        <Shield className="w-3 h-3 text-primary" />
                        <span>{user.role}</span>
                      </Badge>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      className="h-8 w-8"
                      onClick={() => startEdit(user)}
                      aria-label={`Edit ${user.username}`}
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="destructive"
                      className="h-8 w-8"
                      onClick={() => confirmDelete(user.id)}
                      aria-label={`Delete ${user.username}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingUser ? 'Edit User' : 'Add User'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="userUsername">Username</Label>
              <Input
                id="userUsername"
                value={form.username}
                onChange={(e) => handleChange('username', e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="userRole">Role</Label>
              <Select
                value={form.role}
                onValueChange={(v) => handleChange('role', v as User['role'])}
              >
                <SelectTrigger id="userRole">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="receptionist">Receptionist</SelectItem>
                  <SelectItem value="doctor">Doctor</SelectItem>
                  <SelectItem value="ipd">IPD Staff</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="userPassword">
                Password{' '}
                {editingUser && (
                  <span className="text-xs text-muted-foreground font-normal">
                    (leave blank to keep current)
                  </span>
                )}
              </Label>
              <Input
                id="userPassword"
                type="password"
                value={form.password}
                onChange={(e) => handleChange('password', e.target.value)}
                required={!editingUser}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit">{editingUser ? 'Update' : 'Create'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the user.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={deleteUserHandler}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default UsersManagement;
