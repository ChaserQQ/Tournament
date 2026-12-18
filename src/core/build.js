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
    version: 313,
    label: "BUILD v313 RACE CONSOLE",
    title: "MINI4WD TOURNAMENT MAKER - v313 RACE CONSOLE",
    rulesChanged: false,
    assets: Object.freeze({
      config: 309,
      build: 313,
      core: 303,
      metrics: 306,
      app: 313,
      css: 313,
      operatorMobileCss: 313,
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
