// 지금 페이지의 초점 가능한 요소를 하나씩 focus()하고, 테두리(outline·box-shadow·border)가
// 새로 생긴 요소가 둘 이상이면 "중복"으로 보고한다. 내장 브라우저 javascript_tool에 통째로 넣어 실행한다.
// 결과: { checked, doubles: [{ target, rings: [{ el, changed }] }] }
(() => {
  const FOCUSABLE =
    'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';
  const PROPS = ["outlineStyle", "outlineWidth", "outlineColor", "boxShadow", "borderColor", "borderWidth"];

  const describe = (el) => {
    const label =
      el.getAttribute("aria-label") || el.getAttribute("placeholder") || el.textContent.trim().slice(0, 20);
    const cls = typeof el.className === "string" ? el.className.split(/\s+/).slice(0, 4).join(".") : "";
    return `${el.tagName.toLowerCase()}${cls ? `.${cls}` : ""}${label ? ` "${label}"` : ""}`;
  };

  // 초점 요소 자신 + 조상 5단계 + 자손: 테두리를 그릴 수 있는 범위
  const scope = (el) => {
    const list = [el, ...el.querySelectorAll("*")];
    let p = el.parentElement;
    for (let i = 0; p && i < 5; i++, p = p.parentElement) list.push(p);
    return list;
  };

  const snap = (els) =>
    els.map((e) => {
      const cs = getComputedStyle(e);
      return Object.fromEntries(PROPS.map((k) => [k, cs[k]]));
    });

  const visible = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
  };

  const isRing = (after, k) => {
    if (k.startsWith("outline")) return after.outlineStyle !== "none" && parseFloat(after.outlineWidth) > 0;
    if (k === "boxShadow") return after.boxShadow !== "none";
    return parseFloat(after.borderWidth) > 0;
  };

  if (!document.hasFocus()) return { error: "페이지에 포커스가 없음: 브라우저 창을 띄우고 페이지를 한 번 누른 뒤 다시 실행" };

  const doubles = [];
  const targets = [...document.querySelectorAll(FOCUSABLE)].filter(
    (el) => visible(el) && !el.disabled && !el.closest("[inert],[aria-hidden='true']"),
  );

  for (const el of targets) {
    document.activeElement?.blur();
    const els = scope(el);
    const before = snap(els);
    el.focus({ preventScroll: true });
    if (document.activeElement !== el) continue;
    const after = snap(els);
    const rings = [];
    els.forEach((e, i) => {
      const changed = PROPS.filter((k) => before[i][k] !== after[i][k] && isRing(after[i], k));
      if (changed.length) rings.push({ el: describe(e), changed });
    });
    if (rings.length > 1) doubles.push({ target: describe(el), rings });
  }
  document.activeElement?.blur();
  return { page: location.pathname, checked: targets.length, doubles };
})();
