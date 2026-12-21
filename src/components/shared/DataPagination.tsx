import React from 'react';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface DataPaginationProps {
  page: number;
  limit: number;
  total?: number | null;
  itemCount?: number;
  disabled?: boolean;
  onPageChange: (nextPage: number) => void;
  onLimitChange?: (nextLimit: number) => void;
  pageSizeOptions?: number[];
}

export const DataPagination: React.FC<DataPaginationProps> = ({
  page,
  limit,
  total,
  itemCount = 0,
  disabled = false,
  onPageChange,
  onLimitChange,
  pageSizeOptions = [10, 20, 50, 100],
}) => {
  const totalPages = total != null ? Math.max(1, Math.ceil(total / limit)) : null;
  const disablePrev = disabled || page <= 1;
  const disableNext = disabled || (total != null ? page * limit >= total : itemCount < limit);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-border text-sm">
      {onLimitChange ? (
        <div className="flex items-center gap-2 text-muted-foreground">
          <span className="text-sm">Rows per page</span>
          <select
            aria-label="Rows per page"
            className="h-9 rounded-md border border-input bg-background px-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            value={limit}
            onChange={(e) => onLimitChange(parseInt(e.target.value, 10) || 10)}
          >
            {pageSizeOptions.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div />
      )}

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disablePrev}
          onClick={() => onPageChange(Math.max(1, page - 1))}
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          Prev
        </Button>
        <span className="px-2 text-sm font-medium text-muted-foreground tabular-nums">
          Page {page}
          {totalPages != null ? ` of ${totalPages}` : ''}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disableNext}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </div>
    </div>
  );
};

export default DataPagination;
