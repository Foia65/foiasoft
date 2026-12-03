// Attenzione:
// se si modifica la versione inglese
// è necessario aggiornare anche about-contact.html
const T_ABOUT_CONTACT = {
  en: {
    aboutKicker: "Independent. Intentional.",
    aboutTitle: "Less noise.<br>More useful.",
    aboutText: "FoiaSoft is an independent app developer creating practical utilities for iPhone and Mac. Each app starts with a simple idea: make a task easier without getting in the way.",
    v1: "Purpose over clutter", v1s: "Features that serve a clear need.",
    v2: "Craft and clarity", v2s: "Care in interface, details and usability.",
    v3: "Privacy by design", v3s: "Respect for your data, always.",
    contactKicker: "Say hello", contactTitle: "Let's talk.",
    contactText: "Feedback, questions or ideas for an app? Get in touch.",
    contactBtn: "✉️ Drop a line",
  },
  it: {
    aboutKicker: "Indipendente. Essenziale.",
    aboutTitle: "Meno rumore.<br>Più valore.",
    aboutText: "FoiaSoft è uno sviluppatore indipendente che crea utility pratiche per iPhone e Mac. Ogni app nasce da un'idea semplice: rendere un'attività più facile, senza complicarla.",
    v1: "Funzioni, non fronzoli", v1s: "Caratteristiche che rispondono a esigenze reali.",
    v2: "Cura e chiarezza", v2s: "Attenzione a interfaccia, dettagli e usabilità.",
    v3: "Privacy by design", v3s: "Rispetto per i tuoi dati, sempre.",
    contactKicker: "Scrivimi", contactTitle: "Parliamone.",
    contactText: "Feedback, domande o idee per un'app? Contattami.",
    contactBtn: "✉️ Fatti sentire",
  }
};

/**
 * Fetch an HTML fragment, rewrite resource URLs relative to the fragment's
 * own location (response.url), and inject into a container.
 *
 * Only rewrites src on img/source/script and href on link[rel="stylesheet"].
 * Preserves href on <a> (handled by setLang) and skips absolute, fragment-only,
 * and special-scheme URLs.
 */
function loadFragment(url, containerId) {
  return fetch(url)
    .then(response => {
      const base = response.url || url;
      return response.text().then(text => ({ text, base }));
    })
    .then(({ text, base }) => {
      const baseUrl = new URL(base);
      const doc = new DOMParser().parseFromString(text, 'text/html');

      const skip = /^(https?:|mailto:|tel:|data:)/i;

      doc.querySelectorAll('img[src], source[src], script[src], link[rel="stylesheet"][href]').forEach(el => {
        const attr = el.tagName === 'LINK' ? 'href' : 'src';
        const value = el.getAttribute(attr);
        if (!value || value.startsWith('#') || skip.test(value)) return;
        try {
          el.setAttribute(attr, new URL(value, baseUrl).href);
        } catch (e) {
          // leave attribute unchanged on invalid URL
        }
      });

      const container = document.getElementById(containerId);
      if (!container) throw new Error('Fragment container not found: ' + containerId);
      container.innerHTML = doc.body.innerHTML;
    })
    .catch(err => {
      console.error('Failed to load fragment "' + url + '":', err);
      throw err;
    });
}
