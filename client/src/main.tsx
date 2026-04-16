import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const msg = event.reason?.message || String(event.reason || '');
    if (msg.includes('wss://localhost:undefined') || msg.includes("Failed to construct 'WebSocket'")) {
      event.preventDefault();
      return;
    }
  });
}

createRoot(document.getElementById("root")!).render(<App />);
