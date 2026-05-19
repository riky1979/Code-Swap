export type PageResult<T> = {
  currentPage: number;
  items: T[];
  pageSize: number;
  totalItems: number;
  totalPages: number;
};

export function parsePageNumber(page?: string) {
  const pageNumber = Number(page);
  return Number.isInteger(pageNumber) && pageNumber > 0 ? pageNumber : 1;
}

export function paginateItems<T>(items: T[], page: number, pageSize: number): PageResult<T> {
  const safePageSize = Math.max(1, Math.floor(pageSize));
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const currentPage = Math.min(Math.max(1, Math.floor(page)), totalPages);
  const start = (currentPage - 1) * safePageSize;

  return {
    currentPage,
    items: items.slice(start, start + safePageSize),
    pageSize: safePageSize,
    totalItems,
    totalPages,
  };
}
