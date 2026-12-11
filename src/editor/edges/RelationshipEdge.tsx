import { memo } from 'react';
import { BaseEdge, EdgeLabelRenderer } from '@xyflow/react';
import type { Edge, EdgeProps } from '@xyflow/react';
import type { Relationship } from '../../types/model';
import { route } from '../canvas/geometry';
import type { Side } from '../canvas/geometry';

export type RelationshipFlowEdge = Edge<{
  relationship: Relationship;
  pairIndex: number;
  spread: number;
  sourceSide: Side;
  targetSide: Side;
  emphasized: boolean;
}, 'relationship'>;

export const RelationshipEdge = memo(function RelationshipEdge({
  id, sourceX, sourceY, targetX, targetY, selected, data,
}: EdgeProps<RelationshipFlowEdge>) {
  if (!data) return null;
  const { relationship, sourceSide, targetSide, spread, pairIndex, emphasized } = data;
  const geometry = route({ x: sourceX, y: sourceY }, { x: targetX, y: targetY }, sourceSide, targetSide, spread);
  const tone = selected || emphasized ? 'edge-strong' : 'edge-default';
  return <>
    <BaseEdge id={id} path={geometry.path} interactionWidth={15} className={tone} />
    {pairIndex === 0 && <EdgeLabelRenderer>
      <span className={`edge-cardinality ${tone}`} style={{ left: geometry.sourceLabel.x, top: geometry.sourceLabel.y }}>
        {relationship.sourceCardinality}
      </span>
      <span className={`edge-cardinality ${tone}`} style={{ left: geometry.targetLabel.x, top: geometry.targetLabel.y }}>
        {relationship.targetCardinality}
      </span>
    </EdgeLabelRenderer>}
  </>;
});
