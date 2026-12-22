import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import Router from "./Router.tsx";

// Scrolling over a focused number input changes its value, which could alter
// a reading unnoticed. Leaving the input first makes the page scroll instead.
document.addEventListener(
  "wheel",
  ({ target }) => {
    if (target instanceof HTMLInputElement && target.type === "number") {
      target.blur();
    }
  },
  { passive: true },
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Router />
  </StrictMode>,
);
