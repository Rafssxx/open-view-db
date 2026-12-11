import { nextId } from '../../types/model';
import type { Diagram, Point, Relationship, Table } from '../../types/model';
import { uniqueName } from '../tables/tables';

export function newDiagram(name = 'Sem título'): Diagram {
  return { id: nextId(), name, tables: [], relationships: [] };
}

export interface Fragment {
  tables: Table[];
  relationships: Relationship[];
}

export function copySelection(diagram: Diagram, tableIds: string[], relationshipIds: string[]): Fragment {
  const tables = diagram.tables.filter(({ id }) => tableIds.includes(id));
  return structuredClone({
    tables,
    relationships: diagram.relationships.filter((relation) =>
      relationshipIds.includes(relation.id) ||
      (tableIds.includes(relation.sourceTableId) && tableIds.includes(relation.targetTableId))),
  });
}

export function pasteSelection(diagram: Diagram, fragment: Fragment, offset: Point): Fragment {
  const tableIds = new Map<string, string>();
  const attributeIds = new Map<string, string>();
  const names = diagram.tables.map(({ name }) => name);
  const tables = fragment.tables.map((table) => {
    const id = nextId();
    tableIds.set(table.id, id);
    const name = uniqueName(table.name, names);
    names.push(name);
    const attributes = table.attributes.map((attribute) => {
      const id = nextId();
      attributeIds.set(attribute.id, id);
      return { ...attribute, id };
    });
    return {
      ...table, id, name, attributes,
      position: { x: table.position.x + offset.x, y: table.position.y + offset.y },
      uniqueConstraints: table.uniqueConstraints.map((constraint) => ({
        ...constraint, id: nextId(), attributeIds: constraint.attributeIds.map((column) => attributeIds.get(column) ?? column),
      })),
    };
  });
  const known = new Set([...diagram.tables, ...tables].map(({ id }) => id));
  const relations = [...diagram.relationships];
  for (const relationship of fragment.relationships) {
    const sourceTableId = tableIds.get(relationship.sourceTableId) ?? relationship.sourceTableId;
    const targetTableId = tableIds.get(relationship.targetTableId) ?? relationship.targetTableId;
    if (!known.has(sourceTableId) || !known.has(targetTableId)) continue;
    const source = [...diagram.tables, ...tables].find(({ id }) => id === sourceTableId);
    const name = uniqueName(relationship.name, [
      ...relations.filter((item) => item.sourceTableId === sourceTableId).map((item) => item.name),
      ...source?.uniqueConstraints.map((item) => item.name) ?? [],
    ]);
    relations.push({
      ...relationship, id: nextId(), name, sourceTableId, targetTableId,
      pairs: relationship.pairs.map((pair) => ({
        sourceAttributeId: attributeIds.get(pair.sourceAttributeId) ?? pair.sourceAttributeId,
        targetAttributeId: attributeIds.get(pair.targetAttributeId) ?? pair.targetAttributeId,
      })),
    });
  }
  return { tables, relationships: relations.slice(diagram.relationships.length) };
}
