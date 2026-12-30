const $ = (id) => document.getElementById(id),
  one = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const esc = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const ico = (d) =>
  '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">' +
  path(d) +
  "</svg>";
const arrow = ico("M4 12h16m-7-7 7 7-7 7"),
  search = ico("M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Zm-2 6 6 6");
// Hugo renders every review and checks blog excerpts against their articles.
const books = all("#every-review article").map((el) => {
  const paragraphs = (selector) => [...el.querySelectorAll(selector)].map((p) => p.textContent);
  const blog = paragraphs(".blog-note p");
  return {
    id: el.id,
    ...el.dataset,
    title: el.querySelector("h3").textContent,
    author: el.querySelector(".book-author").textContent,
    category: el.closest("section").querySelector("h2").textContent,
    rating: Number(el.dataset.rating),
    quote: paragraphs("blockquote p"),
    links: el.querySelector(".book-links").innerHTML,
    blog: blog.length ? blog : null,
  };
});
const cats = [...new Set(books.map((b) => b.category))];
let active = books.find((b) => b.id === location.hash.slice(1)) || books[0],
  visible = [],
  expanded = false;
const titleSize = (b) => (b.title.length > 35 ? "xl" : b.title.length > 20 ? "long" : "");
const palette = (b) =>
  ["pine", "paper", "fern", "moss", "sand", "pine", "fern", "paper", "moss"][books.indexOf(b) % 9];
