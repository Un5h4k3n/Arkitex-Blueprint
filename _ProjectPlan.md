B2B AI-Driven Project Discovery System - Implementation Plan
Executive Summary
This plan implements a comprehensive B2B presales discovery platform where consultants work with client companies to define AI/Agent-based solutions through an AI-driven discovery process that produces user stories and SOW documents.

System Overview
Core Value Proposition
An AI-powered presales tool that guides consultants through client discovery, from initial project definition to fully-scoped Statement of Work with Agile user stories and estimates.

Data Model Hierarchy
Companies (Clients) → Projects (Discovery engagements) → Discovery Process (AI-driven) → Recommendations (Solutions) → User Stories (Implementation) → SOW (Proposal)

Discovery Flow (5 Phases)
Project Definition: AI-assisted definition of scope, objectives, success criteria, constraints
Discovery Questionnaire: AI conducts guided interview to uncover pain points, requirements, opportunities
Solution Recommendations: AI suggests agents/tools/solutions with rationale and traceability
User Stories: Findings broken down into Agile stories with estimates, tasks, acceptance criteria
SOW Generation: Comprehensive Statement of Work document ready for client signature
Database Schema
Core Tables

-- Companies (Clients)
CREATE TABLE companies (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
organization_id TEXT NOT NULL, -- Clerk org

-- Basic Info (from LLM lookup)
name TEXT NOT NULL,
legal_name TEXT,
website TEXT,
logo_url TEXT,

-- Business Context
industry TEXT,
company_size TEXT, -- '1-10', '11-50', etc.
description TEXT,
founded_year INTEGER,
headquarters TEXT,

-- Discovery Context (enriched during onboarding)
key_challenges TEXT[], -- Main business challenges
technology_stack TEXT[], -- Current tech stack

-- Metadata
is_active BOOLEAN DEFAULT true,
lookup_source TEXT, -- 'llm', 'manual'
lookup_confidence FLOAT,
created_at TIMESTAMPTZ DEFAULT NOW(),
updated_at TIMESTAMPTZ DEFAULT NOW(),
created_by UUID REFERENCES users(id)
);

-- Projects (Discovery Engagements)
CREATE TABLE projects (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
organization_id TEXT NOT NULL,
company_id UUID REFERENCES companies(id) NOT NULL,

-- Project Info
name TEXT NOT NULL,
description TEXT,
status TEXT NOT NULL DEFAULT 'draft', -- draft, discovery, analysis, sow_generation, completed, archived

-- Phase 1: Definition (structured as JSONB for flexibility)
objectives JSONB, -- [{ id, description, priority }]
success_criteria JSONB, -- [{ id, metric, target }]
scope_boundaries JSONB, -- { in_scope: [], out_of_scope: [] }
constraints JSONB, -- [{ type, description }] (budget, timeline, technical, etc.)

-- Discovery Metadata
discovery_completed_at TIMESTAMPTZ,
recommendations_generated_at TIMESTAMPTZ,
stories_generated_at TIMESTAMPTZ,
sow_generated_at TIMESTAMPTZ,

created_at TIMESTAMPTZ DEFAULT NOW(),
updated_at TIMESTAMPTZ DEFAULT NOW(),
created_by UUID REFERENCES users(id)
);

