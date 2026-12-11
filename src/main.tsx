import { createRoot } from 'react-dom/client';
import '@xyflow/react/dist/style.css';
import './styles.css';
import { WorkspacePage } from './pages/WorkspacePage';

createRoot(document.getElementById('root')!).render(<WorkspacePage />);
