import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { ConsoleLayout } from "./layouts/ConsoleLayout";
import { RequireSession } from "./layouts/RequireSession";
import { AccountSettingsPage } from "./pages/AccountSettingsPage";
import { CategoriesPage } from "./pages/CategoriesPage";
import { ChartsDurationPage } from "./pages/ChartsDurationPage";
import { ChartsForecastPage } from "./pages/ChartsForecastPage";
import { ProductsPage } from "./pages/ProductsPage";
import { SchemeDetailPage } from "./pages/SchemeDetailPage";
import { SchemesPage } from "./pages/SchemesPage";
import { ChartsKeyboardPage } from "./pages/ChartsKeyboardPage";
import { ChartsLinePage } from "./pages/ChartsLinePage";
import { ChartsMixPage } from "./pages/ChartsMixPage";
import { ChartsTimelinePage } from "./pages/ChartsTimelinePage";
import { DepartmentsPage } from "./pages/DepartmentsPage";
import { DictionariesPage } from "./pages/DictionariesPage";
import { ImportsPage } from "./pages/ImportsPage";
import { TrashPage } from "./pages/TrashPage";
import { WorkflowBuilderPage } from "./pages/WorkflowBuilderPage";
import { JobsPage } from "./pages/JobsPage";
import { LoginPage } from "./pages/LoginPage";
import { MenusPage } from "./pages/MenusPage";
import { MissingPage } from "./pages/MissingPage";
import { ScheduleBoardPage } from "./pages/ScheduleBoardPage";
import { PermissionsPage } from "./pages/PermissionsPage";
import { PmBoardDndKitPage } from "./pages/pm/PmBoardDndKitPage";
import { PmBoardJiraPage } from "./pages/pm/PmBoardJiraPage";
import { PmBoardPage } from "./pages/pm/PmBoardPage";
import { PmGanttPage } from "./pages/pm/PmGanttPage";
import { PmOverviewPage } from "./pages/pm/PmOverviewPage";
import { PmProjectsPage } from "./pages/pm/PmProjectsPage";
import { PmWeeklyPage } from "./pages/pm/PmWeeklyPage";
import { RolesPage } from "./pages/RolesPage";
import { StatsPage } from "./pages/StatsPage";
import { SystemLogsPage } from "./pages/SystemLogsPage";
import { SystemSettingsPage } from "./pages/SystemSettingsPage";
import { UsersPage } from "./pages/UsersPage";
import { WorkersPage } from "./pages/WorkersPage";
import { ThemeRoot } from "./theme/ThemeRoot";

export function App() {
  return (
    <ThemeRoot>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<RequireSession />}>
            <Route element={<ConsoleLayout />}>
              <Route path="/" element={<Navigate to="/stats" replace />} />
              <Route path="/stats" element={<StatsPage />} />
              <Route path="/board" element={<ScheduleBoardPage />} />
              <Route path="/data" element={<Navigate to="/jobs?record=api" replace />} />
              <Route path="/jobs" element={<JobsPage />} />
              <Route path="/data/categories" element={<CategoriesPage />} />
              <Route path="/data/products" element={<ProductsPage />} />
              <Route path="/data/schemes" element={<SchemesPage />} />
              <Route path="/data/schemes/:id" element={<SchemeDetailPage />} />
              <Route path="/data/imports" element={<ImportsPage />} />
              <Route path="/data/dictionaries" element={<DictionariesPage />} />
              <Route path="/data/trash" element={<TrashPage />} />
              <Route path="/data/workflow" element={<WorkflowBuilderPage />} />
              <Route path="/pm" element={<Navigate to="/pm/projects" replace />} />
              <Route path="/pm/projects" element={<PmProjectsPage />} />
              <Route path="/pm/gantt" element={<PmGanttPage />} />
              <Route path="/pm/overview" element={<PmOverviewPage />} />
              <Route path="/pm/board" element={<PmBoardPage />} />
              <Route path="/pm/board-dndkit" element={<PmBoardDndKitPage />} />
              <Route path="/pm/board-jira" element={<PmBoardJiraPage />} />
              <Route path="/pm/weekly" element={<PmWeeklyPage />} />
              <Route path="/charts" element={<Navigate to="/charts/keyboard" replace />} />
              <Route path="/charts/keyboard" element={<ChartsKeyboardPage />} />
              <Route path="/charts/line-group" element={<Navigate to="/charts/line" replace />} />
              <Route path="/charts/line" element={<ChartsLinePage />} />
              <Route path="/charts/forecast" element={<ChartsForecastPage />} />
              <Route path="/charts/mix" element={<ChartsMixPage />} />
              <Route path="/charts/duration" element={<ChartsDurationPage />} />
              <Route path="/charts/timeline" element={<ChartsTimelinePage />} />
              <Route path="/workers" element={<WorkersPage />} />
              <Route path="/system" element={<Navigate to="/system/settings" replace />} />
              <Route path="/system/settings" element={<SystemSettingsPage />} />
              <Route path="/system/menus" element={<MenusPage />} />
              <Route path="/settings" element={<Navigate to="/settings/users" replace />} />
              <Route path="/settings/users" element={<UsersPage />} />
              <Route path="/settings/roles" element={<RolesPage />} />
              <Route path="/settings/permissions" element={<PermissionsPage />} />
              <Route path="/settings/departments" element={<DepartmentsPage />} />
              <Route path="/logs" element={<Navigate to="/logs/system" replace />} />
              <Route path="/logs/system" element={<SystemLogsPage />} />
              <Route path="/account/settings" element={<AccountSettingsPage />} />
              <Route path="*" element={<MissingPage />} />
            </Route>
          </Route>
        </Routes>
      </HashRouter>
    </ThemeRoot>
  );
}
