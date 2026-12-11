import { useState } from 'react';
import { ArrowRight, Plus, Trash2 } from 'lucide-react';
import { Field, IconButton, Modal } from '../../components/ui/controls';
import { cardinalities, referentialActions } from '../../types/model';
import type { Cardinality, Diagram, Pair, ReferentialAction, Relationship, Table } from '../../types/model';
import { createAssociation, firstPair, isUniqueTuple, makeRelationship } from './relationships';
import type { RelationshipDraft } from './relationships';

interface Props {
  diagram: Diagram;
  initial: RelationshipDraft;
  onClose: () => void;
  onSave: (relationship: Relationship) => void;
  onAssociate: (association: ReturnType<typeof createAssociation>) => void;
}

export default function RelationshipEditor({ diagram, initial, onClose, onSave, onAssociate }: Props) {
  const [draft, setDraft] = useState(initial.relationship);
  const [association, setAssociation] = useState(initial.association ?? false);
  const [associationName, setAssociationName] = useState('');
  const source = diagram.tables.find(({ id }) => id === draft.sourceTableId);
  const target = diagram.tables.find(({ id }) => id === draft.targetTableId);
  const change = (patch: Partial<Relationship>) => setDraft((current) => ({ ...current, ...patch }));
  function applyPairs(table: Table | undefined, pairs: Pair[], patch: Partial<Relationship> = {}) {
    const ids = pairs.map((pair) => pair.sourceAttributeId);
    change({
      pairs,
      ...(initial.isNew && table ? {
        sourceCardinality: isUniqueTuple(table, ids) ? '0..1' : '0..N',
        targetCardinality: table.attributes.some((attribute) => ids.includes(attribute.id) && attribute.nullable) ? '0..1' : '1',
      } as const : {}),
      ...patch,
    });
  }
  function switchTable(side: 'source' | 'target', id: string) {
    const selected = diagram.tables.find((table) => table.id === id);
    const newSource = side === 'source' ? selected : source;
    const newTarget = side === 'target' ? selected : target;
    const pairs = [firstPair(newSource, newTarget)];
    const name = newSource && newTarget && initial.isNew ? makeRelationship(diagram, newSource, newTarget, pairs).name : draft.name;
    applyPairs(newSource, pairs, { [side === 'source' ? 'sourceTableId' : 'targetTableId']: id, name });
  }
  function submit() {
    if (!source || !target) throw new Error('Selecione as tabelas de origem e de destino.');
    if (association) {
      onAssociate(createAssociation(diagram, source, target, associationName));
      return;
    }
    if (!draft.name.trim()) throw new Error('Informe o nome da restrição.');
    if (draft.pairs.some((pair) => !source.attributes.some(({ id }) => id === pair.sourceAttributeId) ||
      !target.attributes.some(({ id }) => id === pair.targetAttributeId))) {
      throw new Error('Selecione um atributo de cada tabela em todos os pares.');
    }
    onSave({ ...draft, name: draft.name.trim() });
  }

  return <Modal title={initial.isNew ? 'Novo relacionamento' : 'Editar relacionamento'} onClose={onClose} onSubmit={submit}
    submit={association ? 'Criar tabela associativa' : 'Salvar relacionamento'} wide>
    {initial.isNew && <Field label="Implementação">
      <select value={association ? 'association' : 'direct'} onChange={(event) => setAssociation(event.target.value === 'association')}>
        <option value="direct">Chave estrangeira direta (1:1 ou 1:N)</option>
        <option value="association">Muitos para muitos (N:M)</option>
      </select>
    </Field>}
    <div className="fields-two">
      <Field label={association ? 'Primeira tabela' : 'Tabela de origem (FK)'}>
        <select value={source?.id ?? ''} onChange={(event) => switchTable('source', event.target.value)}>
          {!source && <option value="">Selecione uma tabela</option>}
          {diagram.tables.map((table) => <option key={table.id} value={table.id}>{table.name}</option>)}
        </select>
      </Field>
      <Field label={association ? 'Segunda tabela' : 'Tabela referenciada'}>
        <select value={target?.id ?? ''} onChange={(event) => switchTable('target', event.target.value)}>
          {!target && <option value="">Selecione uma tabela</option>}
          {diagram.tables.map((table) => <option key={table.id} value={table.id}>{table.name}</option>)}
        </select>
      </Field>
    </div>
    {association ? <>
      <Field label="Nome da tabela associativa"><input value={associationName} placeholder="Gerado automaticamente"
        onChange={(event) => setAssociationName(event.target.value)} /></Field>
      <p className="field-help">As chaves primárias das duas tabelas formam a chave primária composta da tabela associativa.</p>
    </> : <>
      <Field label="Nome da restrição"><input autoFocus required value={draft.name} onChange={(event) => change({ name: event.target.value })} /></Field>
      <fieldset className="mapping-fields">
        <legend>Pares de atributos</legend>
        {draft.pairs.map((pair, index) => <div className="mapping-row" key={index}>
          <select aria-label={`Atributo de origem ${index + 1}`} value={pair.sourceAttributeId}
            onChange={(event) => applyPairs(source, draft.pairs.map((item, i) => i === index ? { ...item, sourceAttributeId: event.target.value } : item))}>
            <option value="">Selecione</option>
            {source?.attributes.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
          </select>
          <ArrowRight size={14} aria-hidden="true" />
          <select aria-label={`Atributo referenciado ${index + 1}`} value={pair.targetAttributeId}
            onChange={(event) => applyPairs(source, draft.pairs.map((item, i) => i === index ? { ...item, targetAttributeId: event.target.value } : item))}>
            <option value="">Selecione</option>
            {target?.attributes.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
          </select>
          <IconButton label={`Remover par ${index + 1}`} disabled={draft.pairs.length === 1}
            onClick={() => applyPairs(source, draft.pairs.filter((_, i) => i !== index))}><Trash2 size={15} /></IconButton>
        </div>)}
        <button type="button" className="button button-quiet" onClick={() =>
          applyPairs(source, [...draft.pairs, { sourceAttributeId: '', targetAttributeId: '' }])}><Plus size={15} /> Adicionar par</button>
      </fieldset>
      <div className="fields-two">
        <Field label="Cardinalidade da origem"><select value={draft.sourceCardinality} onChange={(event) => change({ sourceCardinality: event.target.value as Cardinality })}>
          {cardinalities.map((value) => <option key={value}>{value}</option>)}
        </select></Field>
        <Field label="Cardinalidade referenciada"><select value={draft.targetCardinality}
          onChange={(event) => change({ targetCardinality: event.target.value as Relationship['targetCardinality'] })}>
          <option>1</option><option>0..1</option>
        </select></Field>
        <Field label="ON DELETE"><select value={draft.onDelete} onChange={(event) => change({ onDelete: event.target.value as ReferentialAction })}>
          {referentialActions.map((value) => <option key={value}>{value}</option>)}
        </select></Field>
        <Field label="ON UPDATE"><select value={draft.onUpdate} onChange={(event) => change({ onUpdate: event.target.value as ReferentialAction })}>
          {referentialActions.map((value) => <option key={value}>{value}</option>)}
        </select></Field>
      </div>
      {(draft.sourceCardinality === '1' || draft.sourceCardinality === '1..N') &&
        <p className="field-help">O mínimo de uma ocorrência na origem é uma regra do modelo lógico. A chave estrangeira do PostgreSQL não impõe esse mínimo.</p>}
    </>}
  </Modal>;
}