-- Discovery Messages (Chat History)
CREATE TABLE discovery_messages (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
project_id UUID REFERENCES projects(id) ON DELETE CASCADE,

-- Message Content
role TEXT NOT NULL, -- 'user' | 'assistant' | 'system'
content TEXT NOT NULL,
phase TEXT NOT NULL, -- 'definition' | 'discovery' | 'recommendations' | 'stories' | 'sow'

-- Structured Data Extracted
extracted_insights JSONB, -- [{ type, title, description, confidence }]

created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Discovery Insights (Structured Knowledge)
CREATE TABLE discovery_insights (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
project_id UUID REFERENCES projects(id) ON DELETE CASCADE,

-- Insight Classification
type TEXT NOT NULL, -- 'pain_point', 'requirement', 'opportunity', 'constraint', 'risk'
category TEXT, -- 'process', 'technical', 'organizational', 'compliance', etc.

-- Content
title TEXT NOT NULL,
description TEXT NOT NULL,
impact TEXT, -- 'critical', 'high', 'medium', 'low'

-- Context
discovered_from TEXT, -- Reference to message that surfaced this
evidence TEXT[], -- Supporting quotes/data points

-- AI Metadata
confidence FLOAT, -- 0-1 confidence score from AI

created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Solution Recommendations
CREATE TABLE recommendations (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
project_id UUID REFERENCES projects(id) ON DELETE CASCADE,

-- Recommendation Details
solution_name TEXT NOT NULL,
solution_type TEXT NOT NULL, -- 'agent', 'tool', 'integration', 'custom_development', 'platform'
description TEXT NOT NULL,

-- Rationale (traceability to insights)
pain_points_addressed JSONB, -- [insight_id, insight_id, ...]
requirements_fulfilled JSONB, -- [insight_id, ...]
opportunities_enabled JSONB, -- [insight_id, ...]

-- Implementation Details
technical_approach TEXT,
estimated_complexity TEXT, -- 'low', 'medium', 'high'
estimated_timeline TEXT, -- '2-4 weeks', '1-2 months', etc.
dependencies TEXT[], -- Prerequisites or related recommendations

-- Business Case
expected_benefits TEXT[],
potential_risks TEXT[],

-- Status
status TEXT DEFAULT 'proposed', -- 'proposed', 'accepted', 'rejected', 'modified'
user_feedback TEXT,

-- AI Metadata
confidence FLOAT,
reasoning TEXT, -- AI's explanation for this recommendation

created_at TIMESTAMPTZ DEFAULT NOW(),
updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User Stories (Agile Implementation Plan)
CREATE TABLE user_stories (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
recommendation_id UUID REFERENCES recommendations(id), -- Source recommendation

-- Story Details
title TEXT NOT NULL,
description TEXT NOT NULL, -- "As a... I want... So that..."
acceptance_criteria TEXT[], -- Checklist of ACs

-- Agile Metadata
story_type TEXT DEFAULT 'feature', -- 'feature', 'technical', 'bug', 'spike'
priority TEXT DEFAULT 'medium', -- 'critical', 'high', 'medium', 'low'
status TEXT DEFAULT 'backlog', -- 'backlog', 'in_progress', 'done'

-- Estimation
story_points INTEGER,
estimated_hours FLOAT,
complexity TEXT, -- 'simple', 'moderate', 'complex'

-- Dependencies
depends_on UUID[], -- Array of story IDs this depends on
blocks UUID[], -- Array of story IDs this blocks

-- Metadata
order_index INTEGER, -- For manual reordering
sprint_assignment TEXT,

created_at TIMESTAMPTZ DEFAULT NOW(),
updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User Story Tasks (Sub-tasks)
CREATE TABLE story_tasks (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
story_id UUID REFERENCES user_stories(id) ON DELETE CASCADE,

description TEXT NOT NULL,
completed BOOLEAN DEFAULT false,
order_index INTEGER,

created_at TIMESTAMPTZ DEFAULT NOW()
);

-- SOW Documents
CREATE TABLE sow_documents (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
project_id UUID REFERENCES projects(id) ON DELETE CASCADE,

-- Document Content (structured as JSONB for flexibility)
content JSONB NOT NULL, -- Full SOW structure with all sections

-- Version Control
version INTEGER DEFAULT 1,
parent_version_id UUID REFERENCES sow_documents(id),

-- Status
status TEXT DEFAULT 'draft', -- 'draft', 'review', 'approved', 'signed'

-- Signatures (future)
client_signature JSONB,
consultant_signature JSONB,

created_at TIMESTAMPTZ DEFAULT NOW(),
updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_companies_org ON companies(organization_id);
CREATE INDEX idx_projects_company ON projects(company_id);
CREATE INDEX idx_projects_org ON projects(organization_id);
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_messages_project ON discovery_messages(project_id);
CREATE INDEX idx_messages_phase ON discovery_messages(project_id, phase);
CREATE INDEX idx_insights_project ON discovery_insights(project_id);
CREATE INDEX idx_insights_type ON discovery_insights(project_id, type);
CREATE INDEX idx_recommendations_project ON recommendations(project_id);
CREATE INDEX idx_recommendations_status ON recommendations(project_id, status);
CREATE INDEX idx_stories_project ON user_stories(project_id);
CREATE INDEX idx_stories_recommendation ON user_stories(recommendation_id);
CREATE INDEX idx_stories_status ON user_stories(project_id, status);
CREATE INDEX idx_tasks_story ON story_tasks(story_id);
CREATE INDEX idx_sow_project ON sow_documents(project_id);

-- RLS Policies (all tables scoped to organization)
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE discovery_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE discovery_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE story_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE sow_documents ENABLE ROW LEVEL SECURITY;

-- Example RLS policy (repeat for all tables with appropriate joins)
CREATE POLICY "Users can access org companies"
ON companies FOR ALL
USING (organization_id = current_setting('app.organization_id', true)::TEXT);

CREATE POLICY "Users can access org projects"
ON projects FOR ALL
USING (organization_id = current_setting('app.organization_id', true)::TEXT);

-- Triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
NEW.updated_at = NOW();
RETURN NEW;
END;

$$
language 'plpgsql';

CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON companies
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_recommendations_updated_at BEFORE UPDATE ON recommendations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_stories_updated_at BEFORE UPDATE ON user_stories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_sow_updated_at BEFORE UPDATE ON sow_documents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
AI Discovery Engine Architecture
Context-Aware AI System
The "context builder" aggregates all project data into structured context for AI prompts:


interface ProjectContext {
  company: {
    name: string
    industry: string
    size: string
    challenges: string[]
    techStack: string[]
  }
  project: {
    name: string
    objectives: Objective[]
    successCriteria: Criterion[]
    scope: Scope
    constraints: Constraint[]
  }
  discovery: {
    insights: Insight[]
    conversationHistory: Message[]
  }
  recommendations: Recommendation[]
  stories: UserStory[]
}
AI Model Selection Strategy
Gemini 1.5 Flash: Fast interactions (company lookup, quick questions) - Cost-effective
Claude 3.5 Sonnet: Reasoning tasks (discovery questionnaire, recommendations) - Best balance
Claude Opus 4: Complex generation (user stories, SOW) - Long context window needed
Conversation Pattern: Hybrid Approach
Design Decision: AI-guided but user-controlled phase progression

AI drives the conversation within each phase
AI suggests when to move to next phase (based on coverage analysis)
User decides when to actually advance
All phases accessible via stepper navigation (can jump back/forth)
Entity Extraction & Insight Storage
During discovery chat, AI extracts structured insights:


// Example AI message with extraction
{
  role: 'assistant',
  content: "So you're spending 17-33 hours per day on manual ticket routing...",
  extracted_insights: [
    {
      type: 'pain_point',
      category: 'process',
      title: 'Manual Ticket Routing Overhead',
      description: '200 tickets/day * 5-10 min = 17-33 hrs/day wasted on manual routing',
      impact: 'critical',
      evidence: ['Manual routing takes 5-10 minutes per ticket', '200 tickets per day'],
      confidence: 0.95
    }
  ]
}
Feature Structure & Critical Files
Feature Organization

src/
├── features/
│   ├── companies/              # Company management
│   │   ├── components/
│   │   │   ├── company-lookup-dialog.tsx
│   │   │   └── company-form.tsx
│   │   ├── actions/
│   │   │   └── company.actions.ts
│   │   ├── hooks/
│   │   │   ├── use-companies.ts
│   │   │   └── use-company-lookup.ts
│   │   ├── lib/
│   │   │   └── company-lookup-service.ts
│   │   └── types/
│   │       └── company.types.ts
│   │
│   ├── projects/               # Project CRUD & orchestration
│   │   ├── components/
│   │   │   ├── project-wizard.tsx
│   │   │   ├── project-card.tsx
│   │   │   ├── project-list.tsx
│   │   │   └── phase-stepper.tsx
│   │   ├── actions/
│   │   │   └── project.actions.ts
│   │   ├── hooks/
│   │   │   ├── use-projects.ts
│   │   │   └── use-current-project.ts
│   │   └── types/
│   │       └── project.types.ts
│   │
│   ├── discovery/              # AI discovery engine
│   │   ├── components/
│   │   │   ├── discovery-chat-interface.tsx
│   │   │   ├── discovery-context-panel.tsx
│   │   │   ├── insight-card.tsx
│   │   │   └── coverage-tracker.tsx
│   │   ├── lib/
│   │   │   ├── discovery-engine.ts
│   │   │   └── insight-extractor.ts
│   │   ├── hooks/
│   │   │   ├── use-discovery-chat.ts
│   │   │   └── use-insights.ts
│   │   └── types/
│   │       └── discovery.types.ts
│   │
│   ├── recommendations/        # Solution recommendations
│   │   ├── components/
│   │   │   ├── recommendation-generator.tsx
│   │   │   ├── recommendation-card.tsx
│   │   │   ├── recommendation-detail-drawer.tsx
│   │   │   └── recommendation-filters.tsx
│   │   ├── actions/
│   │   │   └── recommendation.actions.ts
│   │   ├── lib/
│   │   │   └── recommendation-engine.ts
│   │   ├── hooks/
│   │   │   └── use-recommendations.ts
│   │   └── types/
│   │       └── recommendation.types.ts
│   │
│   ├── user-stories/           # Agile user stories
│   │   ├── components/
│   │   │   ├── story-generator.tsx
│   │   │   ├── story-board.tsx
│   │   │   ├── story-card.tsx
│   │   │   ├── story-detail-modal.tsx
│   │   │   └── story-dependencies-graph.tsx
│   │   ├── actions/
│   │   │   └── story.actions.ts
│   │   ├── lib/
│   │   │   └── story-engine.ts
│   │   ├── hooks/
│   │   │   └── use-stories.ts
│   │   └── types/
│   │       └── story.types.ts
│   │
│   ├── sow/                    # SOW generation
│   │   ├── components/
│   │   │   ├── sow-generator.tsx
│   │   │   ├── sow-editor.tsx
│   │   │   ├── sow-section-nav.tsx
│   │   │   └── sow-preview.tsx
│   │   ├── actions/
│   │   │   └── sow.actions.ts
│   │   ├── lib/
│   │   │   ├── sow-engine.ts
│   │   │   └── sow-templates.ts
│   │   ├── hooks/
│   │   │   └── use-sow.ts
│   │   └── types/
│   │       └── sow.types.ts
│   │
│   └── ai-engine/              # Shared AI utilities
│       ├── lib/
│       │   ├── context-builder.ts
│       │   ├── prompt-templates.ts
│       │   └── streaming-handler.ts
│       └── types/
│           └── ai.types.ts
│
├── app/
│   └── dashboard/
│       ├── projects/
│       │   ├── page.tsx                    # Projects list
│       │   ├── new/
│       │   │   └── page.tsx                # Project wizard
│       │   └── [id]/
│       │       ├── page.tsx                # Project overview
│       │       ├── definition/
│       │       │   └── page.tsx            # Phase 1: Definition
│       │       ├── discovery/
│       │       │   └── page.tsx            # Phase 2: Discovery
│       │       ├── recommendations/
│       │       │   └── page.tsx            # Phase 3: Recommendations
│       │       ├── stories/
│       │       │   └── page.tsx            # Phase 4: User Stories
│       │       └── sow/
│       │           └── page.tsx            # Phase 5: SOW
│       └── companies/
│           └── page.tsx                    # Companies management
│
└── api/
    └── ai/
        ├── discovery/
        │   └── route.ts                    # Streaming chat endpoint
        ├── recommendations/
        │   └── route.ts                    # Generate recommendations
        ├── stories/
        │   └── route.ts                    # Generate user stories
        └── sow/
            └── route.ts                    # Generate SOW
Critical Files (Top 5)
src/features/ai-engine/lib/context-builder.ts: Central function that compiles all project data into AI context. Every AI interaction depends on this.

src/features/discovery/components/discovery-chat-interface.tsx: Split-view chat interface where core discovery happens. Primary user interaction point.

src/features/ai-engine/lib/prompt-templates.ts: All system prompts for each phase. Defines AI behavior and quality.

src/app/api/ai/discovery/route.ts: Streaming chat endpoint handling AI conversation, entity extraction, persistence.

src/features/projects/components/project-wizard.tsx: Multi-step wizard for project creation (company selection + AI-assisted definition). Entry point to discovery.

Implementation Phases (8 Weeks)
Week 1: Foundation
 Set up database schema in Supabase
 Generate TypeScript types
 Create companies feature with LLM lookup
 Test company creation end-to-end
Week 2: Projects & Definition
 Create projects feature structure
 Build project wizard (company selection + basic info)
 Implement AI-assisted project definition (Phase 1)
 Create phase stepper navigation component
 Test project creation and definition flow
Week 3-4: Discovery Engine (Core)
 Build discovery chat interface (split view)
 Implement context builder
 Create all prompt templates (definition, discovery, recommendations, stories, SOW)
 Implement streaming API route for discovery
 Add entity extraction and insight storage
 Build context panel with real-time updates
 Add coverage tracker
 Test complete discovery conversation
Week 5: Recommendations
 Create recommendation engine (AI service)
 Build recommendation cards UI with filters
 Implement recommendation detail drawer
 Add accept/reject/modify flows
 Test recommendation generation and refinement
Week 6: User Stories
 Create story generator (AI service)
 Build Kanban story board with drag-and-drop
 Implement story detail modal with editing
 Add dependency visualization
 Add task generation for stories
 Test story generation and management
Week 7: SOW Generation
 Create SOW generator (AI service)
 Build SOW editor with Tiptap
 Implement section navigation
 Add PDF/Word export
 Test SOW generation and editing
Week 8: Integration & Polish
 Connect all phases with state transitions
 Add floating AI chat bubble for quick questions
 Polish UI consistency across phases
 Add comprehensive error handling and loading states
 End-to-end testing of full discovery flow
 Performance optimization
Detailed UI Flow & Components
Phase 0: Projects Page
Route: /dashboard/projects

Layout: Card grid with filters

Components:

ProjectList: Grid of project cards
ProjectCard: Displays name, company, status, progress
ProjectFilters: Filter by status, company, date range
"New Project" button → opens wizard
Phase 1: Project Creation Wizard
Route: /dashboard/projects/new

Steps:

Select Company: Search/select existing or create new (LLM lookup dialog)
Project Basics: Name, description
AI-Assisted Definition: Chat interface for objectives, success criteria, scope, constraints
Components:

ProjectWizard: Multi-step stepper wrapper
CompanySelector: Dropdown with search + "Add Company" option
CompanyLookupDialog: Modal with company search and form (from companies feature)
ProjectDefinitionChat: Chat interface for AI-assisted definition
DefinitionSummary: Sidebar showing extracted objectives, criteria, scope
AI Interaction:

AI asks questions to define: objectives (what), success criteria (metrics), scope boundaries (in/out), constraints (budget/timeline/technical)
Extracts structured data from conversation
Shows summary panel on right updating in real-time
Phase 2: Discovery Questionnaire
Route: /dashboard/projects/[id]/discovery

Layout: Split view (60% chat, 40% context panel)

Components:

DiscoveryChatInterface: Main chat component
Message history with role-based styling
Input field with send button
Streaming indicator during AI response
DiscoveryContextPanel: Right sidebar showing:
Extracted insights organized by type (pain points, requirements, opportunities)
Coverage tracker (what areas have been explored)
Progress indicator
InsightCard: Individual insight display with type badge, confidence score
CoverageTracker: Visual indicator of discovery completeness by category
AI Interaction:

AI conducts guided interview using 5 Whys, probing questions
Focuses on: current state, pain points, requirements, opportunities, constraints, risks
Extracts insights in real-time, displays in context panel
AI suggests "Discovery Complete" when coverage > 80%
Phase 3: Solution Recommendations
Route: /dashboard/projects/[id]/recommendations

Layout: Card grid with filters + detail drawer

Components:

RecommendationGenerator: Button to trigger AI generation
Shows loading state with progress messages
Displays "Analyzing X insights, generating solutions..."
RecommendationGrid: Masonry/grid of recommendation cards
RecommendationCard: Displays:
Solution name and type badge
Short description
Key benefits (3 bullets)
Complexity and timeline estimate
Confidence score
Status (proposed/accepted/rejected)
Action buttons (Accept, Reject, Modify, Details)
RecommendationDetailDrawer: Slide-out panel showing:
Full description
Technical approach
Traceability: linked insights (pain points addressed, requirements fulfilled)
Dependencies
Expected benefits and risks
AI reasoning
RecommendationFilters: Filter by type, status, complexity, priority
AI Interaction:

Generates recommendations based on all discovery insights
Each recommendation explicitly references insights it addresses
Provides confidence score and reasoning
User can accept, reject, or ask AI to modify specific recommendations
Phase 4: User Stories
Route: /dashboard/projects/[id]/stories

Layout: Kanban board (Backlog | In Progress | Done)

Components:

StoryGenerator: Button to trigger AI story generation
StoryBoard: Drag-and-drop Kanban board
Columns: Backlog, In Progress, Done
Stories grouped by recommendation or priority
StoryCard: Compact display in board view
Title, story points, priority badge
Tags for story type and sprint
Drag handle
StoryDetailModal: Full story view on click
Title (editable)
Description "As a... I want... So that..." (editable)
Acceptance criteria checklist (editable, add/remove)
Estimation: story points, hours, complexity
Dependencies: visual graph of dependent stories
Tasks: sub-task checklist (collapsible)
Related recommendation link
Comments section
StoryDependenciesGraph: Visual DAG of story dependencies
StoryFilters: Filter by priority, type, recommendation, sprint
AI Interaction:

Generates user stories from accepted recommendations
Estimates story points and hours based on complexity
Identifies dependencies between stories
Generates sub-tasks for each story
Creates acceptance criteria
User can edit all fields, AI can regenerate specific stories
Phase 5: SOW Generation
Route: /dashboard/projects/[id]/sow

Layout: Document editor with section navigation

Components:

SowGenerator: Button to generate initial SOW from all project data
SowEditor: Rich text editor (Tiptap) with:
Section navigation sidebar (jump to sections)
Formatting toolbar
Inline editing of all sections
Auto-save indicator
SowSectionNav: Left sidebar listing all SOW sections (clickable to jump)
SowPreview: Toggle to preview formatted document
SowExport: Export to PDF or Word
SOW Sections (auto-generated by AI):

Executive Summary
Project Overview
Objectives & Success Criteria
Scope of Work (In Scope / Out of Scope)
Discovery Findings Summary
Recommended Solutions
Implementation Approach
Project Plan & Timeline (from user stories)
Resource Allocation
Budget & Pricing (calculated from story estimates)
Risks & Mitigation
Assumptions & Dependencies
Terms & Conditions
Signatures
AI Interaction:

Compiles all project data into professional SOW document
Generates executive summary, findings summary, implementation approach
Calculates budget from user story estimates
User can edit any section directly
AI can regenerate individual sections on request
AI Prompt Templates
Project Definition Prompt

const DEFINITION_SYSTEM_PROMPT = `You are an expert business analyst helping a consultant define a new AI implementation project for a client.

CLIENT CONTEXT:
- Company: ${company.name}
- Industry: ${company.industry}
- Size: ${company.size}
- Key Challenges: ${company.challenges.join(', ')}

YOUR ROLE:
1. Guide the consultant through defining clear project objectives
2. Help establish measurable success criteria
3. Clarify scope boundaries (what's in scope, what's out of scope)
4. Identify constraints (budget, timeline, technical, regulatory)

CONVERSATION APPROACH:
- Ask focused, open-ended questions
- Listen for ambiguity and probe for specifics
- Help quantify vague goals ("improve X" → "reduce X by Y% within Z months")
- Suggest industry best practices when relevant
- Extract structured data: objectives, success criteria, scope, constraints

EXTRACTION FORMAT:
When you identify a clear objective, criteria, scope item, or constraint, extract it as:
{
  "type": "objective" | "success_criterion" | "scope_in" | "scope_out" | "constraint",
  "content": "Specific, actionable statement",
  "category": "business" | "technical" | "organizational",
  "priority": "critical" | "high" | "medium" | "low"
}

Start by asking about the primary business goal for this AI project.`;
Discovery Questionnaire Prompt

const DISCOVERY_SYSTEM_PROMPT = `You are an expert presales consultant conducting discovery for an AI/Agent implementation project.

PROJECT CONTEXT:
${buildProjectContext(project)}

YOUR OBJECTIVE:
Uncover deep insights about the client's current state, pain points, requirements, opportunities, constraints, and risks that will inform solution recommendations.

DISCOVERY FRAMEWORK:
1. Current State: How do they operate today? What's the baseline?
2. Pain Points: What's not working? Where are inefficiencies, errors, delays?
3. Requirements: What do they need? Functional and non-functional requirements.
4. Opportunities: What value could be unlocked? Quick wins?
5. Constraints: What limits the solution? Budget, tech, compliance, culture?
6. Risks: What could go wrong? What are they worried about?

QUESTIONING TECHNIQUES:
- Use "5 Whys" to get to root causes
- Ask for specific examples and evidence
- Probe for quantification ("How much time? How often? What's the impact?")
- Follow up on vague statements
- Challenge assumptions respectfully

INSIGHT EXTRACTION:
Extract structured insights from the conversation:
{
  "type": "pain_point" | "requirement" | "opportunity" | "constraint" | "risk",
  "category": "process" | "technical" | "organizational" | "compliance",
  "title": "Clear, concise title",
  "description": "Detailed description with context",
  "impact": "critical" | "high" | "medium" | "low",
  "evidence": ["Quote or data point 1", "Quote or data point 2"],
  "confidence": 0.0-1.0
}

COVERAGE TRACKING:
Aim to explore all categories thoroughly. You'll know discovery is complete when:
- Current state is well understood (baseline established)
- Key pain points identified with quantified impact
- Requirements captured (functional + non-functional)
- Opportunities identified with expected value
- Constraints and risks documented

Begin by asking about their current process or system that this project will improve.`;
Recommendations Generation Prompt

const RECOMMENDATIONS_SYSTEM_PROMPT = `You are an expert solution architect specializing in AI agents, automation, and intelligent systems.

PROJECT CONTEXT:
${buildProjectContext(project)}

DISCOVERY INSIGHTS:
${formatInsights(insights)}

YOUR TASK:
Generate specific, actionable solution recommendations that address the identified pain points, fulfill requirements, and capitalize on opportunities.

RECOMMENDATION REQUIREMENTS:
1. Each recommendation must explicitly reference the insights it addresses
2. Provide technical approach at appropriate detail level
3. Estimate complexity (low/medium/high) and timeline
4. Identify dependencies on other recommendations or prerequisites
5. Articulate expected benefits and potential risks
6. Explain your reasoning

RECOMMENDATION TYPES:
- Agent: Autonomous AI agent (e.g., Customer Query Agent, Data Analysis Agent)
- Tool: Software tool or platform (e.g., CRM integration, workflow automation)
- Integration: Connect existing systems
- Custom Development: Bespoke software solution
- Platform: Enterprise platform or infrastructure

OUTPUT FORMAT:
For each recommendation, provide:
{
  "solution_name": "Clear, descriptive name",
  "solution_type": "agent" | "tool" | "integration" | "custom_development" | "platform",
  "description": "What it does and how it works",
  "pain_points_addressed": ["insight_id_1", "insight_id_2"],
  "requirements_fulfilled": ["insight_id_3"],
  "opportunities_enabled": ["insight_id_4"],
  "technical_approach": "High-level technical design",
  "estimated_complexity": "low" | "medium" | "high",
  "estimated_timeline": "e.g., 2-4 weeks, 1-2 months",
  "dependencies": ["Prerequisite or related recommendation"],
  "expected_benefits": ["Benefit 1", "Benefit 2", "Benefit 3"],
  "potential_risks": ["Risk 1", "Risk 2"],
  "confidence": 0.0-1.0,
  "reasoning": "Why this recommendation makes sense for this client"
}

Generate 3-8 recommendations prioritized by impact and feasibility.`;
User Stories Generation Prompt

const STORIES_SYSTEM_PROMPT = `You are an expert Agile product owner creating user stories for an AI/Agent implementation.

PROJECT CONTEXT:
${buildProjectContext(project)}

ACCEPTED RECOMMENDATIONS:
${formatRecommendations(acceptedRecommendations)}

YOUR TASK:
Break down each accepted recommendation into granular user stories following Agile best practices.

USER STORY FORMAT:
Title: Clear, action-oriented (5-8 words)
Description: "As a [role], I want [action], so that [benefit]"
Acceptance Criteria: Checklist of testable conditions for "done"

STORY REQUIREMENTS:
1. Each story should be independently valuable and testable
2. Follow INVEST principles (Independent, Negotiable, Valuable, Estimable, Small, Testable)
3. Identify dependencies between stories
4. Estimate story points (Fibonacci: 1, 2, 3, 5, 8, 13) and hours
5. Assign complexity (simple, moderate, complex)
6. Generate 2-5 sub-tasks per story
7. Link each story to its source recommendation

ESTIMATION GUIDELINES:
- Story Points: Relative complexity (1 = trivial, 13 = very complex)
- Hours: Absolute time estimate (1 point ≈ 4-8 hours for moderate complexity)
- Consider: technical complexity, uncertainty, dependencies, team experience

OUTPUT FORMAT:
For each story, provide:
{
  "title": "Implement X feature",
  "description": "As a [role], I want [action], so that [benefit]",
  "acceptance_criteria": ["AC 1", "AC 2", "AC 3"],
  "story_type": "feature" | "technical" | "spike",
  "priority": "critical" | "high" | "medium" | "low",
  "story_points": 1-13,
  "estimated_hours": number,
  "complexity": "simple" | "moderate" | "complex",
  "depends_on": ["story_id_1", "story_id_2"],
  "recommendation_id": "rec_id",
  "tasks": [
    { "description": "Task 1", "order": 1 },
    { "description": "Task 2", "order": 2 }
  ]
}

Generate stories for all accepted recommendations, ordered by priority and dependencies.`;
SOW Generation Prompt

const SOW_SYSTEM_PROMPT = `You are an expert presales consultant creating a comprehensive Statement of Work (SOW) for an AI/Agent implementation project.

FULL PROJECT DATA:
${buildFullProjectContext(project)} // Includes company, project definition, insights, recommendations, user stories

YOUR TASK:
Generate a professional, client-ready SOW document with all sections populated based on the discovery and planning work completed.

SOW STRUCTURE (14 Sections):
1. Executive Summary: High-level overview of project, objectives, value proposition
2. Project Overview: Context, background, business case
3. Objectives & Success Criteria: Clear goals and metrics from project definition
4. Scope of Work: Detailed in-scope and out-of-scope items
5. Discovery Findings Summary: Key insights from discovery (pain points, opportunities)
6. Recommended Solutions: Accepted recommendations with rationale
7. Implementation Approach: Methodology, phases, rollout strategy
8. Project Plan & Timeline: Milestones derived from user stories, Gantt chart description
9. Resource Allocation: Team structure, roles, responsibilities
10. Budget & Pricing: Line items calculated from user story estimates, total cost
11. Risks & Mitigation: Identified risks and mitigation strategies
12. Assumptions & Dependencies: Key assumptions and external dependencies
13. Terms & Conditions: Payment terms, change management, IP, warranties
14. Signatures: Signature blocks for client and consultant

BUDGET CALCULATION:
- Sum all user story hours: ${totalHours}
- Apply hourly rate: $${hourlyRate}/hour
- Add contingency buffer: 15%
- Break down by phase or recommendation

TONE & STYLE:
- Professional, confident, clear
- Client-focused (emphasize value and benefits)
- Specific and concrete (avoid vague statements)
- Use data from discovery to support recommendations

OUTPUT FORMAT:
Return structured JSON with each section as a key containing rich text content (markdown format).

Generate the complete SOW document.`;
State Management & Data Flow
TanStack Query Structure

// Projects
useQuery(['projects']) // List all projects for org
useQuery(['project', projectId]) // Single project details
useMutation(['createProject']) // Create new project
useMutation(['updateProject']) // Update project

// Discovery
useQuery(['messages', projectId, phase]) // Chat messages for phase
useQuery(['insights', projectId]) // All insights for project
useMutation(['sendMessage']) // Send chat message (triggers AI response)

// Recommendations
useQuery(['recommendations', projectId]) // All recommendations
useMutation(['generateRecommendations']) // Trigger AI generation
useMutation(['updateRecommendation']) // Accept/reject/modify

// User Stories
useQuery(['stories', projectId]) // All stories
useQuery(['stories', projectId, recommendationId]) // Stories for specific recommendation
useMutation(['generateStories']) // Trigger AI generation
useMutation(['updateStory']) // Edit story
useMutation(['reorderStories']) // Drag-and-drop reorder

// SOW
useQuery(['sow', projectId]) // Current SOW document
useMutation(['generateSow']) // Trigger AI generation
useMutation(['updateSow']) // Edit SOW content
useMutation(['exportSow']) // Export to PDF/Word
Zustand Stores

// UI State Store
interface UIStore {
  // Modals
  showCompanyDialog: boolean
  showRecommendationDrawer: boolean
  selectedRecommendationId: string | null
  showStoryModal: boolean
  selectedStoryId: string | null

  // Filters
  recommendationFilters: { type?: string; status?: string; complexity?: string }
  storyFilters: { priority?: string; type?: string; recommendation?: string }

  // Actions
  openRecommendationDrawer: (id: string) => void
  closeRecommendationDrawer: () => void
  setRecommendationFilters: (filters: object) => void
  // ... etc
}

// Discovery State Store
interface DiscoveryStore {
  // Chat state
  isStreaming: boolean
  streamingMessage: string

  // Coverage tracking
  coverageByCategory: Record<string, number> // { 'pain_points': 0.8, 'requirements': 0.6 }

  // Actions
  setStreaming: (isStreaming: boolean, message?: string) => void
  updateCoverage: (category: string, percentage: number) => void
}
Integration & Data Flow Patterns
Pattern 1: Company → Project Context

// When creating project, embed company context
const createProjectWithContext = async (projectData) => {
  const company = await getCompany(projectData.companyId)

  const projectContext = {
    ...projectData,
    companyContext: {
      industry: company.industry,
      size: company.company_size,
      challenges: company.key_challenges,
      techStack: company.technology_stack
    }
  }

  // This context is used in all AI prompts
  return await createProject(projectContext)
}
Pattern 2: Discovery Insights → Recommendations Traceability

// Recommendations reference specific insights
interface Recommendation {
  // ...
  pain_points_addressed: string[] // Array of insight IDs
  requirements_fulfilled: string[]
  opportunities_enabled: string[]
}

// UI shows traceability
<RecommendationDetailDrawer>
  <Section title="Pain Points Addressed">
    {recommendation.pain_points_addressed.map(insightId => (
      <InsightReference key={insightId} insightId={insightId} />
    ))}
  </Section>
</RecommendationDetailDrawer>
Pattern 3: Recommendations → Stories Linking

// Stories link to source recommendation
interface UserStory {
  // ...
  recommendation_id: string
}

// Filter stories by recommendation
const storiesForRecommendation = useQuery(
  ['stories', projectId, recommendationId],
  () => getStories({ projectId, recommendationId })
)

// Show recommendation details when viewing story
<StoryDetailModal story={story}>
  <RelatedRecommendation recommendationId={story.recommendation_id} />
</StoryDetailModal>
Pattern 4: Stories → SOW Budget Calculation

// Calculate total project budget from stories
const calculateBudget = (stories: UserStory[]) => {
  const totalHours = stories.reduce((sum, story) => sum + story.estimated_hours, 0)
  const hourlyRate = 150 // configurable
  const baseCost = totalHours * hourlyRate
  const contingency = baseCost * 0.15
  const totalBudget = baseCost + contingency

  return {
    totalHours,
    baseCost,
    contingency,
    totalBudget,
    breakdown: groupBy(stories, 'recommendation_id').map(group => ({
      recommendation: group[0].recommendation_id,
      hours: sum(group, 'estimated_hours'),
      cost: sum(group, 'estimated_hours') * hourlyRate
    }))
  }
}

// Used in SOW Section 10: Budget
Pattern 5: Phase Progression State Machine

type ProjectStatus =
  | 'draft'           // Project created, definition in progress
  | 'discovery'       // Discovery questionnaire active
  | 'analysis'        // Discovery complete, generating recommendations
  | 'sow_generation'  // Stories complete, generating SOW
  | 'completed'       // SOW finalized
  | 'archived'

// UI adapts based on status
const PhaseContent = ({ project }) => {
  switch (project.status) {
    case 'draft':
      return <ProjectDefinition project={project} />
    case 'discovery':
      return <DiscoveryChatInterface project={project} />
    case 'analysis':
      return <RecommendationsView project={project} />
    case 'sow_generation':
      return <SowEditor project={project} />
    case 'completed':
      return <ProjectSummary project={project} />
  }
}
Testing & Verification Strategy
End-to-End Test Flow
Company Setup: Create new company via LLM lookup → Verify company appears in database with populated fields
Project Creation: Start new project → Select company → Enter project basics → Complete AI-assisted definition
Discovery Phase: Engage in discovery chat → AI asks questions → User responds → Verify insights extracted to database → Check coverage tracker updates
Recommendations: Trigger recommendation generation → Verify recommendations appear with traceability to insights → Accept/reject recommendations
User Stories: Generate stories from accepted recommendations → Verify stories link to recommendations → Edit a story → Reorder via drag-and-drop
SOW Generation: Generate SOW → Verify all sections populated with project data → Edit a section → Export to PDF
Data Integrity: Verify complete traceability chain: Company → Project → Insights → Recommendations → Stories → SOW
Edge Cases & Error Scenarios
LLM failures: Timeout, rate limit, invalid response → Fallback to manual entry
Partial discovery: User advances without full coverage → Warning but allow
No recommendations accepted: User skips to stories → AI generates generic stories from objectives
Story estimation: Unrealistic estimates → Allow user override with warning
SOW export: Large document → Chunked processing with progress indicator
Network interruption during chat: Messages saved, resume conversation on reconnect
Performance Considerations
Database indexes: All foreign keys and commonly queried fields indexed
RLS optimization: Denormalized organization_id to avoid joins in policies
Query caching: TanStack Query with 5-minute stale time for read-heavy data
Streaming responses: Server-sent events for real-time AI responses (no polling)
Lazy loading: Components code-split by route, load on demand
Optimistic updates: UI updates immediately, rollback on error
Security & Compliance
RLS: All tables scoped to organization_id, enforced at database level
Auth: Clerk authentication required for all routes and API endpoints
Input sanitization: Zod validation on all server actions
XSS protection: Sanitize user input before rendering, use DOMPurify for rich text
Rate limiting: API routes rate-limited by user/org to prevent abuse
Audit logging: Track all mutations (create, update, delete) with user and timestamp
Data retention: Soft delete for projects (archived status), hard delete requires admin
Deployment & Environment Setup
Environment Variables

# Clerk Auth
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up

# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# AI Providers
ANTHROPIC_API_KEY=
GOOGLE_GENERATIVE_AI_API_KEY=

# App Config
NEXT_PUBLIC_APP_URL=
NODE_ENV=
HOURLY_RATE=150 # For budget calculations
Success Metrics
Time to SOW: Days from project creation to finalized SOW
Discovery depth: Average # of insights extracted per project
Recommendation acceptance: % of AI recommendations accepted by users
Story accuracy: % of stories requiring significant edits
User engagement: Time spent in each phase, completion rates
AI quality: Confidence scores, user feedback on AI suggestions
$$
