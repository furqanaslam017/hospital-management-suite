
import React, { useState, useEffect } from 'react';
import { Edit, Search, Save, X, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

interface Token {
  tokenNumber: string;
  patientName: string;
  age: string;
  gender?: string;
  phone: string;
  address?: string;
  doctor: string;
  department: string;
  fee: string;
  discount: string;
  dateTime: Date;
  mrNumber: string;
  finalFee: number;
}

const TokenEdit = () => {
  const [tokens, setTokens] = useState<Token[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingToken, setEditingToken] = useState<Token | null>(null);
  const [filteredTokens, setFilteredTokens] = useState<Token[]>([]);
  const { toast } = useToast();

  const doctors = [
    'Dr. Ahmed Hassan - General Medicine',
    'Dr. Sarah Khan - Pediatrics',
    'Dr. Mohammad Ali - Cardiology',
    'Dr. Fatima Sheikh - Gynecology',
    'Dr. Ali Raza - Emergency Medicine'
  ];

  useEffect(() => {
    const savedTokens = JSON.parse(localStorage.getItem('tokens') || '[]');
    const parsedTokens = savedTokens.map((token: any) => ({
      ...token,
      dateTime: new Date(token.dateTime)
    }));
    setTokens(parsedTokens);
    setFilteredTokens(parsedTokens);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredTokens(tokens);
      return;
    }

    const filtered = tokens.filter(token => 
      token.tokenNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      token.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      token.phone.includes(searchQuery) ||
      token.mrNumber.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredTokens(filtered);
  }, [searchQuery, tokens]);

  const handleEdit = (token: Token) => {
    setEditingToken({ ...token });
  };

  const handleSave = () => {
    if (!editingToken) return;

    const updatedTokens = tokens.map(token => 
      token.tokenNumber === editingToken.tokenNumber ? {
        ...editingToken,
        finalFee: parseFloat(editingToken.fee) - parseFloat(editingToken.discount || '0')
      } : token
    );

    localStorage.setItem('tokens', JSON.stringify(updatedTokens));
    setTokens(updatedTokens);
    setEditingToken(null);
    
    toast({
      title: "Token Updated",
      description: "Token information has been updated successfully.",
    });
  };

  const handleDelete = (tokenNumber: string) => {
    if (!window.confirm('Are you sure you want to delete this token?')) return;
    const updatedTokens = tokens.filter(t => t.tokenNumber !== tokenNumber);
    localStorage.setItem('tokens', JSON.stringify(updatedTokens));
    setTokens(updatedTokens);
    setFilteredTokens(updatedTokens);
    toast({
      title: 'Token Deleted',
      description: 'Token has been deleted successfully.'
    });
  };

  const handleCancel = () => {
    setEditingToken(null);
  };

  const handleInputChange = (field: keyof Token, value: string) => {
    if (!editingToken) return;
    setEditingToken({ ...editingToken, [field]: value });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Edit className="h-5 w-5 text-primary" />
            <span>Edit Tokens</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-6">
            <Label htmlFor="search">Search Tokens</Label>
            <div className="flex gap-2 mt-1.5">
              <Input
                id="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by token number, patient name, phone, or MR number..."
                className="flex-1"
              />
              <Button variant="outline" aria-label="Search">
                <Search className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {editingToken && (
            <Card className="mb-6 border-primary/30 bg-primary/5">
              <CardHeader>
                <CardTitle className="text-primary">
                  Edit Token #{editingToken.tokenNumber}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="patientName">Patient Name</Label>
                    <Input
                      id="patientName"
                      value={editingToken.patientName}
                      onChange={(e) => handleInputChange('patientName', e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-1.5">
                    <Label htmlFor="age">Age</Label>
                    <Input
                      id="age"
                      value={editingToken.age}
                      onChange={(e) => handleInputChange('age', e.target.value)}
                      placeholder="e.g. 32 or 32 years or 2 months"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="gender">Gender</Label>
                    <Select value={editingToken.gender || ''} onValueChange={(v) => handleInputChange('gender', v)}>
                      <SelectTrigger id="gender">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Male">Male</SelectItem>
                        <SelectItem value="Female">Female</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-1.5">
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      value={editingToken.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-1.5">
                    <Label htmlFor="doctor">Doctor</Label>
                    <Select value={editingToken.doctor} onValueChange={(value) => handleInputChange('doctor', value)}>
                      <SelectTrigger id="doctor">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {doctors.map((doctor) => (
                          <SelectItem key={doctor} value={doctor}>{doctor}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-1.5">
                    <Label htmlFor="department">Department</Label>
                    <Select value={editingToken.department} onValueChange={(value) => handleInputChange('department', value)}>
                      <SelectTrigger id="department">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="OPD">OPD - Outpatient</SelectItem>
                        <SelectItem value="ER">Emergency</SelectItem>
                        <SelectItem value="LAB">Laboratory</SelectItem>
                        <SelectItem value="PROC">Procedure</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-1.5">
                    <Label htmlFor="fee">Fee (Rs.)</Label>
                    <Input
                      id="fee"
                      value={editingToken.fee}
                      onChange={(e) => handleInputChange('fee', e.target.value)}
                      type="number"
                    />
                  </div>
                  
                  <div className="space-y-1.5">
                    <Label htmlFor="discount">Discount (Rs.)</Label>
                    <Input
                      id="discount"
                      value={editingToken.discount}
                      onChange={(e) => handleInputChange('discount', e.target.value)}
                      type="number"
                    />
                  </div>
                </div>
                
                <div className="flex gap-2 mt-6">
                  <Button type="button" onClick={handleSave}>
                    <Save className="h-4 w-4" />
                    Save Changes
                  </Button>
                  <Button type="button" onClick={handleCancel} variant="outline">
                    <X className="h-4 w-4" />
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="space-y-3">
            {filteredTokens.map((token) => (
              <Card key={token.tokenNumber}>
                <CardContent className="p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 flex-1">
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">Token #</p>
                        <p className="font-semibold text-primary tabular-nums">{token.tokenNumber}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">Patient</p>
                        <p className="font-semibold text-foreground">{token.patientName}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">Doctor</p>
                        <p className="text-sm text-foreground">{token.doctor}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">Final Fee</p>
                        <p className="font-semibold text-foreground tabular-nums">Rs. {token.finalFee}</p>
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <Button size="sm" variant="outline" onClick={() => handleEdit(token)}>
                        <Edit className="h-4 w-4" />
                        Edit
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => handleDelete(token.tokenNumber)}>
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredTokens.length === 0 && (
            <div className="text-center py-8">
              <Edit className="h-10 w-10 mx-auto mb-3 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                {searchQuery ? 'No tokens found matching your search.' : 'No tokens available to edit.'}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TokenEdit;
