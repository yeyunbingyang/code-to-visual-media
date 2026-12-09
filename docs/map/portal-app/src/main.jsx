import React from "react";
import { createRoot } from "react-dom/client";
import NeuralPortalApp from "./NeuralPortalApp.jsx";

window.mountNeuralPortalReact = function mountNeuralPortalReact(container, bridgeHooks) {
  const data = window.PROJECT_MAP_DATA;
  const guidesMap = window.PROJECT_PRODUCTION_GUIDES || {};
  if (!container || !data) return null;
  const root = createRoot(container);
  root.render(<NeuralPortalApp data={data} guidesMap={guidesMap} bridgeHooks={bridgeHooks} />);
  return root;
};
