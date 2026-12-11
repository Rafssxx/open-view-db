import { z } from 'zod/mini';

export const dataTypes = [
  'INTEGER', 'BIGINT', 'SMALLINT', 'DECIMAL', 'NUMERIC', 'FLOAT', 'DOUBLE PRECISION',
  'BOOLEAN', 'CHAR', 'VARCHAR', 'TEXT', 'DATE', 'TIME', 'TIMESTAMP', 'UUID', 'JSON', 'BINARY',
] as const;
export const referentialActions = ['NO ACTION', 'CASCADE', 'RESTRICT', 'SET NULL', 'SET DEFAULT'] as const;
export const cardinalities = ['1', '0..1', '0..N', '1..N'] as const;

const id = z.string().check(z.minLength(1));
const optionalInteger = z.optional(z.int().check(z.gte(0)));
export const pointSchema = z.object({ x: z.number(), y: z.number() });
export const attributeSchema = z.object({
  id, name: z.string(), type: z.enum(dataTypes),
  length: optionalInteger, precision: optionalInteger, scale: optionalInteger,
  primaryKey: z.boolean(), foreignKey: z.boolean(), nullable: z.boolean(),
  unique: z.boolean(), defaultValue: z.string(), autoIncrement: z.boolean(), description: z.string(),
});
export const constraintSchema = z.object({ id, name: z.string(), attributeIds: z.array(id) });
export const tableSchema = z.object({
  id, name: z.string(), description: z.string(), position: pointSchema,
  collapsed: z.boolean(), attributes: z.array(attributeSchema), uniqueConstraints: z.array(constraintSchema),
});
export const relationshipSchema = z.object({
  id, name: z.string(), sourceTableId: id, targetTableId: id,
  pairs: z.array(z.object({ sourceAttributeId: id, targetAttributeId: id })).check(z.minLength(1)),
  sourceCardinality: z.enum(cardinalities), targetCardinality: z.enum(['1', '0..1']),
  onDelete: z.enum(referentialActions), onUpdate: z.enum(referentialActions),
});
export const diagramSchema = z.object({
  id, name: z.string(), tables: z.array(tableSchema), relationships: z.array(relationshipSchema),
});
export const workspaceSchema = z.object({
  version: z.literal(1), diagrams: z.array(diagramSchema).check(z.minLength(1)), activeId: id,
  theme: z.enum(['light', 'dark']), snap: z.boolean(), grid: z.boolean(),
});
export const interchangeSchema = z.object({
  format: z.literal('open-view-database'), version: z.literal(1), diagram: diagramSchema,
});

export type Attribute = z.infer<typeof attributeSchema>;
export type DataType = Attribute['type'];
export type Table = z.infer<typeof tableSchema>;
export type UniqueConstraint = z.infer<typeof constraintSchema>;
export type Relationship = z.infer<typeof relationshipSchema>;
export type Pair = Relationship['pairs'][number];
export type Cardinality = Relationship['sourceCardinality'];
export type ReferentialAction = Relationship['onDelete'];
export type Diagram = z.infer<typeof diagramSchema>;
export type Point = z.infer<typeof pointSchema>;
export type Workspace = z.infer<typeof workspaceSchema>;

export function nextId(): string {
  if (globalThis.crypto.randomUUID) return globalThis.crypto.randomUUID();
  return Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
