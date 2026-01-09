// Departments Feature - Public API
// Exports all types, components, and actions for departments/agencies

// Types
export * from './types';

// Components
export { DepartmentFormDialog } from './components/department-form-dialog';
export { DepartmentListPanel } from './components/department-list-panel';
export { DepartmentSelector } from './components/department-selector';

// Actions
export {
  getDepartmentsAction,
  createDepartmentAction,
  updateDepartmentAction,
  deleteDepartmentAction,
} from './actions/department-actions';
