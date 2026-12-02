import DailyForge from "./components/DailyForge";
import { SaveGate } from "./components/SaveGate";
import { createRoot } from "react-dom/client";
import App from "./App";
import { GameContext, useEngineProvider } from "./hooks/useGameEngine";
import "./styles.css";
function Root() {
  const engine = useEngineProvider();
  return (
    <GameContext.Provider value={engine}>
      <App />
    </GameContext.Provider>
  );
}
createRoot(document.getElementById("root")!).render(
  new URLSearchParams(location.search).has("daily") ? (
    <DailyForge />
  ) : (
    <SaveGate>
      <Root />
    </SaveGate>
  ),
);
