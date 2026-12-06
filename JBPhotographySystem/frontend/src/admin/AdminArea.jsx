import { Navigate, Route, Routes } from "react-router-dom";
import AdminLogin from "../components/AdminLogin";
import AdminRegister from "../components/AdminRegister";
import { AuthProvider } from "../context/AuthProvider";
import AdminLayout from "./AdminLayout";
import Dashboard from "./Dashboard";
import ManageBookings from "./ManageBookings";
import ManagePackages from "./ManagePackages";
import ManagePrintMaterials from "./ManagePrintMaterials";
import ManagePrintOrders from "./ManagePrintOrders";
import ManageQuotations from "./ManageQuotations";
import ManageSlots from "./ManageSlots";

export default function AdminArea() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="login" element={<AdminLogin />} />
        <Route path="register" element={<AdminRegister />} />
        <Route element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="bookings" element={<ManageBookings />} />
          <Route path="slots" element={<ManageSlots />} />
          <Route path="packages" element={<ManagePackages />} />
          <Route path="quotations" element={<ManageQuotations />} />
          <Route path="print-orders" element={<ManagePrintOrders />} />
          <Route path="print-materials" element={<ManagePrintMaterials />} />
        </Route>
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AuthProvider>
  );
}
