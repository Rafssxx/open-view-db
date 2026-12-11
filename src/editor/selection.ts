export interface Selection {
  tables: string[];
  relationships: string[];
  attribute?: string;
}
export const emptySelection: Selection = { tables: [], relationships: [] };
