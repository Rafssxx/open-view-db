import { newAttribute } from '../attributes/attributes';
import { makeRelationship } from '../relationships/relationships';
import { newDiagram } from './diagrams';
import type { Attribute, Table } from '../../types/model';
import { nextId } from '../../types/model';

export function exampleDiagram() {
  const column = (name: string, options: Partial<Attribute> = {}) => newAttribute(name, { nullable: false, ...options });
  const id = () => column('id', { primaryKey: true, autoIncrement: true });
  const table = (name: string, x: number, y: number, description: string, attributes: Attribute[]): Table => ({
    id: nextId(), name, position: { x, y }, description, attributes, collapsed: false, uniqueConstraints: [],
  });
  const pedidos = table('pedidos', 25, 20, 'Pedidos realizados pelos clientes.', [
    id(), column('cliente_id'), column('status', { type: 'VARCHAR', length: 24, defaultValue: "'pendente'" }),
    column('criado_em', { type: 'TIMESTAMP', defaultValue: 'CURRENT_TIMESTAMP' }),
  ]);
  const clientes = table('clientes', 450, 20, 'Cadastro de clientes da loja.', [
    id(), column('nome', { type: 'VARCHAR', length: 120 }),
    column('email', { type: 'VARCHAR', length: 160, unique: true }), column('criado_em', { type: 'TIMESTAMP' }),
  ]);
  const itens = table('itens_pedido', 25, 292, 'Itens e quantidades de cada pedido.', [
    column('pedido_id', { primaryKey: true }), column('produto_id', { primaryKey: true }),
    column('quantidade', { defaultValue: '1' }), column('preco_unitario', { type: 'DECIMAL', precision: 10, scale: 2 }),
  ]);
  const produtos = table('produtos', 450, 292, 'Produtos disponíveis no catálogo.', [
    id(), column('nome', { type: 'VARCHAR', length: 120 }), column('preco', { type: 'DECIMAL', precision: 10, scale: 2 }),
    column('ativo', { type: 'BOOLEAN', defaultValue: 'TRUE' }),
  ]);
  const diagram = { ...newDiagram('Loja virtual · Exemplo'), tables: [pedidos, clientes, itens, produtos] };
  const link = (source: Table, sourceIndex: number, target: Table) => makeRelationship(diagram, source, target, [{
    sourceAttributeId: source.attributes[sourceIndex].id, targetAttributeId: target.attributes[0].id,
  }]);
  diagram.relationships = [link(pedidos, 1, clientes), link(itens, 0, pedidos), link(itens, 1, produtos)];
  return diagram;
}
