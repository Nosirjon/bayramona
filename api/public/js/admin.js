(() => {
  function enhanceSelect(select) {
    if (select.dataset.searchReady === "1") return;

    const root = document.createElement("div");
    root.className = "search-select";
    select.classList.add("search-select-native");
    select.parentNode.insertBefore(root, select);
    root.append(select);

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "search-select-trigger";
    trigger.innerHTML = "<span></span><i class=\"search-select-caret\" aria-hidden=\"true\"></i>";
    const label = trigger.querySelector("span");

    const panel = document.createElement("div");
    panel.className = "search-select-panel";
    panel.hidden = true;

    const query = document.createElement("input");
    query.type = "search";
    query.className = "search-select-query";
    query.placeholder = select.dataset.searchPlaceholder || "Найти…";
    query.autocomplete = "off";

    const list = document.createElement("ul");
    list.className = "search-select-list";

    panel.append(query, list);
    root.append(trigger, panel);

    let activeIndex = -1;

    function options() {
      return [...select.options];
    }

    function selectedText() {
      return select.selectedOptions[0]?.text?.trim() || select.options[0]?.text || "Выберите";
    }

    function syncLabel() {
      label.textContent = selectedText();
    }

    function close() {
      root.classList.remove("is-open");
      panel.hidden = true;
      query.value = "";
      activeIndex = -1;
    }

    function open() {
      root.classList.add("is-open");
      panel.hidden = false;
      render();
      query.focus();
    }

    function visibleButtons() {
      return [...list.querySelectorAll("button")];
    }

    function setActive(index) {
      const buttons = visibleButtons();
      if (!buttons.length) {
        activeIndex = -1;
        return;
      }
      activeIndex = (index + buttons.length) % buttons.length;
      buttons.forEach((button, i) => button.classList.toggle("is-active", i === activeIndex));
      buttons[activeIndex]?.scrollIntoView({ block: "nearest" });
    }

    function choose(value) {
      select.value = value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      syncLabel();
      close();
    }

    function render() {
      const needle = query.value.trim().toLowerCase();
      const items = options().filter((option) => {
        if (!needle) return true;
        return option.text.toLowerCase().includes(needle) || option.value.toLowerCase().includes(needle);
      });

      list.innerHTML = "";
      if (!items.length) {
        const empty = document.createElement("li");
        empty.className = "search-select-empty";
        empty.textContent = "Ничего не найдено";
        list.append(empty);
        return;
      }

      items.forEach((option) => {
        const item = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        const [title, ...rest] = option.text.split(" · ");
        button.innerHTML = rest.length
          ? `${title}<em>${rest.join(" · ")}</em>`
          : title;
        if (option.value === select.value) button.classList.add("is-selected");
        button.addEventListener("mousedown", (event) => event.preventDefault());
        button.addEventListener("click", () => choose(option.value));
        item.append(button);
        list.append(item);
      });
      setActive(Math.max(0, items.findIndex((option) => option.value === select.value)));
    }

    trigger.addEventListener("click", () => {
      if (panel.hidden) open();
      else close();
    });

    query.addEventListener("input", () => {
      activeIndex = 0;
      render();
    });

    query.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActive(activeIndex + 1);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setActive(activeIndex - 1);
      } else if (event.key === "Enter") {
        event.preventDefault();
        visibleButtons()[activeIndex]?.click();
      } else if (event.key === "Escape") {
        event.preventDefault();
        close();
        trigger.focus();
      }
    });

    document.addEventListener("mousedown", (event) => {
      if (!root.contains(event.target)) close();
    });

    select.addEventListener("change", syncLabel);
    select.dataset.searchReady = "1";
    syncLabel();
  }

  document.querySelectorAll("[data-search-select]").forEach(enhanceSelect);
})();
