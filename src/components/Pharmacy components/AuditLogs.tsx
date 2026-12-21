import React, { useState } from 'react';
import { useAuditLog } from '@/Pharmacy contexts/AuditLogContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import DataPagination from '@/components/shared/DataPagination';
import {
  FileText,
  Search,
  Calendar,
  User,
  Activity,
  Loader2,
  RefreshCcw,
} from 'lucide-react';
import { reportExporter } from '@/pharmacy utilites/reportExporter';
import { toast } from '@/components/ui/use-toast';

interface AuditLogsProps {
  isUrdu: boolean;
}

const AuditLogs: React.FC<AuditLogsProps> = ({ isUrdu }) => {
  const { logs, refreshLogs } = useAuditLog();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAction, setFilterAction] = useState('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [isExporting, setIsExporting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const text = {
    en: {
      title: 'Audit Logs',
      searchPlaceholder: 'Search logs...',
      user: 'User',
      action: 'Action',
      entity: 'Entity',
      timestamp: 'Timestamp',
      details: 'Details',
      filterAll: 'All Actions',
      start: 'Start',
      end: 'End',
      export: 'Export Logs',
    },
    ur: {
      title: 'آڈٹ لاگز',
      searchPlaceholder: 'لاگز تلاش کریں...',
      user: 'صارف',
      action: 'عمل',
      entity: 'ادارہ',
      timestamp: 'وقت',
      details: 'تفصیلات',
      filterAll: 'تمام اعمال',
      start: 'شروع',
      end: 'اختتام',
      export: 'لاگز ایکسپورٹ کریں',
    },
  };

  const t = isUrdu ? text.ur : text.en;

  const getActionBadgeColor = (action: string) => {
    if (action.includes('DELETE')) return 'destructive';
    if (action.includes('ADD')) return 'default';
    if (action.includes('EDIT')) return 'outline';
    if (action.includes('LOGIN') || action.includes('LOGOUT')) return 'secondary';
    return 'default';
  };

  const filteredLogs = React.useMemo(() => {
    return logs.filter(
      (log) =>
        (filterAction === 'all' || log.action === filterAction) &&
        (startDate ? log.timestamp >= new Date(startDate) : true) &&
        (endDate ? log.timestamp <= new Date(endDate + 'T23:59:59') : true) &&
        ((log.userName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
          (log.action || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
          (log.details || '').toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [logs, filterAction, startDate, endDate, searchTerm]);

  React.useEffect(() => {
    setPage(1);
  }, [filterAction, startDate, endDate, searchTerm]);

  const totalItems = filteredLogs.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedLogs = filteredLogs.slice(startIndex, startIndex + pageSize);

  const handleExportLogs = async (format: 'pdf' | 'excel') => {
    try {
      setIsExporting(true);

      const exportData = {
        title: `Audit_Logs_${new Date().toISOString().split('T')[0]}`,
        headers: ['Timestamp', 'User', 'Action', 'Entity ID', 'Details', 'Status'],
        data: filteredLogs.map((log) => [
          log.timestamp.toLocaleString(),
          log.userName,
          log.action.replace('_', ' '),
          log.entityId || 'N/A',
          log.details,
          'Completed',
        ]),
        metadata: {
          'Report Type': 'Audit Logs',
          'Total Logs': filteredLogs.length.toString(),
          'Date Range': 'All Time',
          'Generated At': new Date().toLocaleString(),
          Branch: 'Main Branch',
        },
      };

      if (format === 'pdf') {
        reportExporter.exportToPDF(exportData);
      } else {
        reportExporter.exportToExcel(exportData);
      }

      toast({
        title: isUrdu ? 'لاگز ایکسپورٹ ہو گئے' : 'Logs Exported',
        description: isUrdu
          ? `آڈٹ لاگز کامیابی سے ${format === 'pdf' ? 'پی ڈی ایف' : 'ایکسل'} میں ایکسپورٹ ہو گئے`
          : `Audit logs successfully exported as ${format.toUpperCase()}`,
      });
    } catch (error) {
      console.error('Export failed:', error);
      toast({
        title: isUrdu ? 'خرابی' : 'Error',
        description: isUrdu
          ? 'لاگز ایکسپورٹ کرتے وقت خرابی آئی ہے'
          : 'Failed to export logs',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="p-6 space-y-6 text-foreground">
      <PageHeader
        title={t.title}
        description="Track inventory adjustments, customer updates, and billing events"
        icon={<Activity className="h-5 w-5" />}
        actions={
          <>
            <Button
              variant="outline"
              onClick={async () => {
                setIsRefreshing(true);
                await refreshLogs();
                setIsRefreshing(false);
                toast({
                  title: 'Logs refreshed',
                  description: `Updated at ${new Date().toLocaleTimeString()}`,
                });
              }}
              disabled={isRefreshing}
            >
              {isRefreshing ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <RefreshCcw className="h-4 w-4 mr-2" />
              )}
              Refresh
            </Button>
            <Button
              variant="outline"
              onClick={() => handleExportLogs('pdf')}
              disabled={isExporting}
            >
              {isExporting ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <FileText className="h-4 w-4 mr-2" />
              )}
              {t.export} PDF
            </Button>
            <Button
              variant="outline"
              onClick={() => handleExportLogs('excel')}
              disabled={isExporting}
            >
              {isExporting ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <FileText className="h-4 w-4 mr-2" />
              )}
              {t.export} Excel
            </Button>
          </>
        }
      />

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder={t.searchPlaceholder}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={filterAction} onValueChange={setFilterAction}>
          <SelectTrigger className="w-full md:w-52">
            <SelectValue placeholder={t.filterAll} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t.filterAll}</SelectItem>
            <SelectItem value="LOGIN">Login</SelectItem>
            <SelectItem value="LOGOUT">Logout</SelectItem>
            <SelectItem value="ADD_INVENTORY">Add Inventory</SelectItem>
            <SelectItem value="EDIT_INVENTORY">Edit Inventory</SelectItem>
            <SelectItem value="DELETE_INVENTORY">Delete Inventory</SelectItem>
            <SelectItem value="ADD_CUSTOMER">Add Customer</SelectItem>
            <SelectItem value="EDIT_CUSTOMER">Edit Customer</SelectItem>
            <SelectItem value="DELETE_CUSTOMER">Delete Customer</SelectItem>
            <SelectItem value="ADD_SUPPLIER">Add Supplier</SelectItem>
            <SelectItem value="EDIT_SUPPLIER">Edit Supplier</SelectItem>
            <SelectItem value="DELETE_SUPPLIER">Delete Supplier</SelectItem>
            <SelectItem value="EXPENSE_ADD">Add Expense</SelectItem>
            <SelectItem value="ADD_USER">Add User</SelectItem>
          </SelectContent>
        </Select>
        <Input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="w-full md:w-40"
          aria-label={t.start}
        />
        <Input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="w-full md:w-40"
          aria-label={t.end}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 text-base">
            <Activity className="h-5 w-5 text-primary" />
            <span>System Activity</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {paginatedLogs.map((log, idx) => (
              <div
                key={(log as any).id || (log as any)._id || `${log.entityId || 'log'}-${idx}`}
                className="flex items-center justify-between p-4 bg-muted/40 border border-border rounded-lg"
              >
                <div className="flex items-center space-x-4 min-w-0">
                  <div className="bg-primary/10 border border-primary/20 p-2 rounded-lg shrink-0">
                    <User className="h-4 w-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-foreground">{log.userName}</span>
                      <Badge variant={getActionBadgeColor(log.action) as any}>
                        {log.action.replace('_', ' ')}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">{log.details}</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mt-1 tabular-nums">
                      <Calendar className="h-3 w-3" />
                      <span>
                        {(log.timestamp instanceof Date
                          ? log.timestamp
                          : new Date(log.timestamp)
                        ).toLocaleString()}
                      </span>
                      {log.entityId && <span>Entity: {log.entityId}</span>}
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {paginatedLogs.length === 0 && (
              <EmptyState
                icon={<Activity className="h-6 w-6" />}
                title="No audit logs found"
                description="No activity logs match the selected filters."
              />
            )}
          </div>

          {totalItems > 0 && (
            <div className="mt-4">
              <DataPagination
                page={currentPage}
                limit={pageSize}
                total={totalItems}
                itemCount={paginatedLogs.length}
                onPageChange={setPage}
                onLimitChange={(next) => {
                  setPageSize(next);
                  setPage(1);
                }}
                pageSizeOptions={[10, 25, 50, 100]}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AuditLogs;
