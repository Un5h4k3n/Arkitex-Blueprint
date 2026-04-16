# Unified Implementation Plan: Arkitex Blueprint

## Objective

Build a **B2B AI-Driven Presales Discovery Platform** that replaces the traditional discovery process from initial client engagement through SOW delivery. The platform enables consultants to:

1. **Discover** client requirements through AI-powered stakeholder interviews
2. **Understand** existing technical infrastructure and systems
3. **Design** AI-enabled solutions that integrate with client environments
4. **Deliver** professional SOWs with technical specifications and implementation plans

**Core Value Proposition:** Transform weeks of manual discovery work into days with AI-powered interview generation, technical architecture mapping, and automated documentation.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        AI CHAT AGENT (Global)                       │
│   Persistent sidebar for review, edits, and Q&A across all phases   │
└─────────────────────────────────────────────────────────────────────┘
                                    │
    ┌───────────────┬───────────────┼───────────────┬─────────────────┬───────────────┐
    ▼               ▼               ▼               ▼                 ▼               ▼
┌─────────┐   ┌──────────┐   ┌─────────┐   ┌──────────┐   ┌───────────┐   ┌──────────┐   ┌─────────┐   ┌─────┐
│ Company │ → │  Dept/   │ → │ Systems │ → │ Project  │ → │Stakeholder│ → │ Discovery│ → │Solutions │ → │ SOW │
│  Setup  │   │ Agency   │   │Inventory│   │  Setup   │   │Questioning│   │(AI Chat) │   │ Design   │   │ Gen │
│         │   │ Config   │   │         │   │(Dy Forms)│   │(Dy Forms) │   │          │   │(AI)      │   │     │
└─────────┘   └──────────┘   └─────────┘   └──────────┘   └───────────┘   └──────────┘   └──────────┘   └─────┘
                                   │
                              ┌────┴────┐
                              ▼         ▼
                         [CRM/ERP]  [Cloud]
                         [Identity] [Data]
                         [Security] [Apps]
