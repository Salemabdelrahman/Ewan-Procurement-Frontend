/** One page of a server-side list. `page` is 1-based. */
export interface PagedResult<T> {
  readonly items: readonly T[];
  readonly page: number;
  readonly pageSize: number;
  readonly totalCount: number;
}

export interface SortState {
  readonly key: string;
  readonly direction: 'asc' | 'desc';
}
