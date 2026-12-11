import { useState } from 'react';
import { Field, Modal } from '../../components/ui/controls';
import { dataTypes } from '../../types/model';
import type { Attribute, DataType } from '../../types/model';
import { hasLength, hasPrecision, optionalNumber, supportsIdentity } from './attributes';

export default function AttributeEditor({ attribute, trackedForeignKey, isNew, onClose, onSave }: {
  attribute: Attribute; trackedForeignKey: boolean; isNew: boolean;
  onClose: () => void; onSave: (attribute: Attribute) => void;
}) {
  const [draft, setDraft] = useState(attribute);
  const change = (patch: Partial<Attribute>) => setDraft((value) => ({ ...value, ...patch }));
  return <Modal title={isNew ? 'Adicionar atributo' : 'Editar atributo'} onClose={onClose}
    submit={isNew ? 'Adicionar atributo' : 'Salvar atributo'} onSubmit={() => onSave({ ...draft, name: draft.name.trim() })}>
    <div className="fields-two">
      <Field label="Nome"><input autoFocus required value={draft.name} onChange={(event) => change({ name: event.target.value })} /></Field>
      <Field label="Tipo de dado">
        <select value={draft.type} onChange={(event) => {
          const type = event.target.value as DataType;
          change({
            type, length: hasLength(type) ? draft.length : undefined,
            precision: hasPrecision(type) ? draft.precision : undefined,
            scale: hasPrecision(type) ? draft.scale : undefined,
            autoIncrement: supportsIdentity(type) && draft.autoIncrement,
          });
        }}>{dataTypes.map((type) => <option key={type}>{type}</option>)}</select>
      </Field>
      {hasLength(draft.type) && <Field label="Comprimento"><input type="number" min="1" max="10485760"
        value={draft.length ?? ''} onChange={(event) => change({ length: optionalNumber(event.target.value) })} /></Field>}
      {hasPrecision(draft.type) && <>
        <Field label="Precisão"><input type="number" min="1" max="1000" value={draft.precision ?? ''}
          onChange={(event) => change({ precision: optionalNumber(event.target.value), scale: event.target.value ? draft.scale : undefined })} /></Field>
        <Field label="Escala"><input type="number" min="0" max={draft.precision} disabled={draft.precision === undefined}
          value={draft.scale ?? ''} onChange={(event) => change({ scale: optionalNumber(event.target.value) })} /></Field>
      </>}
    </div>
    <fieldset className="flag-fields">
      <legend>Restrições</legend>
      <label><input type="checkbox" checked={draft.primaryKey} onChange={(event) =>
        change({ primaryKey: event.target.checked, nullable: event.target.checked ? false : draft.nullable })} /> Chave primária</label>
      <label><input type="checkbox" checked={draft.foreignKey || trackedForeignKey} disabled={trackedForeignKey}
        onChange={(event) => change({ foreignKey: event.target.checked })} /> Chave estrangeira</label>
      <label><input type="checkbox" checked={draft.unique} onChange={(event) => change({ unique: event.target.checked })} /> Único</label>
      <label><input type="checkbox" checked={draft.nullable} disabled={draft.primaryKey || draft.autoIncrement}
        onChange={(event) => change({ nullable: event.target.checked })} /> Permite nulo</label>
      <label><input type="checkbox" checked={draft.autoIncrement} disabled={!supportsIdentity(draft.type)}
        onChange={(event) => change({
          autoIncrement: event.target.checked, nullable: event.target.checked ? false : draft.nullable,
          defaultValue: event.target.checked ? '' : draft.defaultValue,
        })} /> Incremento automático</label>
    </fieldset>
    <Field label="Valor padrão (expressão SQL)"><input placeholder="Ex.: CURRENT_TIMESTAMP" value={draft.defaultValue}
      disabled={draft.autoIncrement} onChange={(event) => change({ defaultValue: event.target.value })} /></Field>
    <Field label="Descrição"><textarea rows={2} value={draft.description} onChange={(event) => change({ description: event.target.value })} /></Field>
  </Modal>;
}
