import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";

const root = ReactDOM.createRoot(document.getElementById("root"));

// Version simple - pas de StrictMode pour éviter ResizeObserver
root.render(<App />);
