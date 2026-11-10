import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthContext'
import { BottomNav } from './components/BottomNav'
import { Toaster } from './components/Toast'
import Auth from './pages/Auth'
import Wardrobe from './pages/Wardrobe'

// Pantallas cargadas bajo demanda
const AddGarment = lazy(() => import('./pages/AddGarment'))
const Generator = lazy(() => import('./pages/Generator'))
const Favorites = lazy(() => import('./pages/Favorites'))
const Settings = lazy(() => import('./pages/Settings'))

function Loading() {
  return <div className="center-screen">Cargando…</div>
}

/** Rutas privadas: requieren sesión iniciada */
function RequireAuth() {
  const { user, loading } = useAuth()
  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}

function PublicOnly() {
  const { user, loading } = useAuth()
  if (loading) return <Loading />
  if (user) return <Navigate to="/" replace />
  return <Outlet />
}

/** Pantallas con barra de navegación inferior */
function TabsLayout() {
  return (
    <main className="app">
      <Suspense fallback={null}>
        <Outlet />
      </Suspense>
      <BottomNav />
    </main>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route element={<PublicOnly />}>
              <Route path="/login" element={<Auth mode="login" />} />
              <Route path="/registro" element={<Auth mode="register" />} />
            </Route>
            <Route element={<RequireAuth />}>
              <Route element={<TabsLayout />}>
                <Route index element={<Wardrobe />} />
                <Route path="/generador" element={<Generator />} />
                <Route path="/favoritos" element={<Favorites />} />
                <Route path="/ajustes" element={<Settings />} />
              </Route>
              <Route path="/prendas/nueva" element={<AddGarment />} />
              <Route path="/prendas/:id" element={<AddGarment />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <Toaster />
      </BrowserRouter>
    </AuthProvider>
  )
}
