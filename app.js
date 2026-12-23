(function () {
  const stage = document.getElementById("stage");
  const toReception = document.getElementById("toReception");
  const toChat = document.getElementById("toChat");
  const backBtn = document.getElementById("backBtn");

  function route() {
    const view = (location.hash.replace(/^#\/?/, "") || "chat").split("?")[0];
    stage.classList.toggle("show-reception", view === "reception");
    if (view !== "reception") window.scrollTo(0, 0);
  }
  toReception.addEventListener("click", () => { location.hash = "#/reception"; });
  toChat.addEventListener("click", (e) => { e.preventDefault(); location.hash = "#/chat"; });
  backBtn.addEventListener("click", () => { location.hash = "#/chat"; });
  window.addEventListener("hashchange", route);
  route();

  Sync.start();
  ChatUI.greet();
})();
