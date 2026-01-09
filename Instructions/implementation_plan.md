# Unified Implementation Plan: Arkitex Blueprint

## Objective

Build a **B2B AI-Driven Project Discovery System** with an **AI Chat Agent** for continuous review and edits, **dynamically generated forms** for structured data collection, and a **Stakeholder Questioning** phase.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        AI CHAT AGENT (Global)                       │
│   Persistent sidebar for review, edits, and Q&A across all phases   │
└─────────────────────────────────────────────────────────────────────┘
                                    │
    ┌───────────────┬───────────────┼───────────────┬─────────────────┐
    ▼               ▼               ▼               ▼                 ▼
┌─────────┐   ┌───────────┐   ┌───────────┐   ┌───────────┐   ┌─────────────┐   ┌─────┐
│ Company │ → │ Dept/     │ → │  Project  │ → │Stakeholder│ → │  Discovery  │ → │ ... │
│  Setup  │   │ Agency    │   │   Setup   │   │Questioning│   │   (AI Chat) │   │     │
│         │   │ Config    │   │(Dyn Forms)│   │(Dyn Forms)│   │             │   │     │
└─────────┘   └───────────┘   └───────────┘   └───────────┘   └─────────────┘   └─────┘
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

## Discovery Flow (8 Phases)

| Phase                            | Type              | Description                                                            |
| -------------------------------- | ----------------- | ---------------------------------------------------------------------- |
| **1. Company Setup**             | Form + AI         | Select/create company with LLM lookup (disambiguation + manual entry)  |
| **1B. Department/Agency Config** | Form              | Configure departments, divisions, or agencies within the company       |
| **2. Project Setup**             | **Dynamic Forms** | AI generates context-specific forms for objectives, scope, constraints |
| **3. Stakeholder Questioning**   | **Dynamic Forms** | AI generates role-specific interview forms for each stakeholder        |
| **4. Discovery Chat**            | AI Chat           | Free-form AI conversation to uncover pain points, requirements         |
| **5. Recommendations**           | AI Generated      | AI proposes solutions with traceability to insights                    |
| **6. User Stories**              | AI Generated      | Agile stories with estimates, dependencies                             |
| **7. SOW Generation**            | AI Generated      | Professional Statement of Work document                                |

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
- [ ] Test form generation and submission

### Week 3: Stakeholder Questioning Phase

- [ ] Create `src/features/stakeholders/` (types, CRUD)
- [ ] Build StakeholderManager component
- [ ] Create StakeholderQuestionnaireGenerator AI service
- [ ] Build role-specific dynamic form rendering
- [ ] Integrate Chat Agent for follow-up questions
- [ ] Test stakeholder questioning flow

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
