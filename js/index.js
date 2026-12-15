import {
  $,
  el,
  link,
  image,
  recipeURL,
  meals,
  fail,
  favorites,
  categories,
} from "./shared.js";
async function start() {
  let recipes = await meals();
  let filter = "All meals";
  function render() {
    const items = recipes.filter(
      (m) =>
        filter === "All meals" ||
        filter === m.category ||
        (filter === "Favorite" && favorites().includes(m.id)),
    );
    $("#cards").replaceChildren();
    $("#count").textContent =
      `${items.length} recipe${items.length === 1 ? "" : "s"}`;
    for (const m of items) {
      const card = el("article", null, "card"),
        a = link("", recipeURL(m)),
        body = el("div", null, "cardbody"),
        meta = el("div", null, "meta");
      meta.append(el("span", m.category), el("span", `${m.minutes} min`));
      body.append(
        meta,
        el("h3", m.name),
        el("p", m.description),
        el("span", "View recipe →", "read"),
      );
      const img = image(m);
      a.append(img, body);
      card.append(a);
      $("#cards").append(card);
    }
    if (!items.length)
      $("#cards").append(
        el(
          "p",
          "No favorite yet. Open a recipe and choose “Save as favorite” to keep it here.",
        ),
      );
  }
  function choose(value, jump = false) {
    filter = value;
    if (categories.includes(value)) $("#category").value = value;
    document
      .querySelectorAll("[data-filter]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.filter === value)),
      );
    $("#results").textContent = categories.includes(value)
      ? `${value} recipes`
      : value === "Favorite"
        ? "Favorite recipes"
        : "Recipe notebook";
    render();
    if (jump) $("#results").focus();
  }
  document
    .querySelectorAll("[data-filter]")
    .forEach((b) => (b.onclick = () => choose(b.dataset.filter)));
  $("#category").onchange = (e) => choose(e.target.value);
  $("#pick").onsubmit = (e) => {
    e.preventDefault();
    choose($("#category").value, true);
  };
  const initial = new URLSearchParams(location.search).get("category");
  choose(categories.includes(initial) ? initial : "All meals");
  window.addEventListener("pageshow", async (e) => {
    if (e.persisted) {
      recipes = await meals();
      render();
    }
  });
}
start().catch(fail);