function move(node, keyframes, duration = 210) {
  if (reduce.matches) return;
  node.getAnimations().forEach((a) => a.cancel());
  return node.animate(keyframes, { duration, easing: "cubic-bezier(.2,.72,.28,1)" });
}
function arrive(node, sign = 1) {
  move(
    node,
    [
      { opacity: 0.15, transform: "translateY(" + sign * 9 + "px)" },
      { opacity: 1, transform: "none" },
    ],
    260,
  );
}
function cover(b) {
  return (
    '<button class="volume ' +
    palette(b) +
    " " +
    titleSize(b) +
    '" data-book="' +
    b.id +
    '" aria-label="' +
    esc(b.title + " by " + b.author) +
    '"><span class="cloth"><span class="rule"></span><span class="name">' +
    esc(b.short || b.title) +
    "</span>" +
    art(b) +
    '<span class="writer">' +
    esc(b.author) +
    "</span></span></button>"
  );
}
function row(b) {
  return (
    '<button class="row" data-book="' +
    b.id +
    '"><span class="mini ' +
    palette(b) +
    '"></span><span><b>' +
    esc(b.title) +
    "</b><small>" +
    esc(b.author) +
    stars(b) +
    "</small></span>" +
    arrow +
    "</button>"
  );
}
function stars(b) {
  return b.rating
    ? '<span class="stars" role="img" aria-label="My Goodreads rating, ' +
        b.rating +
        ' out of 5 stars">' +
        "★".repeat(b.rating) +
        "</span>"
    : "";
}
function preview(b) {
  if (b.id === "theo-of-golden" && b.quote[2]) return b.quote[2];
  const p = b.quote[0];
  if (p.length <= 280) return p;
  const end = [...p.slice(0, 275).matchAll(/[.?!][”"’]?(?=\s)/g)].at(-1);
  return end ? p.slice(0, end.index + end[0].length) : p.slice(0, p.lastIndexOf(" ", 270)) + "…";
}
const paragraphs = (ps) => ps.map((p) => "<p>" + esc(p) + "</p>").join("");
function detail(b) {
  const snippet = preview(b),
    long = b.quote.length > 1 || snippet !== b.quote[0];
  const quote = expanded ? b.quote : [snippet];
  const head = "<h2>" + esc(b.title) + '</h2><p class="by">' + esc(b.author) + stars(b) + "</p>";
  return (
    head +
    '<blockquote class="' +
    (quote.join("").length > 220 ? "lengthy" : "") +
    '">' +
    quote
      .map((q, i) => "<p>" + (i ? "" : "“") + esc(q) + (i === quote.length - 1 ? "”" : "") + "</p>")
      .join("") +
    "</blockquote>" +
    (long
      ? '<button class="expand" aria-expanded="' +
        expanded +
        '">' +
        (expanded ? "Show excerpt −" : "Read full review +") +
        "</button>"
      : "") +
    (b.blog ? "<details><summary>From the blog</summary>" + paragraphs(b.blog) + "</details>" : "") +
    '<div class="out">' +
    b.links +
    "</div>"
  );
}
function drawReview(box, animate = true) {
  box.innerHTML = detail(active);
  box
    .querySelectorAll(".out a")
    .forEach((a) => a.insertAdjacentHTML("beforeend", ico("M6 18 18 6M6 6h12v12")));
  let btn = box.querySelector(".expand");
  if (btn)
    btn.onclick = () => {
      expanded = !expanded;
      drawReview(box, false);
      box.querySelector(".expand").focus({ preventScroll: true });
      if (!expanded && box.getBoundingClientRect().top < 44) box.scrollIntoView({ block: "center" });
    };
  if (animate) arrive(box);
}
function advance(d) {
  pick(visible[(visible.indexOf(active) + visible.length + d) % visible.length]);
}
all("#rail .prev,#rail .next").forEach((b) => {
  let prev = b.classList.contains("prev");
  b.innerHTML = arrow;
  b.setAttribute("aria-label", (prev ? "Previous" : "Next") + " book");
  b.onclick = () => advance(prev ? -1 : 1);
});
$("genres").innerHTML = cats.map((c, n) => '<button data-genre="' + n + '">' + esc(c) + "</button>").join("");
$("genres").onclick = (e) => {
  let b = e.target.closest("button");
  if (b) pick(books.find((v) => v.category === cats[b.dataset.genre]));
};
function setGroup() {
  visible = books.filter((b) => b.category === active.category);
  all("#genres button").forEach((b, i) => b.setAttribute("aria-pressed", cats[i] === active.category));
  $("covers").innerHTML = visible.map(cover).join("");
}
function bringIntoView(button, smooth) {
  const scroll = $("scroll");
  if (!button || !scroll) return;
  const dx = button.getBoundingClientRect().left - scroll.getBoundingClientRect().left;
  if (dx < 0 || dx + button.offsetWidth > scroll.clientWidth + 1) {
    scroll.scrollBy({
      left: dx - (scroll.clientWidth - button.offsetWidth) / 2,
      behavior: smooth && !reduce.matches ? "smooth" : "instant",
    });
  }
}
function drawShelf(fresh) {
  const card = one('#covers [data-book="' + active.id + '"]');
  all("#covers button").forEach((b) => b.setAttribute("aria-pressed", b === card));
  if (fresh) {
    $("covers").classList.toggle("short-shelf", visible.length < 5);
    $("scroll").scrollLeft = 0;
  }
  bringIntoView(card, !fresh);
  drawReview($("shelfReview"), !fresh);
  if (fresh) arrive($("covers"));
}
function pick(b, push = true) {
  if (!b) return;
  const fresh = b.category !== active.category;
  if (b === active && push) {
    bringIntoView(one(".volume[aria-pressed=true]"), true);
    return;
  }
  active = b;
  expanded = false;
  if (push) {
    // WebKit can throttle history writes during rapid keyboard navigation.
    try {
      history.pushState(null, "", "#" + b.id);
    } catch (error) {
      if (error.name !== "SecurityError") throw error;
      location.hash = b.id;
    }
  }
  if (fresh) setGroup();
  drawShelf(fresh);
}
$("library").addEventListener("click", (e) => {
  let b = e.target.closest("[data-book]");
  if (b) pick(books.find((x) => x.id === b.dataset.book));
});
window.addEventListener("hashchange", () => {
  if (location.hash === "#every-review") findBook(true);
  else pick(books.find((b) => b.id === location.hash.slice(1)) || books[0], false);
});
$("find").innerHTML = search + "<span>Find a book</span>";
$("find").setAttribute("aria-label", "Find a book");
let showReviews = false,
  rating = 0;
const norm = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}|[.‘’']/gu, "")
    .replace(/\s+/g, " ")
    .trim();
function results() {
  const q = norm($("query").value);
  const matches = books.filter(
    (b) =>
      (!rating || b.rating === rating) && norm([b.title, b.author, b.search || ""].join(" ")).includes(q),
  );
  if (q) matches.sort((a, b) => Number(norm(b.title) === q) - Number(norm(a.title) === q));
  all(".filters button").forEach((el) => {
    const n = +el.dataset.rating;
    el.setAttribute("aria-pressed", n === rating);
    el.textContent =
      (n ? n + " stars" : "All books") + " (" + books.filter((b) => !n || b.rating === n).length + ")";
  });
  $("results").innerHTML =
    matches
      .map((b) =>
        showReviews
          ? "<article>" +
            row(b) +
            paragraphs(b.quote) +
            (b.blog ? "<details><summary>From the blog</summary>" + paragraphs(b.blog) + "</details>" : "") +
            "</article>"
          : row(b),
      )
      .join("") || "<p>No books match. Try another title, author or rating.</p>";
  $("results").scrollTop = 0;
}
one(".filters").onclick = (e) => {
  let b = e.target.closest("button");
  if (b) {
    rating = +b.dataset.rating;
    results();
  }
};
function findBook(e) {
  rating = 0;
  showReviews = e === true;
  one(".searchRow label").textContent = showReviews ? "All reviews" : "Find a book";
  $("query").value = "";
  results();
  $("finder").showModal();
  $("query").focus();
}
one(".notes a").onclick = (e) => {
  e.preventDefault();
  findBook(true);
};
$("find").onclick = findBook;
$("close").onclick = () => $("finder").close();
$("finder").onclick = (e) => {
  if (e.target === $("finder")) $("finder").close();
};
$("query").oninput = results;
$("query").onkeydown = (e) => {
  if (e.key === "Enter") one("#results button")?.click();
};
$("results").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  $("finder").close();
  pick(books.find((x) => x.id === b.dataset.book));
  if (one(".browse").getBoundingClientRect().bottom < 0) one(".browse").scrollIntoView();
};
document.addEventListener("keydown", (e) => {
  if (
    $("finder").open ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    e.target.closest("header, input, textarea, [contenteditable]") ||
    one("dialog[open]")
  )
    return;
  if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
    e.preventDefault();
    advance(e.key === "ArrowRight" ? 1 : -1);
    if (e.target.closest("[data-book]")) one("#covers [aria-pressed=true]").focus({ preventScroll: true });
  }
});

window.addEventListener("resize", () => {
  bringIntoView(one("#covers [aria-pressed=true]"), false);
});
$("every-review").hidden = true;
$("interactive").hidden = false;
setGroup();
drawShelf(true);
if (location.hash === "#every-review") findBook(true);
