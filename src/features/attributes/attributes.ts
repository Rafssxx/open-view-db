import { nextId } from '../../types/model';
import type { Attribute, DataType } from '../../types/model';

export const hasLength = (type: DataType) => type === 'CHAR' || type === 'VARCHAR';
export const hasPrecision = (type: DataType) => type === 'DECIMAL' || type === 'NUMERIC';
export const supportsIdentity = (type: DataType) => ['SMALLINT', 'INTEGER', 'BIGINT'].includes(type);
export const optionalNumber = (value: string) => value === '' ? undefined : Number(value);

export function newAttribute(name: string, changes: Partial<Attribute> = {}): Attribute {
  return {
    id: nextId(), name, type: 'INTEGER', primaryKey: false, foreignKey: false,
    nullable: true, unique: false, autoIncrement: false, defaultValue: '', description: '', ...changes,
  };
}

export function displayType(attribute: Attribute): string {
  if (hasLength(attribute.type) && attribute.length !== undefined) return `${attribute.type}(${attribute.length})`;
  if (hasPrecision(attribute.type) && attribute.precision !== undefined) {
    return `${attribute.type}(${attribute.precision},${attribute.scale ?? 0})`;
  }
  return attribute.type;
}
