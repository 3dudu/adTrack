import { Routes, Route, Navigate } from 'react-router-dom';
import AdminLayout from '../components/Layout';
import Login from '../pages/Login';
import Dashboard from '../pages/Dashboard';
import Games from '../pages/Games';
import Networks from '../pages/Networks';
import Channels from '../pages/Channels';
import Rules from '../pages/Rules';
import AttributionResults from '../pages/AttributionResults';
import Stats from '../pages/Stats';

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<AdminLayout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="games" element={<Games />} />
        <Route path="networks" element={<Networks />} />
        <Route path="channels" element={<Channels />} />
        <Route path="games/:gameId/rules" element={<Rules />} />
        <Route path="attribution-results" element={<AttributionResults />} />
        <Route path="stats" element={<Stats />} />
      </Route>
    </Routes>
  );
}
