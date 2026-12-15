import {
  $,
  el,
  link,
  image,
  meals,
  fail,
  favorites,
  write,
  message,
  params,
  list,
} from "./shared.js";
async function start() {
  const m = (await meals()).find((m) => m.id === params.get("id"));
  const root = $("#detail");
  if (!m) {
    root.append(
      el("h1", "Recipe not found"),
      link("Browse all meals", "index.html#library"),
    );
    return;
  }
  document.title = m.name + " | What Should I Eat?";
  const wrap = el("div", null, "recipegrid"),
    intro = el("section"),
    btn = el("button", null, "secondary");
  function refresh() {
    const active = favorites().includes(m.id);
    btn.textContent = active ? "Remove favorite" : "Save as favorite";
    btn.setAttribute("aria-pressed", String(active));
  }
  refresh();
  btn.onclick = () => {
    const old = favorites(),
      next = !old.includes(m.id);
    if (
      write(
        "favorites",
        next ? [...old, m.id] : old.filter((id) => id !== m.id),
      )
    ) {
      refresh();
      message(
        next
          ? "Saved. Find this recipe under Favorite in the notebook."
          : "Favorite removed.",
      );
    }
  };
  const controls = el("div", null, "controls");
  controls.append(
    link(
      "Add to week plan →",
      "planner.html?meal=" + encodeURIComponent(m.id),
      "action",
    ),
    btn,
  );
  intro.append(
    el(
      "span",
      `${m.category.toUpperCase()} · ${m.minutes} MIN · SERVES 1`,
      "kicker",
    ),
    el("h1", m.name),
    el("p", m.description),
    controls,
    el("small", "Favorites and weekly plans stay in this browser."),
  );
  wrap.append(image(m), intro);
  const content = el("div", null, "recipegrid");
  const ing = el("section"),
    method = el("section");
  ing.append(el("h2", "Ingredients"), list(m.ingredients));
  method.append(el("h2", "Preparation"), list(m.steps, "ol"));
  content.append(ing, method);
  root.append(wrap, content);
}
start().catch(fail);
