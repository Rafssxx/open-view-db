import { useState } from 'react';
import { Database, Pencil, Plus, Search, Table2, Trash2 } from 'lucide-react';
import { IconButton } from '../../components/ui/controls';
import type { Diagram } from '../../types/model';

export function Explorer({ diagram, selected, onAdd, onSelect, onEdit, onDelete }: {
  diagram: Diagram; selected: string[]; onAdd: () => void; onSelect: (id: string) => void;
  onEdit: (id: string) => void; onDelete: (id: string) => void;
}) {
  const [search, setSearch] = useState('');
  const query = search.trim().toLocaleLowerCase();
  const tables = diagram.tables.filter((table) => table.name.toLocaleLowerCase().includes(query));
  const tableCount = diagram.tables.length;
  const relationshipCount = diagram.relationships.length;
  return <aside className="explorer" aria-label="Explorador">
    <header className="panel-header"><span className="panel-icon"><Database size={16} /></span><h2>Explorador</h2></header>
    <div className="explorer-search">
      <label className="search-box"><Search size={16} /><input type="search" aria-label="Buscar tabelas"
        placeholder="Buscar tabelas" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
    </div>
    <div className="explorer-section"><h3>Tabelas <span>{tableCount}</span></h3>
      <IconButton label="Criar tabela" onClick={onAdd}><Plus size={17} /></IconButton>
    </div>
    <ul className="explorer-list">
      {tables.map((table) => <li className={`explorer-item ${selected.includes(table.id) ? 'explorer-selected' : ''}`} key={table.id}>
        <button type="button" className="explorer-table" onClick={() => onSelect(table.id)} aria-pressed={selected.includes(table.id)}>
          <Table2 size={15} /><span>{table.name}</span>
        </button>
        <div className="explorer-actions">
          <IconButton label={`Editar tabela ${table.name}`} onClick={() => onEdit(table.id)}><Pencil size={13} /></IconButton>
          <IconButton label={`Excluir tabela ${table.name}`} onClick={() => onDelete(table.id)}><Trash2 size={13} /></IconButton>
        </div>
      </li>)}
      {!tables.length && <li className="explorer-empty">{tableCount ? 'Nenhuma tabela encontrada.' : 'Nenhuma tabela criada.'}</li>}
    </ul>
    <footer className="explorer-footer"><span>{tableCount} {tableCount === 1 ? 'tabela' : 'tabelas'}</span><span className="status-dot" />
      <span>{relationshipCount} {relationshipCount === 1 ? 'relação' : 'relações'}</span>
    </footer>
  </aside>;
}
