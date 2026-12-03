import { Navigate, Route, Routes } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { ADMIN_NAV, Need } from './AdminLayout';
import Overview from './Overview';
import Users from './Users';
import Roles from './Roles';
import Orgs from './Orgs';
import Contracts from './Contracts';
import Finance from './Finance';
import Content from './Content';
import Announcements from './Announcements';
import Audit from './Audit';
import SettingsPage from './SettingsPage';

// Every admin screen is wrapped in a permission guard; the index falls back to the first allowed screen.
export default function AdminRoutes() {
  const { can } = useAdmin();
  const first = ADMIN_NAV.find((n) => can(n.perm));
  return (
    <Routes>
      <Route index element={can('dashboard.view') ? <Overview /> : first ? <Navigate to={first.to} replace /> : <Need perm="dashboard.view" />} />
      <Route path="users" element={<Need perm="users.view"><Users key="all" /></Need>} />
      <Route path="staff" element={<Need perm="staff.manage"><Users key="staff" scope="staff" /></Need>} />
      <Route path="roles" element={<Need perm="roles.manage"><Roles /></Need>} />
      <Route path="orgs" element={<Need perm="orgs.manage"><Orgs /></Need>} />
      <Route path="contracts" element={<Need perm="contracts.manage"><Contracts /></Need>} />
      <Route path="finance" element={<Need perm="finance.view"><Finance /></Need>} />
      <Route path="content" element={<Need perm="content.moderate"><Content /></Need>} />
      <Route path="announcements" element={<Need perm="announcements.manage"><Announcements /></Need>} />
      <Route path="audit" element={<Need perm="audit.view"><Audit /></Need>} />
      <Route path="settings" element={<Need perm="settings.manage"><SettingsPage /></Need>} />
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
