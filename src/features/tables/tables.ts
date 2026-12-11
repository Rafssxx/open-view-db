import { nextId } from '../../types/model';
import type { Diagram, Point, Table } from '../../types/model';
import { newAttribute } from '../attributes/attributes';

export function uniqueName(base: string, names: Iterable<string>): string {
  const encoder = new TextEncoder();
  const nameWithSuffix = (suffix: string) => {
    const limit = 63 - suffix.length;
    let prefix = '';
    let bytes = 0;
    for (const character of base.trim()) {
      bytes += encoder.encode(character).length;
      if (bytes > limit) break;
      prefix += character;
    }
    return prefix + suffix;
  };
  const occupied = new Set(Array.from(names, (name) => name.trim().toLowerCase()));
  let name = nameWithSuffix('');
  let number = 2;
  while (occupied.has(name.toLowerCase())) name = nameWithSuffix(`_${number++}`);
  return name;
}

export function newTable(diagram: Diagram, position: Point): Table {
  return {
    id: nextId(), name: uniqueName('nova_tabela', diagram.tables.map((table) => table.name)),
    position, description: '', collapsed: false, uniqueConstraints: [],
    attributes: [newAttribute('id', { primaryKey: true, nullable: false })],
  };
}

export function removeEntities(diagram: Diagram, tableIds: string[], relationshipIds: string[]): Diagram {
  const tables = new Set(tableIds);
  const relationships = new Set(relationshipIds);
  return {
    ...diagram,
    tables: diagram.tables.filter(({ id }) => !tables.has(id)),
    relationships: diagram.relationships.filter((relation) =>
      !relationships.has(relation.id) && !tables.has(relation.sourceTableId) && !tables.has(relation.targetTableId)),
  };
}
