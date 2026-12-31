export interface ColumnDef<T> {
  /** Unique column id; also the sort key sent to the server. */
  readonly key: string;
  /** Translated header text. */
  readonly header: string;
  /** Text of the cell. Not needed when a `<ng-template appCell="key">` is given. */
  readonly value?: (row: T) => string | number | null | undefined;
  readonly sortable?: boolean;
  readonly align?: 'start' | 'center' | 'end';
  readonly width?: string;
  /** Long text may use several lines. Other cells stay on one line and the table scrolls. */
  readonly wrap?: boolean;
}
