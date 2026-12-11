import { useState } from 'react';
import { ArrowDown, ArrowUp, Link2, Pencil, Plus, Settings2, Table2, Trash2 } from 'lucide-react';
import { CommitField, IconButton } from '../../components/ui/controls';
import { displayType } from '../../features/attributes/attributes';
import type { Attribute, Diagram, Relationship, Table, UniqueConstraint } from '../../types/model';
import type { Selection } from '../selection';

interface Props {
  diagram: Diagram;
  selection: Selection;
  onTableChange: (tableId: string, patch: Partial<Table>) => void;
  onAttribute: (tableId: string, attributeId?: string) => void;
  onRemoveAttribute: (tableId: string, attribute: Attribute) => void;
  onReorder: (tableId: string, index: number, offset: number) => void;
  onConstraint: (tableId: string, constraint?: UniqueConstraint) => void;
  onRemoveConstraint: (tableId: string, constraint: UniqueConstraint) => void;
  onSelectRelationship: (id: string) => void;
  onEditRelationship: (id: string) => void;
  onDeleteRelationship: (id: string) => void;
  onSelectTable: (id: string) => void;
}

function RelationshipProperties({ relationship, diagram, onSelectTable, onEditRelationship, onDeleteRelationship }: {
  relationship: Relationship; diagram: Diagram;
  onSelectTable: Props['onSelectTable']; onEditRelationship: Props['onEditRelationship']; onDeleteRelationship: Props['onDeleteRelationship'];
}) {
  const source = diagram.tables.find(({ id }) => id === relationship.sourceTableId);
  const target = diagram.tables.find(({ id }) => id === relationship.targetTableId);
  return <div className="inspector-content">
    <div className="inspector-entity">
      <span className="entity-icon"><Link2 size={18} /></span>
      <div><h3>{relationship.name}</h3><small>Relacionamento</small></div>
    </div>
    <div className="inspector-section relationship-detail">
      <dl>
        <div><dt>Origem</dt><dd>{source ? <button className="text-button" onClick={() => onSelectTable(source.id)}>{source.name}</button> : 'Indisponível'}</dd></div>
        <div><dt>Referência</dt><dd>{target ? <button className="text-button" onClick={() => onSelectTable(target.id)}>{target.name}</button> : 'Indisponível'}</dd></div>
        <div><dt>Cardinalidades</dt><dd>{relationship.sourceCardinality} → {relationship.targetCardinality}</dd></div>
        {relationship.pairs.map((pair, index) => <div key={index}>
          <dt>Par {index + 1}</dt><dd>{source?.attributes.find(({ id }) => id === pair.sourceAttributeId)?.name ?? 'Indisponível'}
          {' → '}{target?.attributes.find(({ id }) => id === pair.targetAttributeId)?.name ?? 'Indisponível'}</dd>
        </div>)}
        <div><dt>ON DELETE</dt><dd>{relationship.onDelete}</dd></div>
        <div><dt>ON UPDATE</dt><dd>{relationship.onUpdate}</dd></div>
      </dl>
      <button className="button button-primary" onClick={() => onEditRelationship(relationship.id)}><Pencil size={14} /> Editar relacionamento</button>
      <button className="button button-quiet text-danger" onClick={() => onDeleteRelationship(relationship.id)}><Trash2 size={14} /> Excluir relacionamento</button>
    </div>
  </div>;
}

