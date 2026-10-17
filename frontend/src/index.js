import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import ErrorBoundary from "./ErrorBoundary";
import { initialiserInstallation } from "./services/installation";
import { initialiserTableauxMobiles } from "./services/tableauxMobiles";
import { initialiserEcranMobile } from "./services/ecranMobile";

initialiserInstallation();
initialiserTableauxMobiles();
initialiserEcranMobile();

const root = ReactDOM.createRoot(document.getElementById("root"));

// Version avec ErrorBoundary pour capturer les erreurs critiques
root.render(
 <ErrorBoundary>
 <App />
 </ErrorBoundary>
);
