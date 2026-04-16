# Arkitex Blueprint - Complete User Flow

## Overview

This document describes the complete end-to-end flow for using the Arkitex Blueprint platform to conduct presales discovery and generate Statements of Work (SOWs).

## The Discovery Journey

### Phase 1: Company Setup

**Goal:** Establish the client company profile

1. **Navigate to Companies**
   - From dashboard, click "Companies" in sidebar
   - View all existing client companies

2. **Add New Company**
   - Click "Add Company" button
   - AI-powered company lookup searches for company information
   - Three possible outcomes:
     - **Single Match**: Company details auto-populated, confirm to proceed
     - **Multiple Matches**: Select the correct company from disambiguat list
     - **No Match**: Manually enter company information

3. **Company Information Captured:**
   - Company name
   - Industry/sector
   - Location (headquarters)
   - Company size (employee count)
   - Website/domain
   - Description

4. **Result:** Company created and accessible from `/dashboard/companies/[id]`

---

### Phase 2: Department/Agency Configuration

**Goal:** Map the organizational structure within the company

1. **Access Company Detail Page**
   - Click on company card from companies list
   - Navigate to "Departments" tab

2. **Add Departments**
   - Click "Add Department" button
   - Configure department details:
     - **Name**: e.g., "IT Operations", "Human Resources"
     - **Type**: Department, Division, Agency, Business Unit, or Subsidiary
     - **Parent**: Optional - create hierarchical structure
     - **Contact Information**: Name and email of department head
     - **Resources**: Budget and headcount (optional)
     - **Description**: Brief overview

3. **Hierarchical Organization**
   - Create parent-child relationships
   - Example structure:
     ```
     Company
     ├── IT Division
     │   ├── IT Operations
     │   └── Software Development
     ├── Sales Division
     │   ├── Enterprise Sales
     │   └── SMB Sales
     └── HR Department
     ```

4. **Department Management**
   - Edit existing departments
   - Delete departments (children become top-level)
   - View in tree/list format

---

### Phase 3: Systems Inventory

**Goal:** Document existing technical infrastructure for integration planning

1. **Access Systems Tab**
   - From company detail page, click "Systems" tab
   - View statistics:
     - Total systems count
     - Critical priority integrations
     - High priority integrations
     - Systems with API available

2. **Add Systems**
   - Click "Add System" button
   - Fill out system information:

   **Basic Information:**
   - **Category**: Select from 12 categories
     - CRM (Salesforce, HubSpot, Dynamics)
     - ERP (SAP, Oracle, NetSuite)
     - Identity (Azure AD, Okta, Auth0)
     - Cloud Platform (AWS, Azure, GCP)
     - Database (SQL Server, PostgreSQL, MongoDB)
     - Analytics (Tableau, Power BI, Looker)
     - Communication (Slack, Teams, Zoom)
     - Productivity (Microsoft 365, Google Workspace)
     - Security (Crowdstrike, Palo Alto, Zscaler)
     - HRMS (Workday, ADP, BambooHR)
     - Custom Applications
     - Other

   - **Vendor**: Select from common vendors or enter custom
   - **System Name**: e.g., "Salesforce CRM", "AWS Production Environment"
   - **Version**: Current version (optional)

   **Deployment & Status:**
   - **Deployment**: Cloud (SaaS), On-Premise, or Hybrid
   - **Status**: Active, Legacy, Planned, or Being Sunset
   - **Users**: Approximate user count

   **Integration Details:**
   - **API Available**: Checkbox to indicate API availability
   - **Notes**: Additional context (authentication methods, limitations, etc.)

3. **System Cards Display:**
   - Category badge
   - Deployment type
   - Status indicator (color-coded)
   - API availability status
   - Integration priority (auto-determined by category)
   - User count

4. **Why This Matters:**
   - AI uses system inventory to:
     - Understand integration constraints
     - Identify API availability for automation
     - Propose solutions that work with existing tech stack
     - Generate technical requirements in SOW
     - Estimate integration complexity

---

### Phase 4: Project Setup

**Goal:** Define project scope and objectives with AI-generated questionnaire

1. **Create New Project**
   - Navigate to `/dashboard/projects/new`
   - Project Setup Wizard launches

2. **Step 1: Context**
   - **Select Company**: Choose from existing companies
   - **Select Department** (Optional): Scope project to specific department
   - **Project Name**: e.g., "Website Redesign Q3"
   - **Description**: Brief overview
   - Click "Continue"

3. **Step 2: AI Form Generation**
   - AI analyzes:
     - Company industry
     - Department type
     - Existing systems (future enhancement)
   - Generates context-specific questionnaire
   - Loading screen shows: "Generating Project Scope..."

