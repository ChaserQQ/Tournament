(function(){
  "use strict";

  const surfaces = [
    "operator",
    "admin-accounts",
    "admin-matches",
    "dashboard",
    "player-management",
    "mobile-live",
    "tv-live",
    "live-lobby",
    "login",
    "restricted",
    "print",
    "error"
  ];

  const meta = Object.freeze({
    version: 311,
    label: "BUILD v311 RACE WORKBENCH",
    title: "MINI4WD TOURNAMENT MAKER - v311 RACE WORKBENCH",
    rulesChanged: false,
    assets: Object.freeze({
      config: 309,
      build: 311,
      core: 303,
      metrics: 306,
      app: 311,
      css: 311,
      operatorMobileCss: 311,
      og: 51
    }),
    surfaces: Object.freeze(surfaces)
  });

  window.MINI4WD_BUILD_META = meta;
  if (typeof document !== "undefined" && document.documentElement) {
    document.documentElement.setAttribute("data-build-version", String(meta.version));
    document.documentElement.setAttribute("data-build-label", meta.label);
  }
})();
