import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import * as userService from '@/services/userService';
import { Eye, EyeOff, Users } from 'lucide-react';

interface User {
  _id: string;
  username: string;
  role: 'admin' | 'manager' | 'pharmacist' | 'salesman';
}

const UserManagement: React.FC = () => {
  const { toast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<Partial<User & { password?: string }>>({});
  const [newUser, setNewUser] = useState<{ username: string; password: string; role: User['role'] }>({
    username: '',
    password: '',
    role: 'salesman',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showNewUserPassword, setShowNewUserPassword] = useState(false);
  const [showEditPassword, setShowEditPassword] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await userService.getUsers();
      setUsers(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (user: User) => {
    setEditingId(user._id);
    setEditData({ ...user });
  };

  const handleEditSave = async () => {
    if (!editingId) return;
    try {
      await userService.updateUser(editingId, editData);
      toast({ title: 'User updated successfully' });
      setEditingId(null);
      setEditData({});
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Failed to update user');
      toast({ title: err.message || 'Failed to update user', variant: 'destructive' });
    }
  };

  const handleAddUser = async () => {
    if (!newUser.username || !newUser.password) return;
    try {
      await userService.createUser({
        username: newUser.username,
        password: newUser.password,
        role: newUser.role,
      });
      toast({ title: 'User created successfully' });
      setNewUser({ username: '', password: '', role: 'salesman' });
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Failed to create user');
      toast({ title: err.message || 'Failed to create user', variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await userService.deleteUser(id);
      toast({ title: 'User deleted' });
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Failed to delete user');
      toast({ title: err.message || 'Failed to delete user', variant: 'destructive' });
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-6 bg-background text-foreground max-w-4xl mx-auto">
      <PageHeader
        title="Pharmacy User Management"
        description="Manage dispensary staff credentials and role permissions."
        icon={<Users className="h-5 w-5" />}
      />

      {error && (
        <div className="p-3 rounded-md border border-destructive/30 bg-destructive/10 text-destructive text-sm">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add New User</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <Input
              placeholder="Username"
              value={newUser.username}
              onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
              className="flex-1"
            />
            <Select
              value={newUser.role}
              onValueChange={(val) => setNewUser({ ...newUser, role: val as User['role'] })}
            >
              <SelectTrigger className="w-full md:w-36">
                <SelectValue placeholder="Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="manager">Manager</SelectItem>
                <SelectItem value="pharmacist">Pharmacist</SelectItem>
                <SelectItem value="salesman">Salesman</SelectItem>
              </SelectContent>
            </Select>
            <div className="relative flex-1">
              <Input
                placeholder="Password"
                type={showNewUserPassword ? 'text' : 'password'}
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="pr-9"
              />
              <button
                type="button"
                aria-label={showNewUserPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => setShowNewUserPassword((v) => !v)}
              >
                {showNewUserPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <Button type="button" onClick={handleAddUser}>
              Add User
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">All Users</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-6 text-sm text-muted-foreground">Loading...</div>
          ) : users.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No users found"
              description="Create a user account above to grant access."
            />
          ) : (
            <div className="overflow-x-auto border border-border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Username</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user._id}>
                      <TableCell className="font-medium">
                        {editingId === user._id ? (
                          <Input
                            value={(editData as any).username || ''}
                            onChange={(e) => setEditData({ ...(editData as any), username: e.target.value })}
                          />
                        ) : (
                          user.username
                        )}
                      </TableCell>
                      <TableCell>
                        {editingId === user._id ? (
                          <Select
                            value={editData.role as string}
                            onValueChange={(val) => setEditData({ ...editData, role: val as User['role'] })}
                          >
                            <SelectTrigger className="w-36">
                              <SelectValue placeholder="Role" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="admin">Admin</SelectItem>
                              <SelectItem value="manager">Manager</SelectItem>
                              <SelectItem value="pharmacist">Pharmacist</SelectItem>
                              <SelectItem value="salesman">Salesman</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <Badge variant="outline" className="capitalize">
                            {user.role}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {editingId === user._id ? (
                          <div className="flex flex-col items-end gap-2">
                            <div className="flex gap-2">
                              <Button type="button" size="sm" onClick={handleEditSave}>
                                Save
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => setEditingId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                            <div className="relative w-56">
                              <Input
                                placeholder="New Password (optional)"
                                type={showEditPassword ? 'text' : 'password'}
                                value={editData.password || ''}
                                onChange={(e) => setEditData({ ...editData, password: e.target.value })}
                                className="pr-9"
                              />
                              <button
                                type="button"
                                aria-label={showEditPassword ? 'Hide password' : 'Show password'}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                onClick={() => setShowEditPassword((v) => !v)}
                              >
                                {showEditPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="inline-flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => handleEdit(user)}
                            >
                              Edit
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDelete(user._id)}
                            >
                              Delete
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default UserManagement;
