(() => {
  const art = document.querySelector(".cover-art");
  const replay = art.querySelector(".cover-replay");
  const front = art.querySelector(".sticker-sheet");
  const back = art.querySelector(".paper-shadow");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const timing = { duration: 1250, easing: "ease-in-out" };
  let animations = [];

  function fanCards() {
    if (reduceMotion.matches || animations.some(animation => animation.playState === "running")) return;
    animations = [
      front.animate([
        { offset: 0 }, { offset: .22, transform: "translate(1%, 0) rotate(-4deg)" },
        { offset: .52, transform: "translate(-5%, -1%) rotate(-13deg) scale(.97)" },
        { offset: .83, transform: "translate(1%, 0) rotate(-7deg)" }, { offset: 1 }
      ], timing),
      back.animate([
        { offset: 0 }, { offset: .3, transform: "translate(2%, 1%) rotate(5deg)" },
        { offset: .62, transform: "translate(10%, 0) rotate(16deg) scale(.96)" },
        { offset: .88, transform: "translate(3%, 1%) rotate(9deg)" }, { offset: 1 }
      ], timing)
    ];
  }

  if (typeof front.animate === "function") {
    function syncMotion() {
      replay.hidden = reduceMotion.matches;
      if (reduceMotion.matches) animations.forEach(animation => animation.cancel());
    }
    syncMotion();
    reduceMotion.addEventListener("change", syncMotion);
    replay.addEventListener("pointerenter", event => {
      if (event.pointerType === "mouse") fanCards();
    });
    replay.addEventListener("click", fanCards);
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          observer.disconnect();
          fanCards();
        }
      }, { threshold: .35 });
      observer.observe(art);
    }
  }

  const dialog = document.querySelector(".preview-dialog");
  const section = document.querySelector("#preview");
  const launcher = document.querySelector(".preview-launcher");
  const closeButton = section.querySelector(".preview-close");
  if (typeof dialog.showModal !== "function") return;

  dialog.append(section);
  closeButton.hidden = false;
  launcher.hidden = false;
  let opener = launcher;

  // Mobile keyboards can shrink the visual viewport without resizing the layout viewport.
  function fitVisibleViewport() {
    const viewport = window.visualViewport;
    if (!dialog.open || !viewport || viewport.scale !== 1) return;
    dialog.style.setProperty("--available-height", viewport.height + "px");
    const keyboard = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
    dialog.style.bottom = "calc(max(var(--edge), env(safe-area-inset-bottom)) + " + keyboard + "px)";
  }
  window.visualViewport?.addEventListener("resize", fitVisibleViewport);
  window.visualViewport?.addEventListener("scroll", fitVisibleViewport);

  function openPreview(trigger) {
    if (dialog.open) return;
    opener = trigger;
    dialog.showModal();
    fitVisibleViewport();
    closeButton.focus({ preventScroll: true });
  }

  document.querySelectorAll('a[href="#preview"]').forEach(link => {
    link.setAttribute("aria-haspopup", "dialog");
    link.setAttribute("aria-controls", dialog.id);
    link.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openPreview(link);
    });
  });
  closeButton.addEventListener("click", () => dialog.close());
  let pressedBackdrop = false;
  dialog.addEventListener("pointerdown", event => { pressedBackdrop = event.target === dialog; });
  dialog.addEventListener("click", event => {
    if (pressedBackdrop && event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    if (location.hash === "#preview") {
      history.replaceState(history.state, "", location.pathname + location.search);
    }
    opener.focus({ preventScroll: true });
  });

  function openLinkedPreview() {
    if (location.hash === "#preview") openPreview(launcher);
    else if (dialog.open) dialog.close();
  }
  window.addEventListener("hashchange", openLinkedPreview);
  if (location.hash === "#preview") openPreview(launcher);
})();

document.addEventListener("click", event => {
  const link = event.target.closest(":is(#stickers, #emoji) .stamp-product a");
  const open = document.querySelector(".stamp-product a.is-revealed");
  if (open && open !== link) open.classList.remove("is-revealed");
  if (!link || event.detail === 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const touch = event.pointerType === "touch" || matchMedia("(hover: none)").matches;
  if (touch && link !== open) {
    event.preventDefault();
    link.classList.add("is-revealed");
  }
});

(() => {
  const section = document.querySelector("#talk-examples");
  const buttons = [...section.querySelectorAll(".talk-example-switcher button")];
  const examples = buttons.map(button => document.getElementById(button.getAttribute("aria-controls")));
  if (!buttons.length || examples.some(example => !example)) return;

  function select(index) {
    section.dataset.activeExample = examples[index].id;
    buttons.forEach((button, position) => {
      const selected = position === index;
      button.setAttribute("aria-pressed", String(selected));
      examples[position].classList.toggle("is-current", selected);
    });
  }

  buttons.forEach((button, index) => button.addEventListener("click", () => select(index)));
  select(0);
})();
