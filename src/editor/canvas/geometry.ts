import type { Diagram, Point, Relationship, Table } from '../../types/model';

export const tableWidth = 280;
export const headerHeight = 42;
export const rowHeight = 32;
export const footerHeight = 34;
export const collapsedPort = 'collapsed';
export type Side = 'left' | 'right';

export function tableHeight(table: Table) {
  return headerHeight + (table.collapsed ? 0 : Math.max(1, table.attributes.length) * rowHeight + footerHeight);
}

export function endpointSides(source: Table, target: Table): [Side, Side] {
  if (source.id === target.id) return ['right', 'right'];
  const difference = target.position.x - source.position.x;
  if (Math.abs(difference) < tableWidth + 20) return ['left', 'left'];
  return difference > 0 ? ['right', 'left'] : ['left', 'right'];
}

export function endpointRow(table: Table, attributeId: string) {
  const index = table.attributes.findIndex(({ id }) => id === attributeId);
  return table.collapsed || index < 0 ? headerHeight / 2 : headerHeight + (index + 0.5) * rowHeight;
}

export function endpoint(table: Table, attributeId: string, side: Side): Point {
  return { x: table.position.x + (side === 'right' ? tableWidth : 0), y: table.position.y + endpointRow(table, attributeId) };
}

export const portId = (id: string, side: Side) => `${side}:${id}`;
export const readPort = (id: string | null) => id?.slice(id.indexOf(':') + 1);

export function route(source: Point, target: Point, sourceSide: Side, targetSide: Side, spread = 0) {
  const sourceSign = sourceSide === 'right' ? 1 : -1;
  const targetSign = targetSide === 'right' ? 1 : -1;
  const offset = 26 + spread * 10;
  const sourceRun = source.x + sourceSign * offset;
  const targetRun = target.x + targetSign * offset;
  const midX = sourceSide === targetSide
    ? sourceSide === 'right' ? Math.max(sourceRun, targetRun) : Math.min(sourceRun, targetRun)
    : (source.x + target.x) / 2 + spread * 9 * sourceSign;
  const midY = Math.abs(source.y - target.y) < 1 && sourceSide === targetSide ? source.y - offset : target.y;
  const path = midY === target.y
    ? `M ${source.x} ${source.y} H ${midX} V ${target.y} H ${target.x}`
    : `M ${source.x} ${source.y} H ${midX} V ${midY} H ${targetRun + targetSign * 10} V ${target.y} H ${target.x}`;
  return {
    path,
    sourceLabel: { x: source.x + sourceSign * 23, y: source.y - 10 },
    targetLabel: { x: target.x + targetSign * 22, y: target.y + 13 },
    label: { x: midX, y: (source.y + midY) / 2 },
    extent: { x: midX, y: midY },
  };
}

export function lanes(relationships: Relationship[]) {
  const counts = new Map<string, number>();
  return relationships.map((relation) => {
    const key = [relation.sourceTableId, relation.targetTableId].sort().join(':');
    const lane = counts.get(key) ?? 0;
    counts.set(key, lane + 1);
    return lane;
  });
}

export function diagramBounds(diagram: Diagram) {
  const first = diagram.tables[0];
  if (!first) return;
  let left = first.position.x;
  let top = first.position.y;
  let right = left;
  let bottom = top;
  const include = ({ x, y }: Point, margin = 0) => {
    left = Math.min(left, x - margin);
    top = Math.min(top, y - margin);
    right = Math.max(right, x + margin);
    bottom = Math.max(bottom, y + margin);
  };
  const tables = new Map(diagram.tables.map((table) => [table.id, table]));
  for (const table of diagram.tables) {
    include(table.position);
    include({ x: table.position.x + tableWidth, y: table.position.y + tableHeight(table) });
  }
  const spread = lanes(diagram.relationships);
  diagram.relationships.forEach((relation, index) => {
    const source = tables.get(relation.sourceTableId);
    const target = tables.get(relation.targetTableId);
    if (!source || !target) return;
    const [sourceSide, targetSide] = endpointSides(source, target);
    relation.pairs.forEach((pair, pairIndex) => {
      const start = endpoint(source, pair.sourceAttributeId, sourceSide);
      const end = endpoint(target, pair.targetAttributeId, targetSide);
      const geometry = route(start, end, sourceSide, targetSide, spread[index] + pairIndex);
      include(geometry.extent, 8);
      if (pairIndex === 0) {
        include(geometry.sourceLabel, 16);
        include(geometry.targetLabel, 16);
      }
    });
  });
  return { x: left, y: top, width: right - left, height: bottom - top };
}
