import { describe, expect, it } from 'vitest';
import { newAttribute } from '../features/attributes/attributes';
import { copySelection, newDiagram, pasteSelection } from '../features/diagrams/diagrams';
import { exampleDiagram } from '../features/diagrams/example';
import { renderSvg } from '../features/export/visual';
import { createAssociation, isCandidate, makeRelationship } from '../features/relationships/relationships';
import { removeEntities } from '../features/tables/tables';
import { nextId } from '../types/model';
import type { Attribute, Table } from '../types/model';
import { importDiagram, serializeDiagram } from './persistence/local';
import { postgres } from './sql/postgres';
import { validateDiagram } from './validation/validate';

const primary = (name: string) => newAttribute(name, { primaryKey: true, nullable: false });
const entity = (name: string, attributes: Attribute[]): Table => ({
  id: nextId(), name, attributes, description: '', position: { x: 4, y: 12 }, collapsed: false, uniqueConstraints: [],
});
const messages = (diagram: ReturnType<typeof newDiagram>) => validateDiagram(diagram).map(({ message }) => message).join('\n');

describe('validação do modelo', () => {
  it('aceita o projeto de exemplo e localiza nomes duplicados e tabelas sem PK', () => {
    const example = exampleDiagram();
    expect(validateDiagram(example)).toEqual([]);
    const table = entity(example.tables[0].name.toUpperCase(), [newAttribute('codigo'), newAttribute('CODIGO')]);
    const diagram = { ...example, tables: [...example.tables, table] };
    expect(validateDiagram(diagram)).toEqual(expect.arrayContaining([
      expect.objectContaining({ severity: 'error', tableId: table.id, message: expect.stringContaining('Tabela: nome duplicado') }),
      expect.objectContaining({ severity: 'error', tableId: table.id, attributeId: table.attributes[1].id }),
      expect.objectContaining({ severity: 'warning', tableId: table.id, message: expect.stringContaining('sem chave primária') }),
    ]));
  });

  it('aponta referência quebrada e uma declaração de FK sem relacionamento', () => {
    const source = entity('origem', [newAttribute('codigo', { foreignKey: true })]);
    const target = entity('destino', [primary('codigo')]);
    const diagram = { ...newDiagram(), tables: [source, target] };
    const relation = makeRelationship(diagram, source, target, [{
      sourceAttributeId: 'ausente', targetAttributeId: target.attributes[0].id,
    }]);
    expect(messages({ ...diagram, relationships: [relation] })).toMatch(/referência a atributo inexistente/);
    expect(messages(diagram)).toMatch(/associe a chave estrangeira/);
    expect(messages({ ...diagram, tables: [source], relationships: [relation] })).toMatch(/tabela inexistente/);
  });

  it('valida tipos, candidatos, unicidade, nulabilidade e ações de integridade', () => {
    const source = entity('origem', [newAttribute('id_destino', { type: 'BIGINT', nullable: false })]);
    const target = entity('destino', [primary('id'), newAttribute('outro')]);
    const diagram = { ...newDiagram(), tables: [source, target] };
    const relation = makeRelationship(diagram, source, target, [{
      sourceAttributeId: source.attributes[0].id, targetAttributeId: target.attributes[1].id,
    }]);
    const report = messages({ ...diagram, relationships: [{
      ...relation, sourceCardinality: '0..1', targetCardinality: '0..1', onDelete: 'SET NULL', onUpdate: 'SET DEFAULT',
    }] });
    for (const reason of ['tipos incompatíveis', 'chave candidata completa', 'nulabilidade', 'unicidade', 'SET NULL', 'SET DEFAULT']) {
      expect(report).toContain(reason);
    }
  });

  it('valida chaves compostas e configuração de colunas', () => {
    const table = entity('tabela', [
      newAttribute('id', { primaryKey: true }),
      newAttribute('valor', { type: 'DECIMAL', precision: 3, scale: 4 }),
      newAttribute('codigo', { type: 'VARCHAR', length: 0, autoIncrement: true }),
    ]);
    table.uniqueConstraints = [{ id: nextId(), name: 'uq_tabela', attributeIds: [table.attributes[0].id, table.attributes[0].id] }];
    const report = messages({ ...newDiagram(), tables: [table] });
    for (const reason of ['NOT NULL', 'precisão', 'comprimento', 'incremento automático', 'atributos distintos']) expect(report).toContain(reason);
    expect(isCandidate(table, [table.attributes[0].id, table.attributes[0].id])).toBe(false);
  });
});

