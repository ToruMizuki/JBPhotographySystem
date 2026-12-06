import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import PublicLayout from "./components/PublicLayout";
import { Loading } from "./components/ui";
import Book from "./pages/Book";
import Estimate from "./pages/Estimate";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import Packages from "./pages/Packages";
import PrintOrder from "./pages/PrintOrder";
import PrintRates from "./pages/PrintRates";
import Track from "./pages/Track";
import PackageDetails from "./pages/PackageDetails";
// The admin area is loaded on demand, so public visitors never download staff code.
const AdminArea = lazy(() => import("./admin/AdminArea"));

function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="book" element={<Book />} />
        <Route path="packages" element={<Packages />} />
        <Route path="estimate" element={<Estimate />} />
        <Route path="print" element={<PrintOrder />} />
        <Route path="rates" element={<PrintRates />} />
        <Route path="track/:code?" element={<Track />} />
        <Route path="*" element={<NotFound />} />
                <Route path="packages/:packageId" element={<PackageDetails />} />
      </Route>
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<Loading label="Loading the staff area..." />}>
            <AdminArea />
          </Suspense>
        }
      />
    </Routes>
  );
}

export default App;
