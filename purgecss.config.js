module.exports = {
  content: ["_site/**/*.html", "_site/**/*.js"],
  css: ["_site/assets/css/*.css"],
  safelist: ["route", "expanded", "data-theme", "open", "hidden", "aria-current", "aria-pressed", "data-zoom", "data-filter"],
  output: "_site/assets/css/",
  skippedContentGlobs: ["_site/assets/**/*.html"],
};
