import { useMemo, useState } from 'react';

export function usePagination(items = [], defaultRowsPerPage = 10, minThreshold = 10) {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(defaultRowsPerPage);

  const safeList = useMemo(() => (Array.isArray(items) ? items : []), [items]);
  const maxPage = Math.max(0, Math.ceil(safeList.length / rowsPerPage) - 1);
  const safePage = Math.min(page, maxPage);

  const pagedItems = useMemo(
    () => safeList.slice(safePage * rowsPerPage, safePage * rowsPerPage + rowsPerPage),
    [safeList, safePage, rowsPerPage],
  );

  return {
    pagedItems,
    totalCount: safeList.length,
    page: safePage,
    rowsPerPage,
    setPage,
    setRowsPerPage: (nextSize) => {
      setRowsPerPage(nextSize);
      setPage(0);
    },
    showPagination: safeList.length > minThreshold,
  };
}
