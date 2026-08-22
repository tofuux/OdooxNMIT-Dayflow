import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { DemoAuthProvider } from "./context/DemoAuthContext";
import { WorkspaceSessionProvider } from "./context/WorkspaceSessionContext";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <DemoAuthProvider>
        <WorkspaceSessionProvider>
          <App />
        </WorkspaceSessionProvider>
      </DemoAuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);