import { TooltipProvider } from "@radix-ui/react-tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { ProfileAwareThemeProvider } from "./contexts/ProfileAwareThemeProvider";
import { ProtectedRoute } from "./components/ProtectedRoute";
import AuthCallback from "./pages/AuthCallback";
import Home from "./pages/Home";
import Conversation from "./pages/Conversation";
import Document from "./pages/Document";
import SharePage from "./pages/SharePage";
import Settings from "./pages/Settings";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ProfileAwareThemeProvider>
      <TooltipProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/s/:token" element={<SharePage />} />
            {/* Protected routes */}
            <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />
            <Route path="/conversation" element={<ProtectedRoute><Conversation /></ProtectedRoute>} />
            <Route path="/document" element={<ProtectedRoute><Document /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <Toaster richColors position="top-right" />
        </BrowserRouter>
      </TooltipProvider>
    </ProfileAwareThemeProvider>
  </QueryClientProvider>
);

export default App;
