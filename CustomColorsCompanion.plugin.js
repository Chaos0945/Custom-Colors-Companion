/**
 * @name AshColorPicker
 * @author You
 * @version 1.1.0
 * @description Menu to switch the ClearVision Ash theme's main, hover, and muted-text colors between a fixed set of presets. Adds a floating button so the picker doesn't require opening Settings.
 */

class AshColorPicker {
  constructor() {
    this.pluginName = "AshColorPicker";
    this.api = new BdApi(this.pluginName);
    this.styleId = "ash-color-picker-style";

    // The colors. Every row offers all. You may add or remove
    this.options = ["#141517", "#c1bfc1", "#2b4148", "#B1897C", "#EFAD6C", "#010401", "#ADD35A", "#9C7EDD", "#d8d8d8", "#DBBC25", "#DB252E", "#7EDDB2"];

    // Starting picks, used until you choose something else.
    this.defaults = { main: "#2b4148", text: "#2b4148", hover: "#141517", muted: "#c1bfc1" };
   // If you need to update or add/remove elements, cross reference the theme, and add them like so here. If you add or remove elements, go down to line 122, and add the state.key, this changes how many dots appear in the button. Not necesary, makes it look nice
    this.fields = [
      { key: "main", label: "Main color", cssVar: "--main-color" },
      { key: "text", label: "Text color", cssVar: "--normal-text" },
      { key: "hover", label: "Hover color", cssVar: "--hover-color" },
      { key: "muted", label: "Muted text", cssVar: "--muted-text" }
    ];

    this.fab = null;
    this.popup = null;
    this.outsideClickHandler = null;
  }

  // ---- state + CSS ----

  getState() {
    const state = {};
    this.fields.forEach(({ key }) => {
      state[key] = this.api.Data.load(key) ?? this.defaults[key];
    });
    return state;
  }

  setState(key, value) {
    this.api.Data.save(key, value);
    this.applyCSS();
    this.refreshFABDots();
  }

  applyCSS() {
    const state = this.getState();
    const lines = this.fields.map(({ key, cssVar }) => `  ${cssVar}: ${state[key]} !important;`);
    this.api.DOM.addStyle(this.styleId, `:root {\n${lines.join("\n")}\n}`);
  }

  // ---- shared swatch UI, used by both the Settings panel and the popup ----

  buildRow(field) {
    const state = this.getState();
    const section = document.createElement("div");
    section.style.cssText = "margin-bottom:16px;";

    const heading = document.createElement("div");
    heading.textContent = field.label;
    heading.style.cssText = "color:#dcddde;font-size:13px;font-weight:600;margin-bottom:8px;";
    section.appendChild(heading);

    const row = document.createElement("div");
    row.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;";

    this.options.forEach((hex) => {
      const swatch = document.createElement("button");
      swatch.type = "button";
      swatch.title = hex;
      const selected = state[field.key].toLowerCase() === hex.toLowerCase();
      swatch.style.cssText = `
        width:28px;height:28px;border-radius:6px;cursor:pointer;padding:0;
        background:${hex};
        border:2px solid ${selected ? "#ffffff" : "transparent"};
        box-shadow:0 0 0 1px rgba(0,0,0,0.4);
      `;
      swatch.addEventListener("click", () => {
        this.setState(field.key, hex);
        Array.from(row.children).forEach((el) => (el.style.border = "2px solid transparent"));
        swatch.style.border = "2px solid #ffffff";
      });
      row.appendChild(swatch);
    });

    section.appendChild(row);
    return section;
  }

  buildColorGrid() {
    const wrapper = document.createElement("div");
    this.fields.forEach((field) => wrapper.appendChild(this.buildRow(field)));
    return wrapper;
  }

  // ---- floating button + popup ----

  createFAB() {
    const fab = document.createElement("button");
    fab.type = "button";
    fab.id = "ash-color-picker-fab";
    fab.title = "Ash colors";
    fab.style.cssText = `
      position:fixed;bottom:24px;right:24px;z-index:9999;
      width:44px;height:44px;border-radius:50%;
      background:#1e1f22;border:none;cursor:pointer;
      display:flex;align-items:center;justify-content:center;gap:3px;
      box-shadow:0 2px 10px rgba(0,0,0,0.5);
    `;
    fab.addEventListener("click", () => this.togglePopup(fab));
    document.body.appendChild(fab);
    this.fab = fab;
    this.refreshFABDots();
  }

  refreshFABDots() {
    if (!this.fab) return;
    const state = this.getState();
    this.fab.innerHTML = "";
    [state.main, state.text, state.hover, state.muted].forEach((hex) => {
      const dot = document.createElement("span");
      dot.style.cssText = `width:6px;height:6px;border-radius:50%;background:${hex};display:inline-block;`;
      this.fab.appendChild(dot);
    });
  }

  togglePopup(anchor) {
    if (this.popup) {
      this.closePopup();
      return;
    }

    const popup = document.createElement("div");
    popup.id = "ash-color-picker-popup";
    popup.style.cssText = `
      position:fixed;bottom:80px;right:24px;z-index:9999;
      width:220px;padding:14px;border-radius:10px;
      background:#1e1f22;box-shadow:0 4px 18px rgba(0,0,0,0.6);
    `;

    const title = document.createElement("div");
    title.textContent = "Ash colors";
    title.style.cssText = "color:#ffffff;font-size:13px;font-weight:700;margin-bottom:12px;";
    popup.appendChild(title);
    popup.appendChild(this.buildColorGrid());

    document.body.appendChild(popup);
    this.popup = popup;

    this.outsideClickHandler = (e) => {
      if (!popup.contains(e.target) && e.target !== anchor) {
        this.closePopup();
      }
    };
    // Deferred so the click that opened the popup doesn't instantly close it.
    setTimeout(() => document.addEventListener("click", this.outsideClickHandler), 0);
  }

  closePopup() {
    if (this.popup) {
      this.popup.remove();
      this.popup = null;
    }
    if (this.outsideClickHandler) {
      document.removeEventListener("click", this.outsideClickHandler);
      this.outsideClickHandler = null;
    }
  }

  // ---- BD lifecycle ----

  start() {
    this.cleanupOrphans();
    this.applyCSS();
    this.createFAB();
  }

  stop() {
    this.api.DOM.removeStyle(this.styleId);
    this.closePopup();
    if (this.fab) {
      this.fab.remove();
      this.fab = null;
    }
  }

  cleanupOrphans() {
    const oldFab = document.getElementById("ash-color-picker-fab");
    if (oldFab) oldFab.remove();
    const oldPopup = document.getElementById("ash-color-picker-popup");
    if (oldPopup) oldPopup.remove();
  }

  getSettingsPanel() {
    return this.buildColorGrid();
  }
}

module.exports = AshColorPicker;
