import {
  $,
  el,
  link,
  recipeURL,
  meals,
  fail,
  read,
  write,
  message,
  params,
  categories,
  days,
} from "./shared.js";
// Keys are local Monday dates, not UTC dates, so Sunday night is never shifted to Monday.
const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function monday(d) {
  const date = new Date(d);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return iso(date);
}
const format = (d) =>
  d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
// ISO weeks follow their Thursday's year, including at New Year.
function weekCode(key) {
  const thu = new Date(key + "T00:00:00Z");
  thu.setUTCDate(thu.getUTCDate() + 3);
  const year = thu.getUTCFullYear(),
    n = 1 + Math.floor((thu - Date.UTC(year, 0, 1)) / 604800000);
  return `${year}-W${String(n).padStart(2, "0")}`;
}
function weekKey(code) {
  const m = /^(\d{4})-W(\d{2})$/.exec(code);
  if (!m || +m[1] < 1000) return null;
  const d = new Date(m[1] + "-01-04T12:00:00");
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + 7 * (Number(m[2]) - 1));
  const key = iso(d);
  return weekCode(key) === code ? key : null;
}
async function start() {
  const recipes = await meals(),
    byId = new Map(recipes.map((m) => [m.id, m]));
  let week = read("selectedWeek", monday(new Date()));
  const input = $("#week"),
    selected = byId.get(params.get("meal") || params.get("recipe"));
  if (!selected && (params.has("meal") || params.has("recipe")))
    message("Recipe not found in this browser. Choose a meal below.");
  if (selected) {
    const form = el("form", null, "panel");
    form.style.flexWrap = "wrap";
    const label = el("label", "Choose a day for " + selected.name),
      select = el("select");
    days.forEach((d) => select.add(new Option(d, d)));
    label.append(select);
    const btn = el("button", "Add " + selected.category.toLowerCase());
    form.append(label, btn);
    input.closest(".panel").after(form);
    form.onsubmit = (e) => {
      e.preventDefault();
      const plan = read("week." + week, {}),
        key = select.value + selected.category;
      if (
        plan[key] &&
        plan[key] !== selected.id &&
        !window.confirm(
          `Replace ${byId.get(plan[key])?.name || "this meal"} on ${select.value}?`,
        )
      )
        return;
      if (save(key, selected.id)) {
        form.remove();
        history.replaceState(null, "", "planner.html");
        render();
      }
    };
  }
  function save(key, id) {
    const plan = read("week." + week, {});
    if (id) plan[key] = id;
    else delete plan[key];
    if (!write("week." + week, plan)) return false;
    message(
      "Plan saved for the week of " +
        format(new Date(week + "T12:00:00")) +
        ".",
    );
    return true;
  }
  function render() {
    input.value = weekCode(week);
    const plan = read("week." + week, {}),
      start = new Date(week + "T12:00:00"),
      end = new Date(start);
    end.setDate(end.getDate() + 6);
    $("#clearWeek").disabled = !Object.keys(plan).length;
    $("#range").textContent = `Monday ${format(start)} – Sunday ${format(end)}`;
    $("#printRange").textContent =
      $("#range").textContent + " · " + input.value;
    const schedule = $("#schedule");
    schedule.replaceChildren();
    let grocery = new Map();
    days.forEach((d, i) => {
      const box = el("section", null, "day"),
        date = new Date(start);
      date.setDate(date.getDate() + i);
      box.append(el("h2", `${d} · ${format(date)}`));
      for (const c of categories) {
        const cell = el("div"),
          label = el("label", c),
          sel = el("select"),
          key = d + c;
        sel.setAttribute("aria-label", `${d} ${c.toLowerCase()}`);
        sel.add(new Option("No meal planned", ""));
        recipes
          .filter((m) => m.category === c)
          .forEach((m) => sel.add(new Option(m.name, m.id)));
        sel.value = plan[key] || "";
        sel.onchange = () => {
          save(key, sel.value);
          render();
          document
            .querySelector(`[aria-label="${sel.getAttribute("aria-label")}"]`)
            .focus();
        };
        label.append(sel);
        cell.append(label);
        const m = byId.get(plan[key]);
        if (m) {
          cell.append(link("View " + m.name, recipeURL(m)));
          for (const ingredient of m.ingredients) {
            const food = ingredient
              .replace(/^[\d¼½¾⅓⅔]+\s*/, "")
              .replace(
                /^(?:g|cups?|tsp|tbsp|slices?|handful|small|large|ripe|plain)\s+(?:of\s+)?/i,
                "",
              )
              .toLowerCase();
            if (!grocery.has(food)) grocery.set(food, new Map());
            const entries = grocery.get(food);
            entries.set(ingredient, (entries.get(ingredient) || 0) + 1);
          }
        }
        box.append(cell);
      }
      schedule.append(box);
    });
    $("#groceries").replaceChildren();
    $("#printList").disabled = !grocery.size;
    if (!grocery.size)
      $("#groceries").append(
        el("li", "Choose a meal above to start your shopping list."),
      );
    for (const [, entries] of [...grocery].sort(([a], [b]) =>
      a.localeCompare(b),
    )) {
      $("#groceries").append(
        el(
          "li",
          [...entries].map(([s, n]) => (n > 1 ? `${s} × ${n}` : s)).join(" + "),
        ),
      );
    }
  }
  $("#clearWeek").onclick = () => {
    if (
      !window.confirm(
        `Clear all planned meals for ${$("#range").textContent}? Other weeks and favorites will stay saved.`,
      )
    )
      return;
    if (write("week." + week, {})) {
      render();
      message("This week’s meals and shopping list have been cleared.");
      input.focus();
    }
  };
  $("#printList").onclick = () => window.print();
  input.oninput = () => input.setCustomValidity("");
  input.onchange = () => {
    const next = weekKey(input.value);
    input.setCustomValidity(
      next ? "" : "Choose a valid week, for example 2026-W01.",
    );
    if (!next || !input.validity.valid) {
      input.reportValidity();
      return;
    }
    week = next;
    if (write("selectedWeek", week)) message("Showing the selected week.");
    render();
  };
  render();
}
start().catch(fail);