describe('relacionamentos e edição', () => {
  it('suporta referência à própria tabela e relações paralelas', () => {
    const parent = newAttribute('pai_id');
    const peer = newAttribute('par_id', { unique: true });
    const table = entity('pessoa', [primary('id'), parent, peer]);
    const diagram = { ...newDiagram(), tables: [table] };
    const first = makeRelationship(diagram, table, table, [{ sourceAttributeId: parent.id, targetAttributeId: table.attributes[0].id }]);
    const second = makeRelationship({ ...diagram, relationships: [first] }, table, table, [{
      sourceAttributeId: peer.id, targetAttributeId: table.attributes[0].id,
    }]);
    expect(first.sourceCardinality).toBe('0..N');
    expect(second.sourceCardinality).toBe('0..1');
    expect(second.targetCardinality).toBe('0..1');
    expect(second.name).not.toBe(first.name);
    expect(validateDiagram({ ...diagram, relationships: [first, second] })).toEqual([]);
  });

  it('cria uma associação com FKs compostas e mantém os tipos', () => {
    const left = entity('servico', [primary('id'), primary('versao')]);
    const right = entity('contrato', [newAttribute('id', { type: 'UUID', primaryKey: true, nullable: false })]);
    const diagram = { ...newDiagram(), tables: [left, right] };
    const { table, relationships } = createAssociation(diagram, left, right);
    expect(table.attributes.map(({ type }) => type)).toEqual(['INTEGER', 'INTEGER', 'UUID']);
    expect(table.attributes.every(({ primaryKey, nullable }) => primaryKey && !nullable)).toBe(true);
    expect(relationships.map(({ pairs }) => pairs.length)).toEqual([2, 1]);
    expect(validateDiagram({ ...diagram, tables: [...diagram.tables, table], relationships })).toEqual([]);
    expect(() => createAssociation(diagram, left, entity('vazio', []))).toThrow('chave primária');
  });

  it('remapeia referências e chaves ao copiar e remove relações ao excluir tabelas', () => {
    const diagram = exampleDiagram();
    const selection = diagram.tables.map(({ id }) => id);
    const copied = pasteSelection(diagram, copySelection(diagram, selection, []), { x: 32, y: 32 });
    expect(copied.tables).toHaveLength(4);
    expect(copied.relationships).toHaveLength(3);
    expect(copied.tables[0].id).not.toBe(selection[0]);
    const pasted = { ...diagram, tables: [...diagram.tables, ...copied.tables], relationships: [...diagram.relationships, ...copied.relationships] };
    expect(validateDiagram(pasted)).toEqual([]);
    const deleted = removeEntities(pasted, [copied.tables[0].id], []);
    expect(deleted.relationships.every(({ sourceTableId, targetTableId }) =>
      sourceTableId !== copied.tables[0].id && targetTableId !== copied.tables[0].id)).toBe(true);
  });
});

describe('exportação', () => {
  it('gera DDL com identificadores escapados, valores padrão e FKs após CREATE TABLE', () => {
    const example = exampleDiagram();
    example.tables[0].name = 'pedidos "novos"';
    example.tables[0].description = "d'água";
    example.relationships[0].onDelete = 'CASCADE';
    example.relationships[0].onUpdate = 'RESTRICT';
    const ddl = postgres.generate(example);
    expect(ddl).toContain('CREATE TABLE "pedidos ""novos"""');
    expect(ddl).toContain("IS 'd''água';");
    expect(ddl).toContain('GENERATED BY DEFAULT AS IDENTITY');
    expect(ddl).toContain("VARCHAR(24) NOT NULL DEFAULT 'pendente'");
    expect(ddl).toContain('DECIMAL(10,2) NOT NULL');
    expect(ddl).toContain('PRIMARY KEY ("pedido_id", "produto_id")');
    expect(ddl).toContain('ON DELETE CASCADE ON UPDATE RESTRICT');
    expect(ddl.indexOf('ALTER TABLE')).toBeGreaterThan(ddl.lastIndexOf('CREATE TABLE'));
  });

  it('gera UNIQUE composta, BYTEA e referência composta, com ciclos suportados pelo ALTER TABLE', () => {
    const reference = entity('ref', [primary('id'), newAttribute('codigo', { nullable: false })]);
    reference.uniqueConstraints = [{ id: nextId(), name: 'uq_ref_codigo', attributeIds: reference.attributes.map(({ id }) => id) }];
    const source = entity('origem', [primary('id'), newAttribute('codigo', { nullable: false }), newAttribute('arquivo', { type: 'BINARY' })]);
    const diagram = { ...newDiagram(), tables: [reference, source] };
    const pairs = source.attributes.slice(0, 2).map(({ id }, index) => ({
      sourceAttributeId: id, targetAttributeId: reference.attributes[index].id,
    }));
    const relationship = makeRelationship(diagram, source, reference, pairs);
    const reverse = makeRelationship(diagram, reference, source, [{
      sourceAttributeId: reference.attributes[0].id, targetAttributeId: source.attributes[0].id,
    }]);
    const ddl = postgres.generate({ ...diagram, relationships: [relationship, reverse] });
    expect(ddl).toContain('CONSTRAINT "uq_ref_codigo" UNIQUE ("id", "codigo")');
    expect(ddl).toContain('"arquivo" BYTEA');
    expect(ddl).toContain('FOREIGN KEY ("id", "codigo")');
    expect(ddl).toContain('REFERENCES "ref" ("id", "codigo")');
    expect(ddl).toContain('REFERENCES "origem" ("id")');
  });

  it('bloqueia DDL na presença de erro estrutural', () => {
    const example = exampleDiagram();
    example.relationships[0].targetTableId = 'inexistente';
    expect(() => postgres.generate(example)).toThrow('Corrija os erros do modelo');
  });

  it('faz round-trip de JSON e rejeita estruturas incompatíveis ou IDs repetidos', () => {
    const example = exampleDiagram();
    expect(importDiagram(serializeDiagram(example))).toEqual(example);
    expect(() => importDiagram('{"version":2}')).toThrow('versão 1');
    expect(() => importDiagram('[')).toThrow('JSON válido');
    example.tables.push(example.tables[0]);
    expect(() => importDiagram(serializeDiagram(example))).toThrow('diagrama');
  });

  it('preserva o conteúdo visual e escapa o texto do SVG', () => {
    const example = exampleDiagram();
    example.name = 'Loja < & >';
    const { svg, width, height } = renderSvg(example, 'dark');
    expect(svg).toContain('<title>Loja &lt; &amp; &gt;</title>');
    expect(svg).toContain('0..N');
    expect(svg).toContain('itens_pedido');
    expect(width).toBeGreaterThan(700);
    expect(height).toBeGreaterThan(440);
  });
});
