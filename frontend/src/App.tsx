import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router';
import { AuthProvider } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';

// Layouts
import DashboardLayout from './layouts/DashboardLayout';
import AuthLayout from './layouts/AuthLayout';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Dashboard Pages
import Dashboard from './pages/dashboard/Dashboard';
import PatientList from './pages/patients/PatientList';
import PatientDetail from './pages/patients/PatientDetail';
import Teleconsultation from './pages/teleconsultation/Teleconsultation';
import OfflineSync from './pages/offline-sync/OfflineSync';
import PharmacyInventory from './pages/inventory/PharmacyInventory';
import IoTDevices from './pages/iot/IoTDevices';
import IoTSimulator from './pages/iot/IoTSimulator';
import Alerts from './pages/alerts/Alerts';
import Appointments from './pages/appointments/Appointments';

// Guard components
import ProtectedRoute from './Components/ProtectedRoute';

function App() {
  return (
    <Router>
      <AuthProvider>
        <SocketProvider>
          <Routes>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>

            <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/patients" element={<PatientList />} />
              <Route path="/patients/:id" element={<PatientDetail />} />
              <Route path="/teleconsultations" element={<Teleconsultation />} />
              <Route path="/offline-sync" element={<OfflineSync />} />
              <Route path="/inventory" element={<PharmacyInventory />} />
              <Route path="/alerts" element={<Alerts />} />
              <Route path="/appointments" element={<Appointments />} />
              <Route path="/iot-devices" element={<IoTDevices />} />
              <Route path="/iot-simulator" element={<IoTSimulator />} />
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
            </Route>
            
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </SocketProvider>
      </AuthProvider>
    </Router>
  );
}


export default App;
