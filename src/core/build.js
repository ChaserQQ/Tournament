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
    version: 308,
    label: "BUILD v308 LIVE HANDLER CLEANUP",
    title: "MINI4WD TOURNAMENT MAKER - v308 LIVE HANDLER CLEANUP",
    rulesChanged: false,
    assets: Object.freeze({
      config: 307,
      build: 308,
      core: 303,
      metrics: 306,
      app: 308,
      css: 307,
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
