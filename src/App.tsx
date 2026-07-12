import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { LoginPage } from './pages/LoginPage'
import { DashboardPage } from './pages/DashboardPage'
import { GroupLayout } from './pages/group/GroupLayout'
import { ListsPage } from './pages/group/ListsPage'
import { SpinPage } from './pages/group/SpinPage'
import { EventsPage } from './pages/group/EventsPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename={basename}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/group/:groupId" element={<GroupLayout />}>
              <Route index element={<ListsPage />} />
              <Route path="spin" element={<SpinPage />} />
              <Route path="events" element={<EventsPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
