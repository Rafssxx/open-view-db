import { useState } from 'react';
import { Field, Modal } from '../../components/ui/controls';
import type { Table, UniqueConstraint } from '../../types/model';

export function ConstraintEditor({ table, constraint, onClose, onSave }: {
  table: Table; constraint: UniqueConstraint; onClose: () => void; onSave: (constraint: UniqueConstraint) => void;
}) {
  const [draft, setDraft] = useState(constraint);
  return <Modal title="Restrição de unicidade" onClose={onClose} onSubmit={() => {
    if (!draft.name.trim() || !draft.attributeIds.length) throw new Error('Informe um nome e selecione pelo menos um atributo.');
    onSave({ ...draft, name: draft.name.trim() });
  }}>
    <Field label="Nome da restrição"><input autoFocus required value={draft.name}
      onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
    <fieldset className="flag-fields"><legend>Atributos UNIQUE</legend>
      {table.attributes.map((attribute) => <label key={attribute.id}>
        <input type="checkbox" checked={draft.attributeIds.includes(attribute.id)} onChange={(event) => setDraft({
          ...draft, attributeIds: event.target.checked ? [...draft.attributeIds, attribute.id] : draft.attributeIds.filter((id) => id !== attribute.id),
        })} /> {attribute.name}
      </label>)}
    </fieldset>
  </Modal>;
}
