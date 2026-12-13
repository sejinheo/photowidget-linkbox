import { Route, Routes } from 'react-router'
import HomePage from './pages/HomePage'
import SharePage from './pages/SharePage'
import SettingsPage from './pages/SettingsPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/share" element={<SharePage />} />
      <Route path="/settings" element={<SettingsPage />} />
    </Routes>
  )
}
