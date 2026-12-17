import { createRoot } from "react-dom/client";
import "@fontsource-variable/manrope";
import "@fontsource-variable/playfair-display";
import "./app.css";
import { App } from "./app";
import { startIntro } from "./intro";
import { startNative } from "./native";
import { startPush } from "./push";

startIntro();
startNative();
startPush();
createRoot(document.getElementById("root")!).render(<App />);
