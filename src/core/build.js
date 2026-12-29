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
    version: 317,
    label: "BUILD v317 RACE CONTROL",
    title: "MINI4WD TOURNAMENT MAKER - v317 RACE CONTROL",
    rulesChanged: false,
    assets: Object.freeze({
      config: 309,
      build: 317,
      core: 317,
      metrics: 306,
      app: 317,
      css: 317,
      operatorMobileCss: 317,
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
