import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Reflections from './pages/Reflections'
import Events from './pages/Events'
import ParkingLot from './pages/ParkingLot'
import Accountability from './pages/Accountability'
import Retreat from './pages/Retreat'
import Members from './pages/Members'
import Attendance from './pages/Attendance'
import Constitution from './pages/Constitution'

function ProtectedRoutes() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-400 text-sm">Loading...</div>
      </div>
    )
  }

  if (!user) return <Login />

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/reflections" element={<Reflections />} />
        <Route path="/events" element={<Events />} />
        <Route path="/parking-lot" element={<ParkingLot />} />
        <Route path="/accountability" element={<Accountability />} />
        <Route path="/retreat" element={<Retreat />} />
        <Route path="/members" element={<Members />} />
        <Route path="/attendance" element={<Attendance />} />
        <Route path="/constitution" element={<Constitution />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ProtectedRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
