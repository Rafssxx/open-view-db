import { displayType } from '../attributes/attributes';
import { foreignAttributeIds } from '../relationships/relationships';
import { endpoint, endpointSides, footerHeight, headerHeight, lanes, route, rowHeight, tableHeight, tableWidth } from '../../editor/canvas/geometry';
import type { Diagram, Point, Workspace } from '../../types/model';

const xml = (text: string) => text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/[<>&"']/g, (char) =>
  ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[char]!);
const truncate = (text: string, limit: number) => text.length > limit ? `${text.slice(0, limit - 1)}…` : text;

export function renderSvg(diagram: Diagram, theme: Workspace['theme']) {
  const dark = theme === 'dark';
  const color = dark ? {
    canvas: '#141923', surface: '#1e2635', header: '#262e42', line: '#465268', text: '#eef1fa',
    muted: '#bec7db', accent: '#a8adff', pk: '#ffd17e', fk: '#a8adff',
  } : {
    canvas: '#f6f8fc', surface: '#fff', header: '#eef0fc', line: '#c9d2e2', text: '#1f2940',
    muted: '#53617b', accent: '#5357bd', pk: '#8c5715', fk: '#5357bd',
  };
  const tables = new Map(diagram.tables.map((table) => [table.id, table]));
  const foreign = foreignAttributeIds(diagram);
  const points: Point[] = [];
  const text = (value: string, x: number, y: number, fill: string, opts = '') =>
    `<text x="${x}" y="${y}" fill="${fill}" ${opts}>${xml(value)}</text>`;
  const tableSvg = diagram.tables.map((table) => {
    const { x, y } = table.position;
    const height = tableHeight(table);
    points.push({ x, y }, { x: x + tableWidth, y: y + height });
    const clip = `table-${points.length}`;
    const rows = table.collapsed ? '' : table.attributes.map((attribute, index) => {
      const rowY = headerHeight + index * rowHeight;
      const fk = attribute.foreignKey || foreign.get(table.id)?.has(attribute.id);
      const key = [attribute.primaryKey && 'PK', fk && 'FK'].filter(Boolean).join('/');
      const flags = [attribute.unique && 'UQ', !attribute.nullable && 'NN'].filter(Boolean).join(' ');
      return [
        `<path d="M0 ${rowY}H${tableWidth}" stroke="${color.line}" opacity=".65"/>`,
        text(key, 9, rowY + 20, attribute.primaryKey ? color.pk : color.fk, 'font-size="9" font-weight="700"'),
        text(truncate(attribute.name, 16), 43, rowY + 21, color.text, 'font-size="11" font-family="monospace"'),
        text(truncate(displayType(attribute), 18), 243, rowY + 21, color.muted, 'font-size="10" font-family="monospace" text-anchor="end"'),
        text(flags, 272, rowY + 20, color.muted, 'font-size="8" text-anchor="end"'),
      ].join('');
    }).join('');
    const footer = table.collapsed ? '' : [
      `<path d="M0 ${height - footerHeight}H${tableWidth}" stroke="${color.line}" opacity=".65"/>`,
      text(`${table.attributes.length} atributos`, 12, height - 12, color.muted, 'font-size="10"'),
    ].join('');
    return `<g transform="translate(${x},${y})">
      <clipPath id="${clip}"><rect width="${tableWidth}" height="${height}" rx="8"/></clipPath>
      <g clip-path="url(#${clip})">
        <rect width="${tableWidth}" height="${height}" fill="${color.surface}"/>
        <rect width="${tableWidth}" height="${headerHeight}" fill="${color.header}"/>
        <path d="M12 15h14v12H12zM12 19h14m-9 0v8" fill="none" stroke="${color.accent}" stroke-linejoin="round"/>
        ${text(truncate(table.name, 28), 35, 26, color.text, 'font-size="14" font-weight="700"')}
        ${rows}${footer}
      </g>
      <rect width="${tableWidth}" height="${height}" rx="8" fill="none" stroke="${color.line}"/>
    </g>`;
  }).join('');

  const lane = lanes(diagram.relationships);
  const edges = diagram.relationships.flatMap((relation, index) => {
    const source = tables.get(relation.sourceTableId);
    const target = tables.get(relation.targetTableId);
    if (!source || !target) return [];
    const [sourceSide, targetSide] = endpointSides(source, target);
    return relation.pairs.map((pair, pairIndex) => {
      const start = endpoint(source, pair.sourceAttributeId, sourceSide);
      const end = endpoint(target, pair.targetAttributeId, targetSide);
      const geometry = route(start, end, sourceSide, targetSide, lane[index] + pairIndex);
      points.push(start, end, geometry.extent, geometry.sourceLabel, geometry.targetLabel);
      return {
        path: `<path d="${geometry.path}" fill="none" stroke="${color.accent}" stroke-width="1.5" stroke-linejoin="round"/>`,
        details: `<circle cx="${start.x}" cy="${start.y}" r="3" fill="${color.surface}" stroke="${color.accent}"/>
          <circle cx="${end.x}" cy="${end.y}" r="3" fill="${color.surface}" stroke="${color.accent}"/>
          ${pairIndex === 0 ? [
            text(relation.sourceCardinality, geometry.sourceLabel.x, geometry.sourceLabel.y + 4, color.accent, 'font-size="11" text-anchor="middle"'),
            text(relation.targetCardinality, geometry.targetLabel.x, geometry.targetLabel.y + 4, color.accent, 'font-size="11" text-anchor="middle"'),
          ].join('') : ''}`,
      };
    });
  });

  const left = points.reduce((min, point) => Math.min(min, point.x), points[0]?.x ?? 0) - 48;
  const top = points.reduce((min, point) => Math.min(min, point.y), points[0]?.y ?? 0) - 48;
  const right = points.reduce((max, point) => Math.max(max, point.x), points[0]?.x ?? 280) + 48;
  const bottom = points.reduce((max, point) => Math.max(max, point.y), points[0]?.y ?? 110) + 48;
  const width = Math.ceil(right - left);
  const height = Math.ceil(bottom - top);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${left} ${top} ${width} ${height}" font-family="system-ui, sans-serif" role="img">
    <title>${xml(diagram.name)}</title>
    <rect x="${left}" y="${top}" width="${width}" height="${height}" fill="${color.canvas}"/>
    ${edges.map((edge) => edge.path).join('')}${tableSvg}${edges.map((edge) => edge.details).join('')}
    ${diagram.tables.length ? '' : text('Diagrama vazio', 16, 30, color.muted)}
  </svg>`;
  return { svg, width, height };
}

export async function renderPng(diagram: Diagram, theme: Workspace['theme']): Promise<Blob> {
  const { svg, width, height } = renderSvg(diagram, theme);
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(2, 8192 / Math.max(width, height), Math.sqrt(24000000 / width / height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('O navegador não conseguiu renderizar o PNG.');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => canvas.toBlob((blob) =>
      blob ? resolve(blob) : reject(new Error('O navegador não conseguiu gerar o PNG.')), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}
