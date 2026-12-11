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
    version: 309,
    label: "BUILD v309 RACE OPERATIONS UI",
    title: "MINI4WD TOURNAMENT MAKER - v309 RACE OPERATIONS UI",
    rulesChanged: false,
    assets: Object.freeze({
      config: 309,
      build: 309,
      core: 303,
      metrics: 306,
      app: 309,
      css: 309,
      operatorMobileCss: 307,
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
