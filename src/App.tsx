import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ROUTES } from './routes';
import { AppLayout } from './components/Layout/AppLayout';
import { ToastProvider } from './components/shared/Toast';
import { UiProvider } from './components/shared/UiProvider';
import BrowsePage from './pages/BrowsePage';
import MyStuffPage from './pages/MyStuffPage';
import DashboardPage from './pages/DashboardPage';
import ItemDetailPage from './pages/ItemDetailPage';
import ProfilePage from './pages/ProfilePage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <UiProvider>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path={ROUTES.browse} element={<BrowsePage />} />
              <Route path={ROUTES.myStuff} element={<MyStuffPage />} />
              <Route path={ROUTES.dashboard} element={<DashboardPage />} />
              <Route path={ROUTES.item} element={<ItemDetailPage />} />
              <Route path={ROUTES.user} element={<ProfilePage />} />
              <Route path="*" element={<Navigate to={ROUTES.browse} replace />} />
            </Route>
          </Routes>
        </UiProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
