'use client';

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { 
  ReactFlow, 
  MiniMap, 
  Controls, 
  Background, 
  useNodesState, 
  useEdgesState,
  Node,
  Edge,
  Panel,
  MarkerType
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import dagre from 'dagre';
import { FlowNode, FlowEdge } from '../../types/synthesis';
import { CustomNode, CustomNodeData } from './custom-node';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { X, Server, Database, Settings, User } from 'lucide-react';

const nodeTypes = {
  custom: CustomNode,
};

const dagreGraph = new dagre.graphlib.Graph();
dagreGraph.setDefaultEdgeLabel(() => ({}));

const getLayoutedElements = (nodes: Node[], edges: Edge[], direction = 'LR') => {
  const isHorizontal = direction === 'LR';
  dagreGraph.setGraph({ rankdir: direction, nodesep: 60, ranksep: 120 });

  nodes.forEach((node) => {
    // Standardize approximate node dimensions for the layout engine
    dagreGraph.setNode(node.id, { width: 280, height: 120 });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  const newNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    const newNode = { ...node };

    // We are shifting the dagre node position (anchor=center center) to the top left
    // so it matches the React Flow node anchor point (top left).
    newNode.position = {
      x: nodeWithPosition.x - 280 / 2,
      y: nodeWithPosition.y - 120 / 2,
    };

    return newNode;
  });

  return { nodes: newNodes, edges };
};

interface DiagramViewProps {
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export function DiagramView({ nodes: initialNodes, edges: initialEdges }: DiagramViewProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [activeElement, setActiveElement] = useState<{type: 'node'|'edge', data: any} | null>(null);

  // Sync state and apply layout when initial props change
  useEffect(() => {
    if (!initialNodes || initialNodes.length === 0) return;
    
    // Ensure all nodes are mapped to 'custom' and edges are mapped correctly
    const preppedNodes: Node[] = initialNodes.map(n => ({
      ...n,
      type: 'custom',
      position: { x: 0, y: 0 } // Default before layout
    }));

    const preppedEdges: Edge[] = initialEdges.map(e => ({
      ...e,
      type: 'smoothstep', // Better routing for flowcharts
      animated: true, // Make all edges explicitly animated for data flow effect
      style: { stroke: '#6366f1', strokeWidth: 3 },
      labelStyle: { fill: '#ffffff', fontWeight: 700, fontSize: 10 },
      labelBgStyle: { fill: '#4f46e5', fillOpacity: 1, stroke: '#312e81', strokeWidth: 1 },
      labelBgBorderRadius: 4,
      labelBgPadding: [6, 4],
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 20,
        height: 20,
        color: '#6366f1',
      }
    }));

    const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(preppedNodes, preppedEdges, 'LR');
    
    setNodes(layoutedNodes);
    setEdges(layoutedEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  const onNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
    setActiveElement({ type: 'node', data: node.data });
  }, []);

  const onEdgeClick = useCallback((event: React.MouseEvent, edge: Edge) => {
    setActiveElement({ type: 'edge', data: edge });
  }, []);

  const onPaneClick = useCallback(() => {
    setActiveElement(null);
  }, []);

  return (
    <div className="h-full w-full bg-slate-50 dark:bg-slate-950/50 relative overflow-hidden flex">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="bottom-right"
        className="flex-1"
      >
        <MiniMap 
           className="!bg-background !border-border rounded-lg shadow-sm"
           nodeColor="hsl(var(--primary) / 0.5)"
           maskColor="hsl(var(--background) / 0.8)"
        />
        <Controls className="!bg-background !border-border !fill-foreground [&>button]:!border-border [&>button]:!bg-background hover:[&>button]:!bg-muted" />
        <Background gap={16} size={1} color="hsl(var(--muted-foreground) / 0.2)" />
      </ReactFlow>

      {/* Interactive Detail Panel */}
      {activeElement && (
        <div className="absolute top-4 right-4 z-50 w-80 animate-in slide-in-from-right-8 fade-in duration-200">
          <Card className="shadow-lg border-border/60 overflow-hidden">
            <CardHeader className="p-4 bg-muted/20 border-b relative">
              <Button 
                variant="ghost" 
                size="icon" 
                className="absolute top-2 right-2 h-7 w-7 text-muted-foreground hover:text-foreground"
                onClick={() => setActiveElement(null)}
              >
                <X className="h-4 w-4" />
              </Button>
              <CardTitle className="text-base flex items-center pr-6">
                {activeElement.type === 'node' ? activeElement.data.label : 'Connection'}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              {activeElement.type === 'node' ? (
                <>
                  <div>
                    <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1 block">Type</span>
                    <div className="flex items-center gap-2 text-sm text-foreground capitalize">
                      {activeElement.data.nodeType === 'database' && <Database className="w-4 h-4 text-blue-500" />}
                      {activeElement.data.nodeType === 'actor' && <User className="w-4 h-4 text-indigo-500" />}
                      {activeElement.data.nodeType === 'process' && <Settings className="w-4 h-4 text-orange-500" />}
                      {activeElement.data.nodeType === 'system' && <Server className="w-4 h-4 text-emerald-500" />}
                      {activeElement.data.nodeType} Component
                    </div>
                  </div>
                  <div>
                    <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1 block">Status</span>
                    <div className="text-sm font-medium">
                      <span className="capitalize">{activeElement.data.status}</span>
                    </div>
                  </div>
                  {activeElement.data.description && (
                    <div>
                      <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1 block">Description</span>
                      <p className="text-sm text-foreground/80 leading-relaxed">
                        {activeElement.data.description}
                      </p>
                    </div>
                  )}

                  {activeElement.data.capabilities && activeElement.data.capabilities.length > 0 && (
                     <div>
                      <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1 block">Key Capabilities</span>
                      <ul className="list-disc list-inside text-sm text-foreground/80 space-y-1">
                        {activeElement.data.capabilities.map((cap: string, i: number) => (
                           <li key={i} className="pl-1">{cap}</li>
                        ))}
                      </ul>
                     </div>
                  )}
                </>
              ) : (
                <>
                  <div>
                     <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1 block">Path</span>
                     <div className="text-sm border border-border/50 bg-muted/30 rounded p-2 text-center text-muted-foreground break-all">
                       {activeElement.data.source} <br/> <span className="text-indigo-500 font-bold text-lg leading-none">↓</span> <br/> {activeElement.data.target}
                     </div>
                  </div>
                  {activeElement.data.label && (
                    <div>
                      <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1 block">Action</span>
                      <p className="text-sm font-medium text-foreground bg-indigo-50 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-300 p-2 rounded-md border border-indigo-200 dark:border-indigo-800">
                        {activeElement.data.label}
                      </p>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
