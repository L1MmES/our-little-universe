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
        const list = items.filter(i => i.type === type).map(i => {
            const box = document.createElement("article");
            box.className = "item";
            if (i.photo) {
            const img = document.createElement("img");
            img.loading = "lazy";
            img.alt = i.title || "";
            img.src = `${API_URL}/api/photo/${encodeURIComponent(i.photo)}`;
            box.append(img);
            }
            for (const [tag, text] of [["small", i.date], ["h3", i.title], ["p", i.body]]) {
            if (!text) continue;
            const el = document.createElement(tag);
            el.textContent = text;
            box.append(el);
            }
            return box;
        });
        $("view").replaceChildren(...(list.length ? list : ["Soon ♡"]));
        $("view").scrollIntoView({ behavior: "smooth" });
        }

        document.querySelectorAll("[data-type]").forEach(c => c.onclick = () => show(c.dataset.type));
        $("logout").onclick = async () => {
        try {
            await fetch(`${API_URL}/api/logout`, { method: "POST", credentials: "include" });
        } finally { toLogin(); }
        };
        addEventListener("pageshow", e => { if (e.persisted) location.reload(); });
        load();
