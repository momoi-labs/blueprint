const params = new URLSearchParams(window.location.search);

if (params.has("phone-frame")) {
  void import("./phone-frame");
} else if (params.has("frame")) {
  void import("./standalone-app");
} else {
  void import("./gallery-app");
}
