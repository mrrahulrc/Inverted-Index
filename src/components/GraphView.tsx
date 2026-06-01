import React, { useEffect, useRef, useState } from 'react';
import { useSearchEngine } from '../context/SearchEngineContext';
import * as d3 from 'd3';
import { Maximize2, ZoomIn, ZoomOut, RefreshCw } from 'lucide-react';

interface Node extends d3.SimulationNodeDatum {
  id: string;
  label: string;
  type: 'document' | 'term';
}

interface Link extends d3.SimulationLinkDatum<Node> {
  source: string | Node;
  target: string | Node;
  tf: number;
}

export const GraphView: React.FC = () => {
  const { documents, invertedIndex, selectedDocId, setSelectedDocId } = useSearchEngine();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredNode, setHoveredNode] = useState<{ label: string; type: string } | null>(null);
  
  // Refresh graph trigger
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth || 600;
    const height = 400;

    // 1. Construct Nodes and Links
    const nodes: Node[] = [];
    const links: Link[] = [];

    // Add Document Nodes
    documents.forEach(doc => {
      nodes.push({
        id: `doc-${doc.id}`,
        label: `Doc ${doc.id}`,
        type: 'document'
      });
    });

    // Add Term Nodes and Links
    Object.keys(invertedIndex).forEach(term => {
      nodes.push({
        id: `term-${term}`,
        label: term,
        type: 'term'
      });

      invertedIndex[term].forEach(posting => {
        links.push({
          source: `term-${term}`,
          target: `doc-${posting.docId}`,
          tf: posting.tf
        });
      });
    });

    // 2. Setup D3 Selection
    const svg = d3.select(svgRef.current)
      .attr('width', '100%')
      .attr('height', height)
      .attr('viewBox', `0 0 ${width} ${height}`);
    
    // Clear previous items
    svg.selectAll('*').remove();

    // Create main grouping for zoom behavior
    const mainGroup = svg.append('g').attr('class', 'graph-content');

    // 3. Define Zoom Behaviour
    const zoomBehavior = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 3])
      .on('zoom', (event) => {
        mainGroup.attr('transform', event.transform);
      });

    svg.call(zoomBehavior);

    // Initial scale and center
    svg.call(zoomBehavior.transform, d3.zoomIdentity.translate(width / 2, height / 2).scale(0.85));

    // 4. Force Simulation Setup
    const simulation = d3.forceSimulation<Node>(nodes)
      .force('link', d3.forceLink<Node, Link>(links)
        .id(d => d.id)
        .distance(80)
      )
      .force('charge', d3.forceManyBody().strength(-200))
      .force('x', d3.forceX(0).strength(0.05))
      .force('y', d3.forceY(0).strength(0.05))
      .force('collision', d3.forceCollide().radius(25));

    // 5. Draw Links
    const linkElements = mainGroup.append('g')
      .attr('class', 'links')
      .selectAll('line')
      .data(links)
      .enter()
      .append('line')
      .attr('stroke', '#343741')
      .attr('stroke-width', d => Math.min(1 + d.tf * 0.8, 5))
      .attr('stroke-opacity', 0.6)
      .attr('class', 'node-link')
      .style('stroke-dasharray', d => `${5 + d.tf}, ${3}`);

    // 6. Draw Nodes
    const nodeElements = mainGroup.append('g')
      .attr('class', 'nodes')
      .selectAll<SVGGElement, Node>('g')
      .data(nodes)
      .enter()
      .append('g')
      .call(d3.drag<SVGGElement, Node>()
        .on('start', dragstarted)
        .on('drag', dragged)
        .on('end', dragended)
      );

    // Append circles to Nodes
    nodeElements.append('circle')
      .attr('r', d => d.type === 'document' ? 14 : 9)
      .attr('fill', d => {
        if (d.type === 'document') {
          return d.id === `doc-${selectedDocId}` ? '#00b4a0' : '#1ba9f5';
        }
        return '#f0a30a';
      })
      .attr('stroke', '#111217')
      .attr('stroke-width', 2)
      .attr('class', 'node-circle')
      .attr('filter', 'drop-shadow(0px 2px 4px rgba(0,0,0,0.4))');

    // Append text labels to Nodes
    nodeElements.append('text')
      .text(d => d.label)
      .attr('y', d => d.type === 'document' ? 24 : 18)
      .attr('text-anchor', 'middle')
      .attr('fill', '#e7e9ed')
      .attr('font-size', d => d.type === 'document' ? '11px' : '9px')
      .attr('font-family', 'ui-monospace, monospace')
      .attr('font-weight', d => d.type === 'document' ? 'bold' : 'normal')
      .style('pointer-events', 'none')
      .style('text-shadow', '0 1px 3px rgba(0,0,0,0.8)');

    // 7. Interactive Hover Details
    nodeElements.on('mouseenter', (event, d) => {
      setHoveredNode({ label: d.label, type: d.type });
      
      // Highlight selection in DOM
      d3.select(event.currentTarget).select('circle')
        .attr('r', d.type === 'document' ? 18 : 12)
        .attr('stroke', '#ffffff');

      // Highlight links connected to this node
      linkElements
        .attr('stroke', l => {
          const lSource = typeof l.source === 'object' ? l.source.id : l.source;
          const lTarget = typeof l.target === 'object' ? l.target.id : l.target;
          return lSource === d.id || lTarget === d.id ? '#00b4a0' : '#343741';
        })
        .attr('stroke-opacity', l => {
          const lSource = typeof l.source === 'object' ? l.source.id : l.source;
          const lTarget = typeof l.target === 'object' ? l.target.id : l.target;
          return lSource === d.id || lTarget === d.id ? 1.0 : 0.2;
        });
    });

    nodeElements.on('mouseleave', (event, d) => {
      setHoveredNode(null);
      
      d3.select(event.currentTarget).select('circle')
        .attr('r', d.type === 'document' ? 14 : 9)
        .attr('stroke', '#111217');

      linkElements
        .attr('stroke', '#343741')
        .attr('stroke-opacity', 0.6);
    });

    nodeElements.on('click', (_event, d) => {
      if (d.type === 'document') {
        const cleanId = d.id.replace('doc-', '');
        setSelectedDocId(cleanId);
      }
    });

    // 8. Simulation Tick Listener
    simulation.on('tick', () => {
      linkElements
        .attr('x1', d => (d.source as Node).x || 0)
        .attr('y1', d => (d.source as Node).y || 0)
        .attr('x2', d => (d.target as Node).x || 0)
        .attr('y2', d => (d.target as Node).y || 0);

      nodeElements
        .attr('transform', d => `translate(${d.x || 0}, ${d.y || 0})`);
    });

    // Zoom Controls
    d3.select('#zoom-in').on('click', () => {
      svg.transition().duration(250).call(zoomBehavior.scaleBy, 1.25);
    });

    d3.select('#zoom-out').on('click', () => {
      svg.transition().duration(250).call(zoomBehavior.scaleBy, 0.8);
    });

    d3.select('#zoom-reset').on('click', () => {
      svg.transition().duration(250).call(
        zoomBehavior.transform,
        d3.zoomIdentity.translate(width / 2, height / 2).scale(0.85)
      );
    });

    // Drag handlers
    function dragstarted(event: d3.D3DragEvent<SVGGElement, Node, Node>, d: Node) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    }

    function dragged(event: d3.D3DragEvent<SVGGElement, Node, Node>, d: Node) {
      d.fx = event.x;
      d.fy = event.y;
    }

    function dragended(event: d3.D3DragEvent<SVGGElement, Node, Node>, d: Node) {
      if (!event.active) simulation.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    }

    return () => {
      simulation.stop();
    };
  }, [documents, invertedIndex, selectedDocId, refreshKey]);

  return (
    <div className="bg-kibana-card border border-kibana-border rounded-lg p-5 shadow-lg flex flex-col h-full relative">
      <div className="flex justify-between items-center mb-3 border-b border-kibana-border pb-3">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            Interactive Relationship Graph
          </h2>
          <p className="text-xs text-kibana-text-muted">
            Force-directed mapping connecting terms (yellow) to documents (blue)
          </p>
        </div>
        <button
          onClick={() => setRefreshKey(prev => prev + 1)}
          className="text-kibana-text-muted hover:text-white p-1 rounded hover:bg-kibana-hover transition"
          title="Reset force nodes layout"
        >
          <RefreshCw size={14} />
        </button>
      </div>

      {/* Graph Area */}
      <div ref={containerRef} className="flex-1 bg-kibana-bg rounded border border-kibana-border relative overflow-hidden h-[380px]">
        <svg ref={svgRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Hover info overlay */}
        {hoveredNode && (
          <div className="absolute bottom-3 left-3 bg-kibana-card/95 border border-kibana-accent/40 rounded px-2.5 py-1.5 text-xs font-mono shadow-md pointer-events-none animate-fadeIn">
            <span className="text-[10px] text-kibana-text-muted uppercase block">
              Node Type: {hoveredNode.type}
            </span>
            <span className="text-white font-bold block mt-0.5">
              {hoveredNode.label}
            </span>
          </div>
        )}

        {/* Zoom Overlay Tools */}
        <div className="absolute right-3 bottom-3 flex flex-col gap-1.5 bg-kibana-card border border-kibana-border p-1.5 rounded-md shadow-md">
          <button id="zoom-in" className="p-1 text-kibana-text-muted hover:text-white hover:bg-kibana-hover rounded transition">
            <ZoomIn size={14} />
          </button>
          <button id="zoom-out" className="p-1 text-kibana-text-muted hover:text-white hover:bg-kibana-hover rounded transition">
            <ZoomOut size={14} />
          </button>
          <button id="zoom-reset" className="p-1 text-kibana-text-muted hover:text-white hover:bg-kibana-hover rounded transition" title="Center view">
            <Maximize2 size={12} />
          </button>
        </div>
      </div>

      <div className="mt-3 text-[11px] text-kibana-text-muted flex justify-between">
        <span>Drag nodes to pin; Scroll to zoom; Drag background to pan.</span>
        <span>Click document nodes to inspect text analysis.</span>
      </div>
    </div>
  );
};