```

---

## Key Design Decisions

| Decision                    | Rationale                                                                        |
| --------------------------- | -------------------------------------------------------------------------------- |
| **AI Chat Agent retained**  | Used for review/edits throughout all phases                                      |
| **Dynamic Form Generation** | AI generates context-specific forms at Project Setup and Stakeholder Questioning |
| **Stakeholder Questioning** | New phase with AI-generated interview forms per stakeholder role                 |
| **Hybrid UX**               | Forms for structured input + Chat for exploration/refinement                     |

---

## Technical Implementation Details (Gap Analysis)

### 1. State Management & Data Sync

**Problem:** Keeping AI chat context, form inputs, and database state in sync across 7 phases.
**Solution:** `ProjectContextStore` (Zustand) + TanStack Query.

- **Store**: Holds transient UI state (current step, unsaved form data, streaming content).
- **Query**: Auto-fetches latest project data (insights, stakeholders) on phase change.
- **Sync**: AI Chat Agent reads from `ProjectContextStore` to know exactly what user is seeing.

### 2. Dynamic Form Architecture

**Problem:** Validating and rendering arbitrary AI-generated forms.
**Solution:** Zod Schema Generation + React Hook Form.

- **Generator**: AI outputs JSON schema -> Zod transformer creates runtime validator.
- **Renderer**: Generic `DynamicForm` component maps field types (text, scale, select) to UI components.
- **Fallback**: If AI generates invalid schema, fallback to "Standard Discovery" static form.

### 3. Error Handling & Resilience

**Problem:** AI hallucinations or network failures during critical flows.
**Strategy:**

- **Streaming Parsers**: Use `ai/rsc` streams to parse JSON incrementally (fail fast).
- **Retry Logic**: Exponential backoff for LLM API calls.
- **Human-in-the-loop**: "Edit Form Schema" admin mode allows consultants to fix broken forms manually.
- **Offline Support**: Optimistic updates for form saves; local storage backup for drafts.

### 4. Security & RLS

**Problem:** Ensuring strict data isolation in a multi-tenant B2B app.
**Policy:**

- **Organization Scoping**: All tables (`projects`, `insights`, etc.) have `organization_id`.
- **RLS Policy**: `create policy "Org Access" on projects using (organization_id = auth.session().org_id)`.
- **Stakeholder Access**: Special limited-access role for external stakeholders (only view their own forms).

---

## Discovery Flow (10 Phases)

| Phase                            | Type              | Description                                                                      |
| -------------------------------- | ----------------- | -------------------------------------------------------------------------------- |
| **1. Company Setup**             | Form + AI         | Select/create company with LLM lookup (disambiguation + manual entry)            |
| **2. Department/Agency Config**  | Form              | Configure departments, divisions, or agencies within the company                 |
| **3. Systems Inventory**         | Form + AI         | Map existing technical infrastructure (CRM, ERP, Cloud, Identity, Security, etc) |
| **4. Project Setup**             | **Dynamic Forms** | AI generates context-specific forms for objectives, scope, constraints           |
| **5. Stakeholder Questioning**   | **Dynamic Forms** | AI generates role-specific interview forms for each stakeholder                  |
| **6. Discovery Chat**            | AI Chat           | Free-form AI conversation to uncover pain points, requirements                   |
| **7. Technical Architecture**    | AI Generated      | AI analyzes systems and generates technical integration requirements             |
| **8. Solutions Design**          | AI Generated      | AI proposes AI-enabled solutions with system integrations                        |
| **9. User Stories & Estimates**  | AI Generated      | Agile stories with estimates, dependencies, technical specs                      |
| **10. SOW Generation**           | AI Generated      | Professional Statement of Work document with technical appendix                  |

---

## Department/Agency Configuration

**Purpose:** Allow companies to define internal organizational units (departments, divisions, agencies, business units) that projects can be scoped to.

### Data Model

```typescript
interface Department {
  id: string;
  companyId: string;
  name: string; // e.g., "IT Operations", "Human Resources"
  type: DepartmentType; // 'department' | 'division' | 'agency' | 'business_unit'
  parentId?: string; // For hierarchical structure
  contactName?: string;
  contactEmail?: string;
  budget?: number;
  headcount?: number;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

type DepartmentType =
  | "department"
  | "division"
  | "agency"
  | "business_unit"
  | "subsidiary";
```

### UI Components

| Component                 | Description                                               |
| ------------------------- | --------------------------------------------------------- |
| `DepartmentListPanel`     | Shows all departments for a company in a tree/list view   |
| `DepartmentFormDialog`    | Add/edit department with name, type, parent, contact info |
| `DepartmentSelector`      | Dropdown for selecting department when creating a project |
| `DepartmentHierarchyTree` | Visual org chart showing parent-child relationships       |

### Integration Points

- **Project Setup**: Select which department the project belongs to
- **Stakeholders**: Associate stakeholders with specific departments
- **Reporting**: Filter projects/insights by department
- **SOW**: Include department-specific context in generated documents

---

## Systems Inventory

**Purpose:** Track all existing systems, platforms, and infrastructure that the client currently uses. This enables AI to generate integration requirements, identify potential conflicts, and propose AI-enabled enhancements.

### Data Model

```typescript
interface System {
  id: string;
  companyId: string;
  name: string; // e.g., "Salesforce CRM", "Microsoft 365", "AWS"
  category: SystemCategory;
  vendor: string; // e.g., "Salesforce", "Microsoft", "Amazon"
  version?: string;
  deployment: 'cloud' | 'on_premise' | 'hybrid';
  status: 'active' | 'legacy' | 'planned' | 'sunset';
  users?: number; // Approximate user count
  departmentIds?: string[]; // Which departments use this
  integrations?: string[]; // IDs of other systems it integrates with
  apiAvailable: boolean;
  aiCapabilities?: string[]; // Current AI features (if any)
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

type SystemCategory =
  | "crm"           // Salesforce, HubSpot, Dynamics
  | "erp"           // SAP, Oracle, NetSuite
  | "hrms"          // Workday, ADP, BambooHR
  | "identity"      // Active Directory, Okta, Auth0
  | "cloud"         // AWS, Azure, GCP
  | "database"      // SQL Server, PostgreSQL, MongoDB
  | "analytics"     // Tableau, Power BI, Looker
  | "communication" // Slack, Teams, Zoom
  | "productivity"  // Microsoft 365, Google Workspace
  | "security"      // Crowdstrike, Palo Alto, Zscaler
  | "custom"        // Custom-built applications
  | "other";
```

### System Categories & Common Vendors

| Category       | Common Systems                                                   | Integration Priority |
| -------------- | ---------------------------------------------------------------- | -------------------- |
| CRM            | Salesforce, HubSpot, Microsoft Dynamics, Pipedrive              | High                 |
| ERP            | SAP, Oracle, NetSuite, Microsoft Dynamics 365                   | High                 |
| Identity       | Active Directory, Okta, Auth0, Azure AD                         | Critical             |
| Cloud Platform | AWS, Azure, GCP                                                 | Critical             |
| HRMS           | Workday, ADP, BambooHR, Namely                                  | Medium               |
| Database       | SQL Server, PostgreSQL, MongoDB, Oracle DB                      | High                 |
| Analytics      | Tableau, Power BI, Looker, Qlik                                 | Medium               |
| Communication  | Slack, Microsoft Teams, Zoom, Google Meet                       | Medium               |
| Productivity   | Microsoft 365, Google Workspace, Box, Dropbox                   | Medium               |
| Security       | Crowdstrike, Palo Alto, Zscaler, Cisco                          | High                 |

### UI Components

| Component              | Description                                                    |
| ---------------------- | -------------------------------------------------------------- |
| `SystemInventoryPanel` | List/grid view of all systems with filtering by category      |
| `SystemFormDialog`     | Add/edit system with category, vendor, deployment details     |
| `SystemIntegrationMap` | Visual diagram showing system integrations                     |
| `SystemSelector`       | Multi-select for choosing relevant systems during project setup|
| `AICapabilityBadge`    | Indicates if system has existing AI capabilities              |

### AI Integration Points

**During Discovery:**
- AI analyzes selected systems to understand technical constraints
- Suggests integration patterns based on system APIs
- Identifies opportunities for AI enhancement

**During Solutions Design:**
- Proposes AI-enabled features that leverage existing systems
- Recommends integration architecture
- Flags potential compatibility issues

**In SOW:**
- Includes technical appendix with system integration requirements
- Lists API endpoints and authentication methods needed
- Provides timeline estimates based on integration complexity

### Example System Inventory

For a mid-size enterprise:
```yaml
Systems:
  - Salesforce CRM (Sales, Marketing)
  - Microsoft 365 (Company-wide)
  - Azure AD (Identity)
  - AWS (Cloud Infrastructure)
  - PostgreSQL (Primary Database)
  - Power BI (Analytics)
  - Slack (Communication)
  - ServiceNow (IT Service Management)
```

AI uses this to:
- Generate Azure AD SSO integration requirements
- Propose Salesforce API integrations for CRM data
- Suggest AI-powered insights using existing Power BI dashboards
- Design Slack bot for notifications

---

## Company LLM Lookup Flow

```
User enters company name
         │
         ▼
    ┌─────────────┐
    │  LLM Lookup │
    └─────────────┘
         │
    ┌────┴────┬────────────┐
    ▼         ▼            ▼
 1 Match   Multiple    No Match
    │       Matches        │
    ▼         │            ▼
 Auto-fill    ▼       Show Manual
  Form    ┌───────┐     Entry Form
          │Select │
          │ List  │
          └───────┘
              │
         User picks
              │
              ▼
         Auto-fill Form
```

**Behavior:**

- **Single match**: Auto-populate company details, user confirms
- **Multiple matches**: Present list with key differentiators (location, size, industry), user selects
- **No match**: Show empty form for manual entry, AI assists with field suggestions

## Dynamic Form Generation Pattern

```typescript
// AI generates form schema based on context
interface DynamicFormSchema {
  id: string;
  title: string;
  description: string;
  fields: DynamicField[];
  generatedAt: Date;
  contextUsed: string[]; // What context AI used to generate
}

interface DynamicField {
  id: string;
  type: "text" | "textarea" | "select" | "multiselect" | "scale" | "date";
  label: string;
  placeholder?: string;
  options?: string[]; // For select/multiselect
  required: boolean;
  aiHint: string; // Guidance for AI when processing responses
}
```

**Use Cases:**

- **Project Setup**: AI analyzes company/industry → generates relevant objectives, constraints, timeline questions
- **Stakeholder Questioning**: AI analyzes stakeholder role → generates role-specific interview questions

---

## AI Chat Agent Integration

The Chat Agent is a **persistent sidebar** available on every phase:

| Phase                   | Chat Agent Capabilities                             |
| ----------------------- | --------------------------------------------------- |
| Company Setup           | Suggest company info, answer questions              |
| Project Setup           | Refine form answers, suggest additional fields      |
| Stakeholder Questioning | Clarify questions, probe deeper on responses        |
| Discovery               | Primary interface - conducts guided interview       |
| Recommendations         | Explain reasoning, modify suggestions               |
| User Stories            | Edit stories, adjust estimates, clarify ACs         |
| SOW                     | Edit sections, regenerate content, answer questions |

---

## Execution Plan (8 Weeks)

### Week 1: Database, Companies, Departments & AI Chat Agent Foundation

- [x] Run database schema (Companies, Departments, Projects, DynamicForms, Insights, etc.)
- [x] Create `src/features/companies/` with LLM lookup
- [x] Create `src/features/departments/` with CRUD operations
  - [x] `DepartmentListPanel` - tree/list view of org structure
  - [x] `DepartmentFormDialog` - add/edit with type selection
  - [x] `DepartmentSelector` - dropdown for project scoping
- [x] Create `src/features/chat-agent/` foundation (sidebar, stores, streaming)
- [x] Integrate Chat Agent into dashboard layout
- [/] Test company creation, department config, and basic chat

### Week 2: Project Setup with Dynamic Forms

- [x] Create `src/features/dynamic-forms/` (schema types, renderer, storage)
- [x] Build DynamicFormGenerator AI service
- [x] Create ProjectSetupWizard with dynamic form integration
- [x] AI generates forms based on company context
- [x] Test form generation and submission

### Week 3: Stakeholder Questioning Phase ✅ COMPLETED

- [x] Create `src/features/stakeholders/` (types, CRUD)
  - [x] Created stakeholders database table with RLS policies
  - [x] Created stakeholder types (Stakeholder, StakeholderInsert, StakeholderUpdate)
  - [x] Created CRUD actions (create, read, update, delete)
- [x] Build StakeholderManager component
  - [x] List view with status badges
  - [x] Add/Edit dialog with role selection
  - [x] Interview status tracking (pending, in_progress, completed, skipped)
  - [x] "Start Interview" button integration
- [x] Create StakeholderQuestionnaireGenerator AI service
  - [x] Role-specific question generation
  - [x] Seniority-aware prompting
  - [x] Context-based questionnaire creation
- [x] Build role-specific dynamic form rendering
  - [x] Stakeholder interview page created
  - [x] Dynamic form integration for responses
  - [x] Form data persistence
- [/] Integrate Chat Agent for follow-up questions
  - Note: Chat agent temporarily disabled due to AI SDK v6 migration
  - Will be re-enabled in later phase
- [x] Test stakeholder questioning flow
  - [x] Build passes successfully
  - [x] All components type-check correctly

### Week 3B: Systems Inventory ✅ COMPLETED

**NEW PHASE:** Technical infrastructure tracking for integration planning

- [x] Create Systems database schema
  - [x] Systems table with RLS policies
  - [x] 12 system categories (CRM, ERP, Identity, Cloud, Database, etc.)
  - [x] Deployment types (cloud, on-premise, hybrid)
  - [x] Status tracking (active, legacy, planned, sunset)
  - [x] API availability and AI capabilities tracking
- [x] Create `src/features/systems/` (types, CRUD)
  - [x] System types with comprehensive category definitions
  - [x] Common vendors list per category
  - [x] Integration priority levels (critical, high, medium, low)
  - [x] CRUD actions (create, read, update, delete)
- [x] Build SystemsInventoryPanel component
  - [x] Grid/card view with category filtering
  - [x] Statistics dashboard (total, critical, high priority, API available)
  - [x] System cards with badges for category, deployment, status
  - [x] Visual indicators for API availability
  - [x] Integration priority highlighting
- [x] Build SystemFormDialog component
  - [x] Category selection with common vendors
  - [x] Version, deployment, and status fields
  - [x] User count tracking
  - [x] API availability checkbox
  - [x] Notes field for additional context
- [x] Integrate into Company Detail Page
  - [x] Added tabbed interface (Departments | Systems)
  - [x] Full CRUD operations for systems
  - [x] Seamless navigation between organizational units and technical infrastructure
- [x] Test systems inventory
  - [x] Build passes successfully
  - [x] All components render correctly

**Key Achievement:** Companies can now document their entire technical landscape, enabling AI to:
- Understand integration requirements
- Identify API availability for automation
- Propose AI-enabled solutions that work with existing systems
- Generate SOWs with technical specifications

### Week 4: Discovery Engine

- [ ] Create `src/features/discovery/` (chat interface, context panel)
- [ ] Build context builder aggregating all prior phases
- [ ] Implement insight extraction and storage
- [ ] Build CoverageTracker component
- [ ] Test complete discovery conversation

### Week 5: Recommendations

- [ ] Create `src/features/recommendations/`
- [ ] Build recommendation generator with traceability
- [ ] Create UI (cards, drawer, filters)
- [ ] Integrate Chat Agent for refinement
- [ ] Test recommendation flow

### Week 6: User Stories

- [ ] Create `src/features/user-stories/`
- [ ] Build story generator AI service
- [ ] Create Kanban board with drag-and-drop
- [ ] Integrate Chat Agent for story editing
- [ ] Test story generation and management

### Week 7: SOW Generation

- [ ] Create `src/features/sow/`
- [ ] Build SOW generator aggregating all project data
- [ ] Create Tiptap editor with section navigation
- [ ] Integrate Chat Agent for section editing
- [ ] Implement PDF/Word export
- [ ] Test SOW generation

### Week 8: Integration & Polish

- [ ] Connect all phases with state machine
- [ ] Polish Chat Agent UX across all phases
- [ ] Add comprehensive error handling
- [ ] End-to-end testing
- [ ] Performance optimization

---

## Success Criteria

1. [ ] AI Chat Agent available and functional on all phases
2. [ ] Companies can configure departments/agencies with hierarchical structure
3. [ ] Projects can be scoped to specific departments
4. [ ] Dynamic forms generated for Project Setup based on company/department context
5. [ ] Dynamic forms generated for each stakeholder role
6. [ ] Complete traceability: Company → Departments → Project → Stakeholders → Insights → Recommendations → Stories → SOW
7. [ ] SOW exportable to PDF/Word
8. [ ] All data scoped to organization via RLS
