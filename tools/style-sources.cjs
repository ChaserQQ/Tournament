"use strict";

// Shared styles load first. Responsive operator controls load after the screen styles.
module.exports = [
  ["src/styles/app.css", "css"],
  ["src/styles/operator.css", "css"],
  ["src/styles/management.css", "css"],
  ["src/styles/live.css", "css"],
  ["src/styles/components.css", "css"],
  ["src/styles/operator-mobile.css", "operatorMobileCss"],
  ["src/styles/operator-views.css", "css"]
];
