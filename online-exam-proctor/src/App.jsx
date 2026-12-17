
import { lazy, Suspense } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import { AuthProvider } from "./context/AuthProvider";

// Keep the landing page available immediately
import Home from "./pages/Home";

// ===============================
// Lazy-loaded Authentication Pages
// ===============================

const Signup = lazy(() =>
  import("./pages/Signup")
);

const StudentSignin = lazy(() =>
  import("./pages/studentsignin")
);

const TeacherSignin = lazy(() =>
  import("./pages/teachersignin")
);

// ===============================
// Lazy-loaded Dashboards
// ===============================

const StudentDashboard = lazy(() =>
  import("./pages/StudentDashboard")
);

const TeacherDashboard = lazy(() =>
  import("./pages/TeacherDashboard")
);

const Profile = lazy(() =>
  import("./pages/Profile")
);

// ===============================
// Lazy-loaded Classroom
// ===============================

const ClassroomLayout = lazy(() =>
  import("./components/ClassroomLayout")
);

// ===============================
// Lazy-loaded Examination Pages
// ===============================

const ExamPage = lazy(() =>
  import("./pages/ExamPage")
);

const ExamPreview = lazy(() =>
  import("./pages/ExamPreview")
);

const ExamResults = lazy(() =>
  import("./pages/ExamResults")
);

const AttemptView = lazy(() =>
  import("./pages/AttemptView")
);

const StudentAttemptView = lazy(() =>
  import("./pages/StudentAttemptView")
);

const StudentResults = lazy(() =>
  import("./pages/StudentResults")
);

// ===============================
// Lazy-loaded Violation Pages
// ===============================

const ViolationMonitor = lazy(() =>
  import("./pages/ViolationMonitor")
);

const ExamViolationDetails = lazy(() =>
  import("./pages/ExamViolationDetails")
);

// ===============================
// Loading Fallback
// ===============================

function PageLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        boxSizing: "border-box",
        fontFamily: "inherit",
        fontSize: "15px",
        textAlign: "center",
      }}
    >
      Loading page...
    </div>
  );
}

// ===============================
// Application Routes
// ===============================

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Public Pages */}

            <Route
              path="/"
              element={<Home />}
            />

            <Route
              path="/home"
              element={<Home />}
            />

            <Route
              path="/studentsignin"
              element={<StudentSignin />}
            />

            <Route
              path="/teachersignin"
              element={<TeacherSignin />}
            />

            <Route
              path="/signup"
              element={<Signup />}
            />

            {/* Dashboards */}

            <Route
              path="/studentdashboard"
              element={<StudentDashboard />}
            />

            <Route
              path="/teacherdashboard"
              element={<TeacherDashboard />}
            />

            <Route
              path="/profile"
              element={<Profile />}
            />

            {/* Classroom */}

            <Route
              path="/classroom/:code"
              element={<ClassroomLayout />}
            />

            {/* Violation Monitoring */}

            <Route
              path="/teacher/violations/:examId"
              element={<ViolationMonitor />}
            />

            <Route
              path="/classroom/:code/violations/:examId"
              element={<ExamViolationDetails />}
            />

            {/* Examinations */}

            <Route
              path="/exam/:id"
              element={<ExamPage />}
            />

            <Route
              path="/exam-preview/:id"
              element={<ExamPreview />}
            />

            <Route
              path="/exam-results/:examId"
              element={<ExamResults />}
            />

            {/* Results */}

            <Route
              path="/attempt/:attemptId"
              element={<AttemptView />}
            />

            <Route
              path="/result/:attemptId"
              element={<StudentAttemptView />}
            />

            <Route
              path="/student/results"
              element={<StudentResults />}
            />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
