import { nextId } from '../../types/model';
import type { Attribute, Diagram, Pair, Relationship, Table } from '../../types/model';
import { newAttribute } from '../attributes/attributes';
import { uniqueName } from '../tables/tables';

export type RelationshipDraft = {
  relationship: Relationship;
  isNew: boolean;
  association?: boolean;
};

export function firstPair(source?: Table, target?: Table): Pair {
  return {
    sourceAttributeId: source?.attributes[0]?.id ?? '',
    targetAttributeId: (target?.attributes.find((column) => column.primaryKey) ?? target?.attributes[0])?.id ?? '',
  };
}

export function relationshipDraft(diagram: Diagram, source?: Table, target?: Table, pair?: Pair): RelationshipDraft | undefined {
  const first = source ?? diagram.tables[0];
  const second = target ?? diagram.tables.find((table) => table.id !== first?.id) ?? first;
  if (!first || !second) return;
  return { relationship: makeRelationship(diagram, first, second, [pair ?? firstPair(first, second)]), isNew: true };
}

export function getKeys(table: Table): string[][] {
  const primary = table.attributes.filter((attribute) => attribute.primaryKey).map(({ id }) => id);
  return [
    ...(primary.length ? [primary] : []),
    ...table.attributes.filter((attribute) => attribute.unique).map(({ id }) => [id]),
    ...table.uniqueConstraints.map((constraint) => constraint.attributeIds),
  ].filter((ids) => ids.length && new Set(ids).size === ids.length &&
    ids.every((id) => table.attributes.some((attribute) => attribute.id === id)));
}

export function isCandidate(table: Table, ids: string[]): boolean {
  const tuple = new Set(ids);
  return tuple.size === ids.length && getKeys(table).some((key) =>
    key.length === ids.length && key.every((id) => tuple.has(id)));
}

export function isUniqueTuple(table: Table, ids: string[]): boolean {
  return getKeys(table).some((key) => key.every((id) => ids.includes(id)));
}

export function foreignAttributeIds(diagram: Diagram): Map<string, Set<string>> {
  const byTable = new Map<string, Set<string>>();
  for (const relation of diagram.relationships) {
    const ids = byTable.get(relation.sourceTableId) ?? new Set<string>();
    for (const pair of relation.pairs) ids.add(pair.sourceAttributeId);
    byTable.set(relation.sourceTableId, ids);
  }
  return byTable;
}

export function makeRelationship(
  diagram: Diagram, source: Table, target: Table, pairs: Pair[],
): Relationship {
  const sourceIds = pairs.map((pair) => pair.sourceAttributeId);
  return {
    id: nextId(),
    name: uniqueName(`fk_${source.name}_${target.name}`, [
      ...diagram.relationships.filter((relation) => relation.sourceTableId === source.id).map(({ name }) => name),
      ...source.uniqueConstraints.map(({ name }) => name),
    ]),
    sourceTableId: source.id, targetTableId: target.id, pairs,
    sourceCardinality: isUniqueTuple(source, sourceIds) ? '0..1' : '0..N',
    targetCardinality: source.attributes.some((attribute) => sourceIds.includes(attribute.id) && attribute.nullable) ? '0..1' : '1',
    onDelete: 'NO ACTION', onUpdate: 'NO ACTION',
  };
}

export function createAssociation(diagram: Diagram, left: Table, right: Table, requestedName = '') {
  const primary = (table: Table) => table.attributes.filter((attribute) => attribute.primaryKey);
  const leftKey = primary(left);
  const rightKey = primary(right);
  if (!leftKey.length || !rightKey.length) throw new Error('Defina uma chave primária em cada tabela.');
  const position = { x: (left.position.x + right.position.x) / 2 + 95, y: Math.max(left.position.y, right.position.y) + 250 };
  while (diagram.tables.some((table) => Math.abs(position.x - table.position.x) < 320 && Math.abs(position.y - table.position.y) < 250)) {
    position.y += 260;
  }
  const table: Table = {
    id: nextId(), name: uniqueName(requestedName.trim() || `${left.name}_${right.name}`, diagram.tables.map(({ name }) => name)),
    description: '', position, collapsed: false, attributes: [], uniqueConstraints: [],
  };
  const names: string[] = [];
  const relationships = [left, right].map((target, index) => {
    const key = index === 0 ? leftKey : rightKey;
    const prefix = left.id === right.id ? `${target.name}_${index + 1}` : target.name;
    const pairs = key.map((attribute) => {
      const { type, length, precision, scale } = attribute;
      const name = uniqueName(`${prefix}_${attribute.name}`, table.attributes.map((item) => item.name));
      const column: Attribute = newAttribute(name, { type, length, precision, scale, primaryKey: true, nullable: false });
      table.attributes.push(column);
      return { sourceAttributeId: column.id, targetAttributeId: attribute.id };
    });
    const name = uniqueName(`fk_${table.name}_${prefix}`, names);
    names.push(name);
    return { ...makeRelationship(diagram, table, target, pairs), name, sourceCardinality: '0..N' as const };
  });
  return { table, relationships };
}
