// ── Firebase App Check MUST be initialized before any Firebase service call ──
// Import order matters: appCheck imports firebase.ts (initializeApp) and
// registers App Check before React renders anything that could trigger AI calls.
import { initCivicLensAppCheck } from "@/lib/appCheck";
initCivicLensAppCheck();
// ────────────────────────────────────────────────────────────────────────────

import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);
