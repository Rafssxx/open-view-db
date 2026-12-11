import { memo, useLayoutEffect } from 'react';
import { Handle, Position, useUpdateNodeInternals } from '@xyflow/react';
import type { Node, NodeProps } from '@xyflow/react';
import { ChevronDown, ChevronRight, Plus, Table2 } from 'lucide-react';
import { IconButton } from '../../components/ui/controls';
import { displayType } from '../../features/attributes/attributes';
import type { Table } from '../../types/model';
import { collapsedPort, portId } from '../canvas/geometry';

export type TableFlowNode = Node<{
  table: Table;
  foreign?: Set<string>;
  activeAttribute?: string;
  toggle: (id: string) => void;
  editAttribute: (tableId: string, attributeId?: string) => void;
}, 'table'>;

function Ports({ column, active = false, interactive = true, hidden = false }: {
  column: string; active?: boolean; interactive?: boolean; hidden?: boolean;
}) {
  return <>
    <Handle className={`table-port ${active ? 'table-port-linked' : ''} ${hidden ? 'table-port-hidden' : ''}`} type="target" position={Position.Left}
      id={portId(column, 'left')} isConnectable={interactive} isConnectableStart={false} />
    <Handle className="table-port table-port-hidden" type="source" position={Position.Left}
      id={portId(column, 'left')} isConnectable={false} />
    <Handle className={`table-port ${active ? 'table-port-linked' : ''} ${hidden ? 'table-port-hidden' : ''}`} type="source" position={Position.Right}
      id={portId(column, 'right')} isConnectable={interactive} />
    <Handle className="table-port table-port-hidden" type="target" position={Position.Right}
      id={portId(column, 'right')} isConnectable={false} />
  </>;
}

export const TableNode = memo(function TableNode({ id, data, selected }: NodeProps<TableFlowNode>) {
  const { table, foreign, toggle, editAttribute, activeAttribute } = data;
  const update = useUpdateNodeInternals();
  const columnOrder = table.attributes.map(({ id }) => id).join(',');
  useLayoutEffect(() => { update(id); }, [id, update, table.collapsed, columnOrder]);

  return <article className={`table-node ${selected ? 'table-node-selected' : ''}`}>
    <header className="table-node-header">
      <span className="table-node-symbol"><Table2 size={16} /></span>
      <strong title={table.name}>{table.name}</strong>
      {table.collapsed && <span className="table-node-count">{table.attributes.length}</span>}
      <IconButton className="nodrag nopan" label={table.collapsed ? 'Expandir atributos' : 'Recolher atributos'}
        onClick={(event) => { event.stopPropagation(); toggle(id); }}>
        {table.collapsed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
      </IconButton>
      <Ports column={collapsedPort} interactive={false} hidden={!table.collapsed && table.attributes.length > 0} />
    </header>
    {!table.collapsed && <>
      {table.attributes.map((attribute) => {
        const fk = foreign?.has(attribute.id) || attribute.foreignKey;
        return <div className={`table-row ${activeAttribute === attribute.id ? 'table-row-active' : ''}`} key={attribute.id}>
          <button className="table-row-content nodrag nopan" type="button" title={`${attribute.name} · ${displayType(attribute)}`}
            onClick={(event) => { event.stopPropagation(); editAttribute(id, attribute.id); }}>
            <span className="column-keys">{attribute.primaryKey && <span className="key pk">PK</span>}
              {fk && <span className="key fk">FK</span>}</span>
            <span className="column-name">{attribute.name}</span>
            <span className="column-type">{displayType(attribute)}</span>
            <span className="column-flags">{attribute.unique && <abbr title="Único">UQ</abbr>}
              {!attribute.nullable && <abbr title="Não nulo">NN</abbr>}</span>
          </button>
          <Ports column={attribute.id} active={fk} />
        </div>;
      })}
      {!table.attributes.length && <div className="table-row table-row-placeholder">Nenhum atributo</div>}
      <button type="button" className="table-node-add nodrag nopan" onClick={(event) => {
        event.stopPropagation();
        editAttribute(id);
      }}><Plus size={14} /> Adicionar atributo</button>
    </>}
  </article>;
});
