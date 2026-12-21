import { stop } from "./history.js";
const pickers = new Map();
let menu = null;
function refreshChoices() {
  for (const [sel, btn] of pickers) {
    const text = sel.selectedOptions[0]?.text || "";
    if (btn.firstChild.textContent !== text) {
      btn.firstChild.textContent = text;
      btn.setAttribute("aria-label", sel.getAttribute("aria-label") + ", " + text);
    }
  }
}
function dismissChoices(restore = false) {
  if (!menu) return;
  const { box, btn } = menu;
  menu = null;
  box.remove();
  btn.removeAttribute("aria-controls");
  btn.setAttribute("aria-expanded", "false");
  if (restore) btn.focus({ preventScroll: true });
}
function openChoices(sel, btn) {
  if (menu?.btn === btn) {
    dismissChoices(true);
    return;
  }
  dismissChoices();
  if (sel.id === "chapter") stop();
  const box = document.createElement("div");
  box.className = "choices";
  box.id = "choices";
  box.tabIndex = -1;
  box.setAttribute("role", "listbox");
  box.setAttribute("aria-label", sel.getAttribute("aria-label"));
  menu = { box, btn };
  btn.setAttribute("aria-expanded", "true");
  btn.setAttribute("aria-controls", box.id);
  let index = sel.selectedIndex,
    typed = "",
    lastKey = 0;
  function highlight(i, scroll = true) {
    box.children[index]?.classList.remove("active");
    index = Math.max(0, Math.min(box.children.length - 1, i));
    const row = box.children[index];
    row.classList.add("active");
    box.setAttribute("aria-activedescendant", row.id);
    if (scroll) {
      if (row.offsetTop < box.scrollTop) box.scrollTop = row.offsetTop;
      else if (row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight)
        box.scrollTop = row.offsetTop + row.offsetHeight - box.clientHeight;
    }
  }
  function choose(i) {
    dismissChoices(true);
    sel.selectedIndex = i;
    sel.dispatchEvent(new Event("change", { bubbles: true }));
    refreshChoices();
  }
  Array.from(sel.options).forEach((option, i) => {
    const row = document.createElement("div");
    row.id = "choice-" + i;
    row.setAttribute("role", "option");
    row.setAttribute("aria-selected", i === index);
    const parts = option.textContent.match(/^(\d+)\s+(.+)$/);
    if (parts) {
      const num = document.createElement("b");
      num.textContent = parts[1];
      row.append(num, " " + parts[2]);
    } else row.textContent = option.text;
    row.onpointermove = (e) => {
      if (e.pointerType === "mouse") highlight(i, false);
    };
    row.onclick = () => choose(i);
    box.append(row);
  });
  const r = btn.getBoundingClientRect(),
    below = innerHeight - r.bottom - 14,
    above = r.top - 14;
  const width = Math.min(
    innerWidth - 20,
    Math.max(
      Math.min(r.width, 560),
      {
        chapter: 390,
        sheetlist: 510,
        photolist: 390,
        speed: 102,
        track: 175,
        jump: 250,
        region: 215,
      }[sel.id],
    ),
  );
  Object.assign(box.style, {
    width: width + "px",
    left: Math.max(10, Math.min(r.left, innerWidth - width - 10)) + "px",
  });
  (sel.closest("dialog") || document.body).append(box);
  const up = below < Math.min(400, box.scrollHeight) && above > below;
  box.style.maxHeight = Math.min(400, up ? above : below) + "px";
  box.style[up ? "bottom" : "top"] = (up ? innerHeight - r.top + 4 : r.bottom + 4) + "px";
  box.focus({ preventScroll: true });
  highlight(index);
  box.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === "Tab") {
      dismissChoices(true);
      return;
    }
    e.preventDefault();
    if (e.key === "Escape") dismissChoices(true);
    else if (e.key === "Enter" || e.key === " ") choose(index);
    else if (e.key === "ArrowDown") highlight(index + 1);
    else if (e.key === "ArrowUp") highlight(index - 1);
    else if (e.key === "Home") highlight(0);
    else if (e.key === "End") highlight(box.children.length - 1);
    else if (e.key === "PageDown" || e.key === "PageUp")
      highlight(
        index + (e.key === "PageUp" ? -1 : 1) * Math.max(1, Math.floor(box.clientHeight / 44)),
      );
    else if (e.key.length === 1) {
      typed = (Date.now() - lastKey < 850 ? typed : "") + e.key.toLowerCase();
      lastKey = Date.now();
      const i = Array.from(sel.options).findIndex(
        (o) =>
          o.text
            .toLowerCase()
            .split(/^\d+\s+/)
            .at(-1)
            .startsWith(typed) || o.text.toLowerCase().startsWith(typed),
      );
      if (i >= 0) highlight(i);
    }
  };
}
export function initMenus() {
  for (const sel of document.querySelectorAll("select")) {
    const btn = document.createElement("button");
    btn.id = sel.id + "Btn";
    btn.className = "picker";
    btn.append(document.createElement("span"));
    btn.setAttribute("aria-haspopup", "listbox");
    btn.setAttribute("aria-expanded", "false");
    sel.hidden = true;
    sel.after(btn);
    pickers.set(sel, btn);
    btn.onclick = () => openChoices(sel, btn);
    btn.onkeydown = (e) => {
      if (["ArrowDown", "ArrowUp"].includes(e.key)) {
        e.stopPropagation();
        e.preventDefault();
        openChoices(sel, btn);
      }
    };
    sel.addEventListener("change", refreshChoices);
  }
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (menu && !menu.box.contains(e.target) && !menu.btn.contains(e.target)) dismissChoices();
    },
    true,
  );
  document.addEventListener(
    "scroll",
    (e) => {
      if (menu && e.target !== menu.box) dismissChoices();
    },
    true,
  );
  window.addEventListener("resize", () => dismissChoices());
  refreshChoices();
}
export { refreshChoices };