function TableProperties({ table, ...props }: Props & { table: Table }) {
  const [tab, setTab] = useState<'properties' | 'relationships'>('properties');
  const related = props.diagram.relationships.filter((item) => item.sourceTableId === table.id || item.targetTableId === table.id);
  return <>
    <div className="inspector-tabs" aria-label="Seções da tabela">
      <button type="button" aria-pressed={tab === 'properties'} onClick={() => setTab('properties')}>Propriedades</button>
      <button type="button" aria-pressed={tab === 'relationships'} onClick={() => setTab('relationships')}>Relações <span>{related.length}</span></button>
    </div>
    <div className="inspector-content">
      <div className="inspector-entity">
        <span className="entity-icon"><Table2 size={19} /></span><div><h3>{table.name}</h3><small>Tabela</small></div>
      </div>
      {tab === 'properties' ? <>
        <section className="inspector-section entity-fields">
          <CommitField label="Nome da tabela" value={table.name} onCommit={(name) => props.onTableChange(table.id, { name: name.trim() })} />
          <CommitField label="Descrição" value={table.description} onCommit={(description) => props.onTableChange(table.id, { description })} multiline />
        </section>
        <section className="inspector-section">
          <div className="section-heading"><h3>Atributos <span>{table.attributes.length}</span></h3>
            <IconButton label="Adicionar atributo" onClick={() => props.onAttribute(table.id)}><Plus size={17} /></IconButton>
          </div>
          {!table.attributes.length && <p className="panel-note">Adicione o primeiro atributo.</p>}
          <ul className="inspector-list">
            {table.attributes.map((attribute, index) => <li key={attribute.id} className={props.selection.attribute === attribute.id ? 'inspector-active' : ''}>
              <button type="button" className="inspector-item-label" aria-label={`Editar atributo ${attribute.name}`}
                onClick={() => props.onAttribute(table.id, attribute.id)}>
                <span>{attribute.name}</span><small>{displayType(attribute)}</small>
              </button>
              <div className="inspector-item-actions">
                <IconButton label={`Mover ${attribute.name} para cima`} disabled={index === 0}
                  onClick={() => props.onReorder(table.id, index, -1)}><ArrowUp size={12} /></IconButton>
                <IconButton label={`Mover ${attribute.name} para baixo`} disabled={index === table.attributes.length - 1}
                  onClick={() => props.onReorder(table.id, index, 1)}><ArrowDown size={12} /></IconButton>
                <IconButton label={`Remover atributo ${attribute.name}`} onClick={() => props.onRemoveAttribute(table.id, attribute)}><Trash2 size={12} /></IconButton>
              </div>
            </li>)}
          </ul>
        </section>
        <section className="inspector-section">
          <div className="section-heading"><h3>Restrições UNIQUE</h3>
            <IconButton label="Nova restrição UNIQUE" onClick={() => props.onConstraint(table.id)}><Plus size={17} /></IconButton>
          </div>
          {!table.uniqueConstraints.length && <p className="panel-note">Nenhuma restrição adicional.</p>}
          <ul className="inspector-list">
            {table.uniqueConstraints.map((constraint) => <li key={constraint.id}>
              <button className="inspector-item-label" type="button" onClick={() => props.onConstraint(table.id, constraint)}>{constraint.name}</button>
              <IconButton label={`Remover restrição ${constraint.name}`} onClick={() => props.onRemoveConstraint(table.id, constraint)}><Trash2 size={13} /></IconButton>
            </li>)}
          </ul>
        </section>
      </> : <section className="inspector-section">
        {!related.length && <p className="panel-note">Nenhum relacionamento nesta tabela.</p>}
        <ul className="inspector-list">
          {related.map((relation) => <li key={relation.id}>
            <button className="relationship-item" onClick={() => props.onSelectRelationship(relation.id)}><Link2 size={16} />
              <span>{relation.name}</span><small>{relation.sourceCardinality} → {relation.targetCardinality}</small>
            </button>
          </li>)}
        </ul>
      </section>}
    </div>
  </>;
}

export function Inspector(props: Props) {
  const { diagram, selection } = props;
  const count = selection.tables.length + selection.relationships.length;
  const table = count === 1 ? diagram.tables.find(({ id }) => id === selection.tables[0]) : undefined;
  const relation = count === 1 ? diagram.relationships.find(({ id }) => id === selection.relationships[0]) : undefined;
  return <aside className="inspector" aria-label="Inspetor">
    <header className="panel-header"><span className="panel-icon"><Settings2 size={17} /></span><h2>Inspetor</h2></header>
    {table && <TableProperties key={table.id} table={table} {...props} />}
    {relation && <RelationshipProperties relationship={relation} {...props} />}
    {!table && !relation && <div className="inspector-empty">
      <span className="entity-icon"><Settings2 size={19} /></span>
      <h3>{count > 1 ? `${count} elementos selecionados` : 'Sem seleção'}</h3>
      <p>Selecione uma tabela ou relação para ver suas propriedades.</p>
    </div>}
  </aside>;
}