4. **Step 3: Project Definition**
   - Complete AI-generated dynamic form
   - Questions tailored to:
     - Industry-specific requirements
     - Department needs
     - Common objectives and constraints
   - Examples:
     - "What are the primary business objectives?"
     - "What is the target timeline?"
     - "What are the critical success criteria?"
     - "Are there any technical constraints?"

5. **Submit Project**
   - Form responses saved to database
   - Project created and accessible
   - Redirected to project detail page

---

### Phase 5: Stakeholder Questioning

**Goal:** Gather requirements from key stakeholders through AI-generated interviews

1. **Access Stakeholders**
   - From project detail page: `/dashboard/projects/[id]/stakeholders`
   - View list of stakeholders

2. **Add Stakeholders**
   - Click "Add Stakeholder" button
   - Enter stakeholder information:
     - **Name**: Full name
     - **Role**: Select or type custom role
       - Common roles: CEO, CTO, Product Manager, End User, etc.
     - **Email**: Contact email (optional)
     - **Seniority**: Executive, Senior, Mid, Junior, External
     - **Involvement Level**: Primary, Secondary, Advisory, Reviewer
     - **Notes**: Additional context

3. **Stakeholder Management**
   - Each stakeholder card shows:
     - Status badge (Pending, In Progress, Completed, Skipped)
     - Role and basic info
     - Seniority and involvement level
     - "Start Interview" or "Continue Interview" button

4. **Conduct Interview**
   - Click "Start Interview" on stakeholder card
   - Navigate to: `/dashboard/projects/[id]/stakeholders/[stakeholderId]/interview`

5. **Generate Questionnaire**
   - Click "Generate Questionnaire"
   - AI analyzes:
     - Stakeholder role (e.g., CTO generates technical questions)
     - Seniority level (executive gets strategic questions)
     - Project context
     - Company industry
     - Department context (if applicable)

6. **AI-Generated Questions by Role:**

   **Executive (CEO, CFO):**
   - Strategic business objectives
   - ROI expectations and budget approval
   - Success metrics and KPIs
   - Organizational impact
   - Risk tolerance

   **Technical Lead (CTO, Architect):**
   - Existing technical architecture
   - Integration requirements
   - Technical constraints
   - Security and compliance needs
   - Scalability requirements

   **Product Manager:**
   - User needs and pain points
   - Feature priorities (must-have vs. nice-to-have)
   - Product roadmap alignment
   - User stories and workflows
   - Competitive landscape

   **End User:**
   - Current workflow description
   - Pain points in existing process
   - Daily tasks and time spent
   - Desired improvements
   - Usability requirements

7. **Complete Interview**
   - Fill out dynamic questionnaire
   - Responses auto-saved
   - Click "Submit Interview"
   - Status changes to "Completed"
   - Return to stakeholders list

8. **Interview Multiple Stakeholders**
   - Repeat for each stakeholder
   - Gather diverse perspectives
   - Build comprehensive requirements

---

### Phase 6: Discovery Chat (Future)

**Goal:** Free-form AI conversation to uncover deeper insights

*Coming in Week 4*

---

### Phase 7: Technical Architecture (Future)

**Goal:** AI analyzes systems and generates integration requirements

*Coming in Week 4*

- AI reviews systems inventory
- Identifies integration points
- Maps data flows
- Proposes architecture patterns
- Flags potential conflicts

---

### Phase 8: Solutions Design (Future)

**Goal:** AI proposes AI-enabled solutions with system integrations

*Coming in Week 5*

- Analyzes all gathered requirements
- Reviews stakeholder responses
- Considers existing systems
- Proposes AI-enabled features
- Shows integration architecture
- Provides traceability to insights

---

### Phase 9: User Stories & Estimates (Future)

**Goal:** Generate agile stories with technical specifications

*Coming in Week 6*

- Creates user stories from requirements
- Adds acceptance criteria
- Estimates effort and dependencies
- Includes technical specifications
- Maps to system integrations

---

### Phase 10: SOW Generation (Future)

**Goal:** Generate professional Statement of Work document

*Coming in Week 7*

- Aggregates all project data
- Includes technical appendix with system integrations
- Lists requirements by stakeholder
- Provides timeline and estimates
- Exportable to PDF/Word

---

## Current Capabilities (Weeks 1-3B)

### ✅ Fully Functional

1. **Company Management**
   - AI-powered company lookup
   - Company profile creation and editing
   - Company listing and search

2. **Department Configuration**
   - Hierarchical department structure
   - Department types (department, division, agency, etc.)
   - Contact information and resources
   - Tree/list view of organization

