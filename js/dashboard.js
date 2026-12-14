        const API_URL = "";
        const $ = id => document.getElementById(id);
        const toLogin = () => location.replace("index.html");
        let items = [];

        async function load() {
          try {
            const res = await fetch(`${API_URL}/api/content`, { credentials: "include" });
            if (res.status === 401) return toLogin();
            if (!res.ok) throw new Error(`content: ${res.status}`);
            const data = await res.json();
            items = data.items;
            document.querySelector(".logo").textContent = `${data.user} ♡`;
            $("title").textContent = data.hero.title;
            $("story").textContent = data.hero.text;
            $("welcome").textContent = data.hero.welcome;
            $("footerDate").textContent = data.hero.footer;
          } catch (error) {
            console.error("Dashboard loading error:", error);
            $("title").textContent = "Щось пішло не так ♡";
            $("story").textContent = "Спробуй оновити сторінку.";
          }
          document.body.classList.add("ready");
        }

        function show(type) {
        $("view").dataset.type = type;
                
        if (type === "letter") return showLetters();
        const list = items.filter(i => i.type === type).map(i => {
            const box = document.createElement("article");
            box.className = "item";
            if (i.photo && type !== "timeline") {
            const img = document.createElement("img");
            img.loading = "lazy";
            img.alt = i.title || "";
            img.src = `${API_URL}/api/photo/${encodeURIComponent(i.photo)}`;
            box.append(img);
            }
            for (const [tag, text] of [["small", i.date], ["h3", i.title], ["p", type === "timeline" ? "" : i.body]]) {
            if (!text) continue;
            const el = document.createElement(tag);
            el.textContent = text;
            box.append(el);
            }
            if (type === "timeline") {
                box.tabIndex = 0;
                box.onclick = () => openMoment(i);
                box.onkeydown = e => { if (e.key === "Enter") openMoment(i); };
            }
                
            return box;
        });
        $("view").replaceChildren(...(list.length ? list : ["Soon ♡"]));
        [...$("view").children].forEach((el, i) => el.style.setProperty("--i", i));
        $("view").scrollIntoView({ behavior: "smooth" });
        }

        function openMoment(item) {
          const dialog = document.createElement("dialog");
          dialog.className = "letter";
          const close = document.createElement("button");
          close.textContent = "×";
          close.setAttribute("aria-label", "Закрити");
          close.onclick = () => dialog.close();
          const title = document.createElement("h3");
          title.textContent = item.title;
          dialog.append(close, title);
          if (item.body) {
            const text = document.createElement("p");
            text.textContent = item.body;
            dialog.append(text);
          }
          const keys = (item.photo || "").split(",").map(k => k.trim()).filter(Boolean);
          for (const key of keys) {
            const img = document.createElement("img");
            img.loading = "lazy";
            img.alt = item.title;
            img.src = `${API_URL}/api/photo/${encodeURIComponent(key)}`;
            dialog.append(img);
          }
          if (!keys.length && item.title !== "Два роки разом") {
            dialog.append("Фото скоро ♡");
          }
          dialog.onclose = () => dialog.remove();
          document.body.append(dialog);
          dialog.showModal();
        }

        function showLetters() {
          const list = items.filter(i => i.type === "letter").map(letter => {
            const envelope = document.createElement("button");
            envelope.type = "button";
            envelope.className = "envelope";
            envelope.innerHTML = '<span class="flap"></span><span class="seal">♥</span><span class="name"></span>';
            envelope.querySelector(".name").textContent = letter.title || "♡";
            envelope.onclick = () => openLetter(letter, envelope);
            return envelope;
          });
          $("view").replaceChildren(...(list.length ? list : ["Soon ♡"]));
          $("view").scrollIntoView({ behavior: "smooth" });
        }
        
        function openLetter(letter, envelope) {
          if (envelope.classList.contains("open")) return;
          envelope.classList.add("open");
          setTimeout(() => {
            const dialog = document.createElement("dialog");
            dialog.className = "letter";
            const close = document.createElement("button");
            close.textContent = "×";
            close.setAttribute("aria-label", "Закрити");
            close.onclick = () => dialog.close();
            const date = letter.date && new Date(letter.date)
              .toLocaleDateString("uk-UA", { day: "numeric", month: "long", year: "numeric" });
            dialog.append(close);
            for (const [tag, text] of [["small", date], ["h3", letter.title], ["p", letter.body]]) {
              if (!text) continue;
              const el = document.createElement(tag);
              el.textContent = text;
              dialog.append(el);
            }
            dialog.onclose = () => { dialog.remove(); envelope.classList.remove("open"); };
            document.body.append(dialog);
            dialog.showModal();
          }, 600);
        }

        document.querySelectorAll("[data-type]").forEach(c => c.onclick = () => show(c.dataset.type));
        $("logout").onclick = async () => {
        try {
            await fetch(`${API_URL}/api/logout`, { method: "POST", credentials: "include" });
        } finally { toLogin(); }
        };
        addEventListener("pageshow", e => { if (e.persisted) location.reload(); });
        load();
