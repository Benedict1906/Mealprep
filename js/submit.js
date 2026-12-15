import {
  $,
  el,
  list,
  ideas,
  recipeURL,
  link,
  write,
  message,
} from "./shared.js";
const form = $("#idea"),
  fields = form.elements;
function render() {
  const box = $("#latest");
  box.replaceChildren();
  const all = ideas();
  if (!all.length)
    box.append(
      el(
        "p",
        "Your notebook is ready. Save your first idea and it will appear here.",
      ),
    );
  for (const m of all) {
    const card = el("article", null, "card");
    card.append(
      el("small", m.category),
      el("h3", m.name),
      link("View recipe", recipeURL(m)),
      el("p"),
      link(
        "Browse " + m.category.toLowerCase() + " recipes",
        "index.html?category=" + encodeURIComponent(m.category) + "#library",
      ),
    );
    box.append(card);
  }
}
function validate() {
  fields.name.setCustomValidity(
    fields.name.value.trim().length < 3
      ? "Use at least three characters for the meal name."
      : "",
  );
  fields.ingredients.setCustomValidity(
    fields.ingredients.value.split("\n").filter((s) => s.trim()).length < 2
      ? "Enter at least two ingredients on separate lines."
      : "",
  );
  fields.steps.setCustomValidity(
    fields.steps.value.trim().length < 15
      ? "Describe your preparation in at least 15 characters."
      : "",
  );
}
form.addEventListener("input", validate);
form.onsubmit = (e) => {
  e.preventDefault();
  validate();
  if (!form.reportValidity()) return;
  const idea = {
    id: "idea-" + Date.now().toString(36),
    description: "From your private notebook.",
    minutes: Number(fields.minutes.value),
    name: fields.name.value.trim(),
    category: fields.category.value,
    ingredients: fields.ingredients.value
      .split("\n")
      .map((v) => v.trim())
      .filter(Boolean),
    steps: [fields.steps.value.trim()],
  };
  if (write("ideas", [idea, ...ideas()])) {
    render();
    form.reset();
    message(
      `Saved “${idea.name}” on this device. Find it under ${idea.category} in the recipe notebook and in the planner’s ${idea.category.toLowerCase()} menu.`,
    );
  }
};
render();
