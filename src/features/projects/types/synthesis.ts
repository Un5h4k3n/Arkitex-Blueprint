export interface FlowNode {
  id: string;
  type: 'custom' | 'default' | 'input' | 'output';
  position: { x: number; y: number };
  data: { 
    label: string;
    description: string;
    nodeType: 'system' | 'database' | 'process' | 'actor';
    status: 'existing' | 'planned';
    technologies?: string[];
    capabilities?: string[];
  };
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  animated?: boolean;
}

export interface UserStory {
  id: string;
  title: string;
  asA: string;
  iWantTo: string;
  soThat: string;
  acceptanceCriteria: string[];
  storyPoints: number;
}

export interface Epic {
  id: string;
  title: string;
  description: string;
  userStories: UserStory[];
}

export interface SystemIntegration {
  id: string;
  name: string;
  category: string;
  vendor?: string;
  integrationDetails: string;
  recommendations: string;
}

export interface Estimations {
  totalHours: number;
  estimatedDurationWeeks: number;
  assumptions: string[];
}

export interface ProjectSynthesis {
  flows: {
    nodes: FlowNode[];
    edges: FlowEdge[];
  };
  epics: Epic[];
  systems: SystemIntegration[];
  risks?: string[];
  exclusions?: string[];
  milestones?: { name: string; description: string }[];
  estimations: Estimations;
}