3. **Systems Inventory** ⭐ NEW
   - 12 system categories
   - Vendor and version tracking
   - Deployment type (cloud, on-premise, hybrid)
   - Status management (active, legacy, planned, sunset)
   - API availability tracking
   - Integration priority indicators
   - Statistics dashboard
   - Full CRUD operations

4. **Project Setup**
   - Company and department scoping
   - AI-generated dynamic forms
   - Context-aware questionnaires
   - Form response persistence

5. **Stakeholder Questioning**
   - Stakeholder management
   - Role-specific questionnaire generation
   - Seniority-aware prompting
   - Interview status tracking
   - Dynamic form responses

### 🚧 In Progress

- Chat Agent (disabled due to AI SDK v6 migration)

### 📋 Coming Soon

- Discovery Chat (Week 4)
- Technical Architecture Analysis (Week 4)
- Solutions Design (Week 5)
- User Stories Generation (Week 6)
- SOW Generation (Week 7)

---

## Key Workflows

### Quick Start: First Project

```
1. Add Company → 2. Add Departments → 3. Add Systems → 4. Create Project → 5. Add Stakeholders → 6. Conduct Interviews
```

### Systems Integration Planning

```
1. Document all systems in inventory
2. Mark API availability
3. Note integration priorities
4. AI uses this during Solutions Design to propose integrations
```

### Multi-Department Project

```
1. Create company
2. Add all relevant departments
3. Create project scoped to primary department
4. Add stakeholders from multiple departments
5. Interview each with department context
```

---

## Navigation Map

```
Dashboard
├── Companies (/dashboard/companies)
│   ├── Company List
│   └── Company Detail ([id])
│       ├── Company Info
│       ├── Departments Tab
│       │   ├── Department List
│       │   └── Add/Edit Department
│       └── Systems Tab ⭐
│           ├── Systems Inventory
│           ├── Statistics Dashboard
│           └── Add/Edit System
├── Projects (/dashboard/projects)
│   ├── Project List
│   ├── New Project (/new)
│   │   ├── Context (Company, Department, Name)
│   │   ├── AI Form Generation
│   │   └── Project Definition Form
│   └── Project Detail ([id])
│       └── Stakeholders (/stakeholders)
│           ├── Stakeholder List
│           ├── Add/Edit Stakeholder
│           └── Interview ([stakeholderId]/interview)
│               ├── Generate Questionnaire
│               └── Complete Interview Form
└── Settings (/dashboard/settings)
```

---

## Technical Notes

### Data Flow

```
Company
  ↓
Departments (1:many)
  ↓
Systems (1:many)  ← Tracks technical infrastructure
  ↓
Project (1:many)
  ↓
Stakeholders (1:many)
  ↓
Interviews (1:1)  ← AI-generated questionnaires
  ↓
[Future: Discovery → Architecture → Solutions → Stories → SOW]
```

### Database Tables

- `companies` - Client companies
- `departments` - Organizational units
- `systems` ⭐ NEW - Technical infrastructure
- `projects` - Discovery projects
- `dynamic_forms` - AI-generated form schemas
- `stakeholders` - Project stakeholders
- (More tables coming in Weeks 4-7)

### AI Integration Points

1. **Company Lookup**: LLM disambiguates company names
2. **Project Setup**: AI generates context-specific forms
3. **Stakeholder Interviews**: AI generates role-specific questions
4. **[Future] Discovery**: AI conducts conversation
5. **[Future] Architecture**: AI analyzes systems and proposes integrations
6. **[Future] Solutions**: AI designs AI-enabled features
7. **[Future] Stories**: AI generates user stories
8. **[Future] SOW**: AI compiles professional document

---

## Best Practices

### For Consultants

1. **Complete Profile First**
   - Add all departments before creating projects
   - Document all systems for better AI recommendations
   - Mark API availability accurately

2. **System Documentation**
   - Include version numbers for accuracy
   - Note legacy systems that need migration
   - Document integration dependencies

3. **Stakeholder Interviews**
   - Interview diverse roles (executives, technical, end-users)
   - Let AI generate questions, don't skip the process
   - Complete all interviews before moving to next phase

4. **Data Quality**
   - Accurate system inventory = better technical recommendations
   - Complete stakeholder info = better AI questions
   - Detailed responses = better SOW quality

### For Clients

1. **Be Thorough**
   - Provide complete system inventory
   - Include all relevant stakeholders
   - Answer questionnaires completely

2. **Think Long-Term**
   - Document systems being sunset
   - Note planned system additions
   - Consider future scalability

---

## Support & Feedback

- **Documentation**: `/Instructions/implementation_plan.md`
- **Issues**: GitHub Issues
- **Questions**: Contact development team

---

**Last Updated**: January 2026
**Version**: 3B (Systems Inventory Release)
