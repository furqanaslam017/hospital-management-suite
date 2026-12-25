
import React, { useState } from 'react';
import { FileText, Printer, Calculator, DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatCurrency } from '@/utils/hospitalUtils';

interface ProcedureEstimate {
  patientName: string;
  mrNumber: string;
  procedureType: string;
  estimatedCost: number;
  roomCharges: number;
  medicineCharges: number;
  doctorFee: number;
  otherCharges: number;
  totalEstimate: number;
  notes: string;
}

const ProcedureEstimate = () => {
  const [estimate, setEstimate] = useState<ProcedureEstimate>({
    patientName: '',
    mrNumber: '',
    procedureType: '',
    estimatedCost: 0,
    roomCharges: 0,
    medicineCharges: 0,
    doctorFee: 0,
    otherCharges: 0,
    totalEstimate: 0,
    notes: ''
  });

  const [generatedEstimate, setGeneratedEstimate] = useState<ProcedureEstimate | null>(null);

  const procedureTypes = [
    'C Section',
    'Normal Delivery',
    'Appendectomy',
    'Gallbladder Surgery',
    'Hernia Repair',
    'Cataract Surgery',
    'Tonsillectomy',
    'Other'
  ];

  const handleInputChange = (field: string, value: string | number) => {
    setEstimate(prev => {
      const updated = { ...prev, [field]: value };
      
      // Auto-calculate total when cost components change
      if (['estimatedCost', 'roomCharges', 'medicineCharges', 'doctorFee', 'otherCharges'].includes(field)) {
        updated.totalEstimate = 
          updated.estimatedCost + 
          updated.roomCharges + 
          updated.medicineCharges + 
          updated.doctorFee + 
          updated.otherCharges;
      }
      
      return updated;
    });
  };

  const generateEstimate = () => {
    if (!estimate.patientName || !estimate.procedureType) {
      alert('Please fill in patient name and procedure type');
      return;
    }
    
    setGeneratedEstimate({ ...estimate });
  };

  const printEstimate = () => {
    if (!generatedEstimate) return;
    
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      const hospitalLogo = localStorage.getItem('hospitalLogo') || '';
      const hospitalName = localStorage.getItem('hospitalName') || 'SALIMA ALI FAMILY HOSPITAL';
      const hospitalPhone = localStorage.getItem('hospitalPhone') || '+1-XXX-XXX-XXXX';
      const hospitalAddress = localStorage.getItem('hospitalAddress') || 'Hospital Address, City, Country';
      
      printWindow.document.write(`
        <html>
          <head>
            <title>Procedure Cost Estimate</title>
            <style>
              @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap');
              
              * {
                box-sizing: border-box;
                margin: 0;
                padding: 0;
              }
              
              @page {
                size: A4;
                margin: 20mm;
              }
              
              body { 
                font-family: 'Poppins', sans-serif; 
                font-size: 12px;
                line-height: 1.4;
                color: #333;
                background: white;
              }
              
              .estimate-container {
                width: 100%;
                max-width: 180mm;
                margin: 0 auto;
                background: white;
              }
              
              .header {
                text-align: center;
                border-bottom: 3px solid #2563eb;
                padding: 15px 0;
                margin-bottom: 20px;
                background: #f8fafc;
                border-radius: 8px;
              }
              
              .logo {
                max-height: 50px;
                margin-bottom: 8px;
              }
              
              .hospital-name {
                font-size: 22px;
                font-weight: 700;
                color: #1e40af;
                margin: 8px 0 4px 0;
                letter-spacing: 0.5px;
              }
              
              .contact-info {
                color: #64748b;
                font-size: 11px;
                font-weight: 500;
                margin: 3px 0;
              }
              
              .estimate-title {
                margin-top: 10px;
                font-weight: 700;
                color: #1e40af;
                font-size: 16px;
                text-transform: uppercase;
                letter-spacing: 1px;
              }
              
              .patient-info {
                background: #f8fafc;
                padding: 15px;
                border-radius: 8px;
                border-left: 4px solid #3b82f6;
                margin-bottom: 20px;
              }
              
              .info-row {
                display: flex;
                justify-content: space-between;
                margin-bottom: 8px;
              }
              
              .info-label {
                font-weight: 600;
                color: #374151;
                width: 150px;
              }
              
              .info-value {
                color: #1f2937;
                font-weight: 500;
                flex: 1;
              }
              
              .cost-breakdown {
                border: 2px solid #e2e8f0;
                border-radius: 8px;
                overflow: hidden;
                margin-bottom: 20px;
              }
              
              .breakdown-header {
                background: #2563eb;
                color: white;
                padding: 12px;
                font-weight: 600;
                font-size: 14px;
                text-align: center;
              }
              
              .breakdown-row {
                display: flex;
                justify-content: space-between;
                padding: 12px 15px;
                border-bottom: 1px solid #e2e8f0;
              }
              
              .breakdown-row:nth-child(even) {
                background: #f8fafc;
              }
              
              .breakdown-row:last-child {
                border-bottom: none;
                background: #f0f9ff;
                font-weight: 600;
                font-size: 14px;
                color: #1e40af;
              }
              
              .cost-label {
                font-weight: 500;
                color: #374151;
              }
              
              .cost-value {
                font-weight: 600;
                color: #1f2937;
              }
              
              .notes-section {
                background: #fef3c7;
                padding: 15px;
                border-radius: 8px;
                border-left: 4px solid #f59e0b;
                margin-bottom: 20px;
              }
              
              .notes-title {
                font-weight: 600;
                color: #92400e;
                margin-bottom: 8px;
              }
              
              .notes-text {
                color: #78350f;
                line-height: 1.5;
              }
              
              .disclaimer {
                background: #fef2f2;
                border: 1px solid #fecaca;
                border-radius: 8px;
                padding: 15px;
                margin: 20px 0;
                text-align: center;
              }
              
              .disclaimer-title {
                font-weight: 600;
                color: #dc2626;
                margin-bottom: 8px;
                font-size: 14px;
              }
              
              .disclaimer-text {
                color: #991b1b;
                font-size: 11px;
                line-height: 1.4;
              }
              
              .footer {
                text-align: center;
                margin-top: 30px;
                padding-top: 20px;
                border-top: 2px solid #e2e8f0;
              }
              
              .date-time {
                color: #6b7280;
                font-size: 11px;
                margin-bottom: 10px;
              }
              
              @media print {
                body { 
                  font-size: 11px; 
                  -webkit-print-color-adjust: exact;
                  print-color-adjust: exact;
                }
                .estimate-container { 
                  max-width: 100%; 
                }
              }
            </style>
          </head>
          <body>
            <div class="estimate-container">
              <div class="header">
                ${hospitalLogo ? `<img src="${hospitalLogo}" alt="Hospital Logo" class="logo">` : ''}
                <div class="hospital-name">${hospitalName}</div>
                <div class="contact-info">📞 ${hospitalPhone}</div>
                <div class="contact-info">📍 ${hospitalAddress}</div>
                <div class="estimate-title">Procedure Cost Estimate</div>
              </div>
              
              <div class="patient-info">
                <div class="info-row">
                  <span class="info-label">Patient Name:</span>
                  <span class="info-value">${generatedEstimate.patientName}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">MR Number:</span>
                  <span class="info-value">${generatedEstimate.mrNumber}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Procedure Type:</span>
                  <span class="info-value">${generatedEstimate.procedureType}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Estimate Date:</span>
                  <span class="info-value">${new Date().toLocaleDateString()}</span>
                </div>
              </div>
              
              <div class="cost-breakdown">
                <div class="breakdown-header">COST BREAKDOWN</div>
                <div class="breakdown-row">
                  <span class="cost-label">Procedure Cost:</span>
                  <span class="cost-value">Rs. ${generatedEstimate.estimatedCost.toLocaleString()}</span>
                </div>
                <div class="breakdown-row">
                  <span class="cost-label">Room Charges:</span>
                  <span class="cost-value">Rs. ${generatedEstimate.roomCharges.toLocaleString()}</span>
                </div>
                <div class="breakdown-row">
                  <span class="cost-label">Medicine Charges:</span>
                  <span class="cost-value">Rs. ${generatedEstimate.medicineCharges.toLocaleString()}</span>
                </div>
                <div class="breakdown-row">
                  <span class="cost-label">Doctor Fee:</span>
                  <span class="cost-value">Rs. ${generatedEstimate.doctorFee.toLocaleString()}</span>
                </div>
                <div class="breakdown-row">
                  <span class="cost-label">Other Charges:</span>
                  <span class="cost-value">Rs. ${generatedEstimate.otherCharges.toLocaleString()}</span>
                </div>
                <div class="breakdown-row">
                  <span class="cost-label">TOTAL ESTIMATE:</span>
                  <span class="cost-value">Rs. ${generatedEstimate.totalEstimate.toLocaleString()}</span>
                </div>
              </div>
              
              ${generatedEstimate.notes ? `
                <div class="notes-section">
                  <div class="notes-title">Additional Notes:</div>
                  <div class="notes-text">${generatedEstimate.notes}</div>
                </div>
              ` : ''}
              
              <div class="disclaimer">
                <div class="disclaimer-title">⚠️ IMPORTANT DISCLAIMER ⚠️</div>
                <div class="disclaimer-text">
                  This is an estimated cost and actual charges may vary based on complications, 
                  additional procedures required, length of stay, and other factors. 
                  Final billing will be provided after the procedure is completed.
                  Please consult with your doctor for more accurate estimates.
                </div>
              </div>
              
              <div class="footer">
                <div class="date-time">
                  Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}
                </div>
                <div style="font-weight: 600; color: #374151;">
                  ${hospitalName}
                </div>
              </div>
            </div>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-primary" />
            <span>Procedure Cost Estimate</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="patientName">Patient Name</Label>
              <Input
                id="patientName"
                value={estimate.patientName}
                onChange={(e) => handleInputChange('patientName', e.target.value)}
                placeholder="Enter patient name"
              />
            </div>
            
            <div className="space-y-1.5">
              <Label htmlFor="mrNumber">MR Number</Label>
              <Input
                id="mrNumber"
                value={estimate.mrNumber}
                onChange={(e) => handleInputChange('mrNumber', e.target.value)}
                placeholder="Enter MR number"
              />
            </div>
            
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="procedureType">Procedure Type</Label>
              <Select value={estimate.procedureType} onValueChange={(value) => handleInputChange('procedureType', value)}>
                <SelectTrigger id="procedureType">
                  <SelectValue placeholder="Select procedure type" />
                </SelectTrigger>
                <SelectContent>
                  {procedureTypes.map((type) => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="estimatedCost" className="flex items-center gap-1.5">
                <DollarSign className="h-4 w-4 text-primary" />
                <span>Procedure Cost (Rs.)</span>
              </Label>
              <Input
                id="estimatedCost"
                type="number"
                value={estimate.estimatedCost}
                onChange={(e) => handleInputChange('estimatedCost', parseInt(e.target.value) || 0)}
                placeholder="0"
              />
            </div>
            
            <div className="space-y-1.5">
              <Label htmlFor="roomCharges">Room Charges (Rs.)</Label>
              <Input
                id="roomCharges"
                type="number"
                value={estimate.roomCharges}
                onChange={(e) => handleInputChange('roomCharges', parseInt(e.target.value) || 0)}
                placeholder="0"
              />
            </div>
            
            <div className="space-y-1.5">
              <Label htmlFor="medicineCharges">Medicine Charges (Rs.)</Label>
              <Input
                id="medicineCharges"
                type="number"
                value={estimate.medicineCharges}
                onChange={(e) => handleInputChange('medicineCharges', parseInt(e.target.value) || 0)}
                placeholder="0"
              />
            </div>
            
            <div className="space-y-1.5">
              <Label htmlFor="doctorFee">Doctor Fee (Rs.)</Label>
              <Input
                id="doctorFee"
                type="number"
                value={estimate.doctorFee}
                onChange={(e) => handleInputChange('doctorFee', parseInt(e.target.value) || 0)}
                placeholder="0"
              />
            </div>
            
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="otherCharges">Other Charges (Rs.)</Label>
              <Input
                id="otherCharges"
                type="number"
                value={estimate.otherCharges}
                onChange={(e) => handleInputChange('otherCharges', parseInt(e.target.value) || 0)}
                placeholder="0"
              />
            </div>
          </div>

          <div className="bg-primary/10 p-4 rounded-lg border border-primary/20">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-primary text-base">Total Estimate:</span>
              <span className="font-bold text-primary text-2xl tabular-nums">{formatCurrency(estimate.totalEstimate)}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="notes">Additional Notes</Label>
            <textarea
              id="notes"
              value={estimate.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              placeholder="Enter any additional notes or special instructions..."
              className="flex min-h-20 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          
          <Button
            type="button"
            onClick={generateEstimate}
            className="w-full"
            disabled={!estimate.patientName || !estimate.procedureType}
          >
            Generate Estimate
          </Button>
        </CardContent>
      </Card>

      {generatedEstimate && (
        <Card className="border-emerald-500/30">
          <CardHeader className="bg-emerald-500/10 border-b border-emerald-500/20">
            <CardTitle className="text-emerald-700 dark:text-emerald-300">
              Estimate Generated Successfully
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="bg-muted/30 p-6 rounded-lg border border-border space-y-4">
              <div className="text-center border-b border-border pb-4 mb-4">
                <h3 className="font-semibold text-xl text-foreground">Procedure Cost Estimate</h3>
                <p className="text-sm text-muted-foreground tabular-nums">
                  Generated on {new Date().toLocaleDateString()}
                </p>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-foreground">
                <div><span className="text-muted-foreground">Patient:</span> <strong>{generatedEstimate.patientName}</strong></div>
                <div><span className="text-muted-foreground">MR Number:</span> <strong className="tabular-nums">{generatedEstimate.mrNumber}</strong></div>
                <div className="sm:col-span-2"><span className="text-muted-foreground">Procedure:</span> <strong>{generatedEstimate.procedureType}</strong></div>
              </div>
              
              <div className="bg-card border border-border p-4 rounded-md">
                <h4 className="font-semibold mb-3 text-sm text-foreground">Cost Breakdown</h4>
                <div className="space-y-2 text-sm text-foreground tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Procedure Cost:</span>
                    <span>{formatCurrency(generatedEstimate.estimatedCost)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Room Charges:</span>
                    <span>{formatCurrency(generatedEstimate.roomCharges)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Medicine Charges:</span>
                    <span>{formatCurrency(generatedEstimate.medicineCharges)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Doctor Fee:</span>
                    <span>{formatCurrency(generatedEstimate.doctorFee)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Other Charges:</span>
                    <span>{formatCurrency(generatedEstimate.otherCharges)}</span>
                  </div>
                  <div className="border-t border-border pt-2 flex justify-between font-semibold text-base">
                    <span>Total Estimate:</span>
                    <span className="text-primary">{formatCurrency(generatedEstimate.totalEstimate)}</span>
                  </div>
                </div>
              </div>
            </div>
            
            <Button type="button" onClick={printEstimate} className="w-full mt-4">
              <Printer className="h-4 w-4" />
              Print Estimate
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ProcedureEstimate;
