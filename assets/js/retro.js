(function () {
  "use strict";
  const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
  document.documentElement.classList.add("js");

  // Heure dans la barre
  const heure = $(".heure");
  if (heure) {
    const maj = () => heure.textContent = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    maj(); setInterval(maj, 10000);
  }

  // Fenêtres : réduire partout, déplacer sur ordinateur
  const grand = matchMedia("(min-width:1000px) and (pointer:fine)");
  let dessus = 10;
  $$(".f").forEach(f => {
    const barre = $("header", f), titre = barre.firstElementChild.textContent;
    const red = document.createElement("button");
    red.type = "button"; red.className = "red";
    const nommer = () => {
      const ferme = f.classList.contains("ferme");
      red.setAttribute("aria-expanded", String(!ferme));
      red.setAttribute("aria-label", (ferme ? "Ouvrir " : "Réduire ") + titre);
    };
    red.addEventListener("click", () => { f.classList.toggle("ferme"); nommer(); });
    nommer(); barre.append(red);

    let x = 0, y = 0, d = null;
    f.addEventListener("pointerdown", () => { if (grand.matches) f.style.zIndex = ++dessus; });
    barre.addEventListener("pointerdown", e => {
      if (!grand.matches || e.button || e.target === red) return;
      const r = f.getBoundingClientRect();
      d = { px: e.clientX, py: e.clientY, x, y, g: r.left, dr: innerWidth - r.right };
      barre.setPointerCapture(e.pointerId); f.classList.add("bouge");
    });
    barre.addEventListener("pointermove", e => {
      if (!d) return;
      // la fenêtre reste toujours dans l'écran
      const dx = Math.max(-d.g + 6, Math.min(d.dr - 26, e.clientX - d.px));
      x = d.x + dx; y = d.y + e.clientY - d.py;
      f.style.transform = `translate(${x}px,${y}px)`;
    });
    const fin = () => { d = null; f.classList.remove("bouge"); };
    barre.addEventListener("pointerup", fin); barre.addEventListener("pointercancel", fin);
    f.ranger = () => { x = y = 0; f.style.transform = ""; f.classList.remove("ferme"); nommer(); };
  });
  const ranger = () => $$(".f").forEach(f => f.ranger());
  $("#ranger")?.addEventListener("click", () => { ranger(); scrollTo({ top: 0 }); });
  grand.addEventListener("change", ranger);

  // Un lien du menu rouvre les fenêtres de la section visée
  $$('a[href^="#"]').forEach(a => a.addEventListener("click", () => {
    const s = a.hash && $(a.hash); if (s) $$(".f", s).forEach(f => f.ranger());
  }));

  // Section active dans le menu + bouton retour en haut
  const liens = $$('.menu a[href^="#"]'), haut = $(".haut");
  const suivre = () => {
    haut?.classList.toggle("on", scrollY > 500);
    if (!liens.length) return;
    const bas = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    let actif = liens[0];
    liens.forEach(a => { if ($(a.hash).getBoundingClientRect().top < innerHeight * .4) actif = a; });
    if (bas) actif = liens[liens.length - 1];
    liens.forEach(a => a === actif ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
  };
  addEventListener("scroll", suivre, { passive: true }); addEventListener("resize", suivre); suivre();
  haut?.addEventListener("click", () => scrollTo({ top: 0 }));

  // SecurePass
  const sortie = $("#mdp");
  if (sortie) {
    const jeux = { maj: "ABCDEFGHIJKLMNOPQRSTUVWXYZ", min: "abcdefghijklmnopqrstuvwxyz", chi: "0123456789", sym: "!@#$%^&*()_+-=[]{}|;:,.<>?" };
    const cases = $$(".opt input"), long = $("#long"), copier = $("#copier"), force = $("#force"), jauge = $$(".jauge i");
    const hasard = n => { // tirage sans biais
      const max = Math.floor(2 ** 32 / n) * n, a = new Uint32Array(1);
      do crypto.getRandomValues(a); while (a[0] >= max);
      return a[0] % n;
    };
    const generer = () => {
      $("#vlong").textContent = long.value + " caractères";
      const choix = cases.filter(c => c.checked), pool = choix.map(c => jeux[c.value]).join("");
      sortie.value = "";
      if (pool) for (let i = 0; i < long.value; i++) sortie.value += pool[hasard(pool.length)];
      const score = pool ? Math.max(1, Math.min(4, choix.length + (long.value >= 16 ? 1 : 0))) : 0;
      jauge.forEach((j, i) => j.classList.toggle("on", i < score));
      force.textContent = pool ? "Force : " + ["", "faible", "moyenne", "forte", "très forte"][score] : "Cochez au moins une option.";
    };
    $("#generer").addEventListener("click", generer);
    long.addEventListener("input", generer); cases.forEach(c => c.addEventListener("change", generer));
    copier.addEventListener("click", async () => {
      if (!sortie.value) return;
      try { await navigator.clipboard.writeText(sortie.value); }
      catch { sortie.select(); document.execCommand("copy"); }
      copier.textContent = "Copié !"; setTimeout(() => copier.textContent = "Copier", 2000);
    });
    generer();
  }

  // Filtres des projets
  const filtres = $$(".filtres button");
  filtres.forEach(b => b.addEventListener("click", () => {
    filtres.forEach(o => o.setAttribute("aria-pressed", String(o === b)));
    $$(".pr").forEach(p => p.hidden = b.value !== "tous" && p.dataset.type !== b.value);
  }));

  // Formulaire : même envoi qu'avant (reCAPTCHA puis contact.php)
  const form = $("#formulaire");
  form?.addEventListener("submit", e => {
    e.preventDefault();
    const etat = $(".etat-envoi", form);
    const echec = () => etat.textContent = "L'envoi n'a pas marché. Écrivez-moi à solenn.menager@gmail.com.";
    if (typeof grecaptcha === "undefined") return echec();
    etat.textContent = "Envoi en cours…";
    grecaptcha.ready(() => grecaptcha.execute("6LeLapUsAAAAK-iZMaxn4gS8fSMSVxl5oAc6mQy", { action: "contact" })
      .then(jeton => { $("#g-recaptcha-response").value = jeton; HTMLFormElement.prototype.submit.call(form); }).catch(echec));
  });
})();
