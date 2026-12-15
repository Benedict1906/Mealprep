// Shared data access and presentation helpers. User text is inserted with textContent.
export const $ = (s) => document.querySelector(s);
export const categories = ["Breakfast", "Lunch", "Dinner"];
export const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export const params = new URLSearchParams(location.search);
export function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
export function link(text, href, cls) {
  const a = el("a", text, cls);
  a.href = href;
  return a;
}
function emblem(m) {
  const img = el("div", null, "plate " + m.category.toLowerCase());
  img.setAttribute("aria-hidden", "true");
  img.append(
    el("span", { Breakfast: "☀", Lunch: "✿", Dinner: "☾" }[m.category]),
    el("small", m.category + " edition"),
  );
  return img;
}
export function image(m) {
  if (!m.image || !/^assets\/[a-z0-9-]+\.svg$/.test(m.image)) return emblem(m);
  const img = el("img");
  img.alt = "";
  img.width = 380;
  img.height = 280;
  img.addEventListener("error", () => img.replaceWith(emblem(m)), {
    once: true,
  });
  img.src = m.image;
  return img;
}
export const recipeURL = (m) => `recipe.html?id=${encodeURIComponent(m.id)}`;
export function message(text) {
  const box = $("#message");
  box.textContent = text;
  clearTimeout(message.timer);
  message.timer = setTimeout(() => {
    box.textContent = "";
  }, 6000);
}
export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem("kitchen.v1." + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function write(key, value) {
  try {
    localStorage.setItem("kitchen.v1." + key, JSON.stringify(value));
    return true;
  } catch {
    message(
      "Browser storage is unavailable. Changes cannot be saved; check your privacy settings.",
    );
    return false;
  }
}
export async function meals() {
  const response = await fetch("data/meals.json");
  if (!response.ok) throw Error("Recipes unavailable");
  return [...(await response.json()), ...ideas()];
}
export function fail() {
  message(
    "Recipes could not be loaded. Serve this folder with a local web server or GitHub Pages, then reload.",
  );
}
export function list(items, tag = "ul") {
  const node = el(tag);
  items.forEach((item) => node.append(el("li", item)));
  return node;
}

export function ideas() {
  const cached = read("ideas", null);
  if (cached) return cached;
  const old = read("idea", null);
  return old
    ? [
        {
          ...old,
          id: "first-idea",
          minutes: null,
          description: "From your private notebook.",
          steps: [old.steps],
        },
      ]
    : [];
}
export function favorites() {
  return read("favorites", read("favorite", "") ? [read("favorite", "")] : []);
}
const menu = $(".menu"),
  nav = $("#nav");
function toggle(open) {
  menu.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
}
menu.onclick = () => toggle(menu.getAttribute("aria-expanded") === "false");
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("open")) {
    toggle(false);
    menu.focus();
  }
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".bar")) toggle(false);
});
nav.onfocusout = (e) => {
  if (!nav.contains(e.relatedTarget) && e.relatedTarget !== menu) toggle(false);
};
