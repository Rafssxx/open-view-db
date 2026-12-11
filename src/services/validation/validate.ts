import { hasLength, hasPrecision, supportsIdentity } from '../../features/attributes/attributes';
import { foreignAttributeIds, isCandidate, isUniqueTuple } from '../../features/relationships/relationships';
import type { Attribute, Diagram, Relationship } from '../../types/model';

export interface Issue {
  id: string;
  severity: 'error' | 'warning';
  message: string;
  tableId?: string;
  relationshipId?: string;
  attributeId?: string;
}

const identifierError = (name: string) => !name.trim() || name.includes('\0') ||
  new TextEncoder().encode(name.trim()).length > 63;
const typeFamily = (attribute: Attribute) => attribute.type === 'DECIMAL' ? 'NUMERIC' : attribute.type;
const sameType = (source: Attribute, target: Attribute) => typeFamily(source) === typeFamily(target) &&
  (!hasLength(source.type) || (source.length ?? (source.type === 'CHAR' ? 1 : undefined)) ===
    (target.length ?? (target.type === 'CHAR' ? 1 : undefined))) &&
  (!hasPrecision(source.type) || (source.precision === target.precision && (source.scale ?? 0) === (target.scale ?? 0)));

export function validateDiagram(diagram: Diagram): Issue[] {
  const issues: Issue[] = [];
  const tableNames = new Set<string>();
  const tables = new Map(diagram.tables.map((table) => [table.id, table]));
  const fk = foreignAttributeIds(diagram);
  const constraintNames = new Map<string, Set<string>>();
  const indexes = new Set<string>();
  function add(message: string, location: Partial<Issue>, severity: Issue['severity'] = 'error') {
    issues.push({ id: `issue-${issues.length}`, severity, message, ...location });
  }
  function checkName(name: string, names: Set<string>, description: string, location: Partial<Issue>) {
    const normalized = name.trim().toLowerCase();
    if (identifierError(name)) add(`${description}: use um nome de até 63 bytes.`, location);
    else if (names.has(normalized)) add(`${description}: nome duplicado “${name}”.`, location);
    names.add(normalized);
  }
  for (const table of diagram.tables) {
    checkName(table.name, tableNames, 'Tabela', { tableId: table.id });
  }
  for (const name of tableNames) indexes.add(name);
  for (const table of diagram.tables) {
    const location = { tableId: table.id };
    const columnNames = new Set<string>();
    const names = new Set<string>();
    constraintNames.set(table.id, names);
    const attributes = new Set(table.attributes.map(({ id }) => id));
    if (!table.attributes.some((attribute) => attribute.primaryKey)) add(`${table.name}: tabela sem chave primária.`, location, 'warning');
    if (!table.attributes.length) add(`${table.name}: adicione pelo menos um atributo.`, location, 'warning');
    for (const attribute of table.attributes) {
      const here = { ...location, attributeId: attribute.id };
      const label = `${table.name}.${attribute.name}`;
      checkName(attribute.name, columnNames, `Atributo em ${table.name}`, here);
      if (attribute.primaryKey && attribute.nullable) add(`${label}: uma chave primária exige NOT NULL.`, here);
      if (attribute.foreignKey && !fk.get(table.id)?.has(attribute.id)) add(`${label}: associe a chave estrangeira a um relacionamento.`, here);
      if (attribute.autoIncrement && (!supportsIdentity(attribute.type) || attribute.defaultValue.trim() || attribute.nullable)) {
        add(`${label}: incremento automático exige tipo inteiro, NOT NULL e ausência de DEFAULT.`, here);
      }
      if (hasLength(attribute.type) && attribute.length !== undefined && (attribute.length < 1 || attribute.length > 10485760)) {
        add(`${label}: comprimento entre 1 e 10.485.760.`, here);
      }
      if (hasPrecision(attribute.type) &&
        ((attribute.precision !== undefined && (attribute.precision < 1 || attribute.precision > 1000)) ||
        (attribute.scale !== undefined && (attribute.precision === undefined || attribute.scale > attribute.precision)))) {
        add(`${label}: precisão entre 1 e 1000 e escala entre 0 e a precisão.`, here);
      }
      if (attribute.type === 'JSON' && (attribute.unique || attribute.primaryKey)) {
        add(`${label}: o tipo JSON do PostgreSQL não admite PK ou UNIQUE.`, here);
      }
    }
    for (const constraint of table.uniqueConstraints) {
      checkName(constraint.name, names, `Restrição em ${table.name}`, location);
      checkName(constraint.name, indexes, 'Nome de índice no esquema', location);
      if (!constraint.attributeIds.length || new Set(constraint.attributeIds).size !== constraint.attributeIds.length ||
        constraint.attributeIds.some((id) => !attributes.has(id) || table.attributes.some((column) => column.id === id && column.type === 'JSON'))) {
        add(`${constraint.name}: use atributos distintos, existentes e indexáveis.`, location);
      }
    }
  }
  for (const relationship of diagram.relationships) {
    const { sourceTableId, targetTableId, pairs } = relationship;
    const here = { relationshipId: relationship.id };
    const source = tables.get(sourceTableId);
    const target = tables.get(targetTableId);
    if (!source || !target) {
      add(`${relationship.name}: referência a tabela inexistente.`, here);
      continue;
    }
    const byName = constraintNames.get(sourceTableId) ?? new Set<string>();
    checkName(relationship.name, byName, `Restrição em ${source.name}`, here);
    checkMapping(relationship);
    function checkMapping(relation: Relationship) {
      if (!source || !target) return;
      const sourceIds = pairs.map((pair) => pair.sourceAttributeId);
      const targetIds = pairs.map((pair) => pair.targetAttributeId);
      const sourceById = new Map(source.attributes.map((attribute) => [attribute.id, attribute]));
      const targetById = new Map(target.attributes.map((attribute) => [attribute.id, attribute]));
      if (!pairs.length || new Set(sourceIds).size !== pairs.length || new Set(targetIds).size !== pairs.length) {
        add(`${relation.name}: use pares de atributos distintos na chave estrangeira.`, here);
      }
      for (const pair of pairs) {
        const left = sourceById.get(pair.sourceAttributeId);
        const right = targetById.get(pair.targetAttributeId);
        if (!left || !right) add(`${relation.name}: referência a atributo inexistente.`, here);
        else if (!sameType(left, right)) add(`${relation.name}: tipos incompatíveis em ${left.name} e ${right.name}.`, here);
      }
      if (!isCandidate(target, targetIds)) add(`${relation.name}: o destino precisa ser uma PK ou chave candidata completa.`, here);
      const columns = sourceIds.map((id) => sourceById.get(id)).filter((column) => column !== undefined);
      if (columns.length !== sourceIds.length) return;
      const nullable = columns.some((column) => column.nullable);
      if (relation.targetCardinality !== (nullable ? '0..1' : '1')) {
        add(`${relation.name}: a cardinalidade referenciada diverge da nulabilidade da FK.`, here);
      }
      const single = relation.sourceCardinality === '1' || relation.sourceCardinality === '0..1';
      if (single !== isUniqueTuple(source, sourceIds)) add(`${relation.name}: a cardinalidade de origem diverge da unicidade da FK.`, here);
      for (const [event, action] of [['DELETE', relation.onDelete], ['UPDATE', relation.onUpdate]] as const) {
        if (action === 'SET NULL' && columns.some((column) => !column.nullable || column.primaryKey)) {
          add(`${relation.name}: ON ${event} SET NULL exige FK inteiramente anulável.`, here);
        }
        if (action === 'SET DEFAULT' && columns.some((column) => !column.defaultValue.trim())) {
          add(`${relation.name}: ON ${event} SET DEFAULT exige um DEFAULT em cada coluna da FK.`, here);
        }
      }
    }
  }
  return issues;
}
