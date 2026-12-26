import { TablePagination } from '@mui/material';

export function SmartPagination({ pagination, rowsPerPageOptions = [10, 25, 50], borderTop = true }) {
  if (!pagination?.showPagination) return null;

  return (
    <TablePagination
      component="div"
      count={pagination.totalCount}
      page={pagination.page}
      onPageChange={(_, nextPage) => pagination.setPage(nextPage)}
      rowsPerPage={pagination.rowsPerPage}
      onRowsPerPageChange={(e) => pagination.setRowsPerPage(parseInt(e.target.value, 10))}
      rowsPerPageOptions={rowsPerPageOptions}
      sx={borderTop ? { borderTop: '1px solid', borderColor: 'divider' } : undefined}
    />
  );
}
