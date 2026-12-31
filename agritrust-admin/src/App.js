import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import RegisterFarmer from "./pages/RegisterFarmer";
import RegisterSuccess from "./pages/RegisterSuccess";
import RegisterError from "./pages/RegisterError";
import FarmerProfile from "./pages/FarmerProfile";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/register-farmer" element={<RegisterFarmer />} />
        <Route path="/register-success" element={<RegisterSuccess />} />
        <Route path="/register-error" element={<RegisterError />} />
        <Route path="/farmers/:farmerId" element={<FarmerProfile />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
