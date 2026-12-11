import { useEffect, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, FormEvent, ReactNode } from 'react';
import { X } from 'lucide-react';

export function IconButton({ label, className = '', children, ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" className={`icon-button ${className}`} title={label} aria-label={label} {...props}>{children}</button>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

export function CommitField({ label, value, onCommit, multiline = false }: {
  label: string; value: string; onCommit: (value: string) => void; multiline?: boolean;
}) {
  return <Field label={label}>
    {multiline
      ? <textarea key={value} defaultValue={value} rows={3} onBlur={(event) => onCommit(event.currentTarget.value)} />
      : <input key={value} defaultValue={value} onBlur={(event) => onCommit(event.currentTarget.value)}
          onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} />}
  </Field>;
}

export function Modal({ title, children, onClose, onSubmit, submit = 'Salvar', danger = false, wide = false }: {
  title: string; children: ReactNode; onClose: () => void; onSubmit: () => void;
  submit?: string; danger?: boolean; wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    try {
      onSubmit();
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível salvar.');
    }
  }

  return <dialog ref={ref} className={`modal ${wide ? 'modal-wide' : ''}`} aria-label={title}
    onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <form onSubmit={handleSubmit}>
      <header className="modal-header">
        <h2>{title}</h2>
        <IconButton label="Fechar" onClick={onClose}><X size={18} /></IconButton>
      </header>
      <div className="modal-body">
        {children}
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>
      <footer className="modal-footer">
        <button type="button" className="button" onClick={onClose}>Cancelar</button>
        <button type="submit" className={`button ${danger ? 'button-danger' : 'button-primary'}`}>{submit}</button>
      </footer>
    </form>
  </dialog>;
}
