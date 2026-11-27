import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { applyTheme, getStoredTheme } from "./theme";
import "./styles.css";

applyTheme(getStoredTheme());

const rootElement = document.getElementById("root");

if (rootElement === null) {
  throw new Error("Не найден корневой элемент приложения");
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
