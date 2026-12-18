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
    version: 314,
    label: "BUILD v314 OPERATOR VIEWS",
    title: "MINI4WD TOURNAMENT MAKER - v314 OPERATOR VIEWS",
    rulesChanged: false,
    assets: Object.freeze({
      config: 309,
      build: 314,
      core: 303,
      metrics: 306,
      app: 314,
      css: 314,
      operatorMobileCss: 314,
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
