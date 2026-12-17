        const API_URL = "";
        const $ = id => document.getElementById(id);
        const toLogin = () => location.replace("index.html");
        let items = [];

        let lang = "uk", heroData = null, currentType = null;
        try { lang = localStorage.getItem("lang") || "uk"; } catch {}
        
        const T = {
          uk: {
            leave: "Вийти", memory: "Наші спогади", memoryText: "Маленькі миті, що стали улюбленими спогадами.",
            timeline: "Наша історія", timelineText: "Кожен розділ нашої маленької історії.",
            letter: "Листи для тебе", letterText: "Дещо краще писати від серця.",
            future: "Наше майбутнє", futureText: "Усе прекрасне, що ми ще хочемо пережити.",
            footer: "Зроблено з любов’ю, тільки для тебе. ♡",
            soon: "Скоро ♡", photoSoon: "Фото скоро ♡", close: "Закрити",
            eyebrow: "Трохи наших спогадів!", jarTitle: "Банка спогадів", jarSub: "Кожна маленька записка — частинка нашої історії",
            noteEyebrow: "Невеликий спогад", waiting: "В очікуванні спогаду...", tap: "Натисни на баночку ♡",
            again: "Щоб дістати ще спогад — натисни знову.", allDone: "Це всі наші записки ♡ Натисни, щоб почати знову",
            emptyTitle: "ЧЕКАЄМО НА СПОГАДИ", emptyText: "Тут скоро з’являться перші спогади. ♡", emptyHint: "Баночка чекає, поки її наповнять.",
            jarLabel: "Дістати спогад", planPlaceholder: "Що б ми хотіли зробити разом?", add: "Додати",
            done: "✓ Зробили", cancel: "Скасувати", back: "↺ Повернути",
            noPlans: "Поки тут порожньо. Додай перше бажання ♡", failed: "Не вдалося завантажити ♡",
            oops: "Щось пішло не так ♡", refresh: "Спробуй оновити сторінку."
          },
          en: {
            leave: "Leave", memory: "Our Memories", memoryText: "Little moments that became our favorite memories.",
            timeline: "Our Timeline", timelineText: "Every chapter of our little story together.",
            letter: "Letters for You", letterText: "Some things are better written from the heart.",
            future: "Our Future", futureText: "All the beautiful things we still want to experience.",
            footer: "Made with love, just for you. ♡",
            soon: "Soon ♡", photoSoon: "Photos coming soon ♡", close: "Close",
            eyebrow: "A little bit of us!", jarTitle: "A Jar of Memories", jarSub: "Every little note holds a piece of our story.",
            noteEyebrow: "A little memory", waiting: "Waiting for a memory...", tap: "Tap the jar ♡",
            again: "Tap the jar to pull out another memory.", allDone: "That's all of our notes ♡ Tap to start over",
            emptyTitle: "WAITING FOR MEMORIES", emptyText: "The first little memories will find their place here. ♡", emptyHint: "A little jar, waiting to be filled.",
            jarLabel: "Pull out a memory", planPlaceholder: "What would we like to do together?", add: "Add",
            done: "✓ Done", cancel: "Cancel", back: "↺ Restore",
            noPlans: "Nothing here yet. Add the first wish ♡", failed: "Couldn't load ♡",
            oops: "Something went wrong ♡", refresh: "Please try refreshing the page."
          }
        };
        const t = key => T[lang][key];
        
        const fmt = v => {
          if (!v) return "";
          const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
          return m ? new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString(lang === "uk" ? "uk-UA" : "en",
            { day: "numeric", month: "long", year: "numeric" }) : v;
        };
        
        function applyLang() {
          document.documentElement.lang = lang;
          document.querySelectorAll("[data-i18n]").forEach(el => el.textContent = t(el.dataset.i18n));
          $("logout").textContent = t("leave");
          $("lang").textContent = lang === "uk" ? "EN" : "UA";
          if (!heroData) return;
          const pick = (uk, en) => lang === "en" && en ? en : uk;
          $("title").textContent = heroData.title;
          $("story").textContent = pick(heroData.text, heroData.hero_text_en);
          $("welcome").textContent = pick(heroData.welcome, heroData.hero_welcome_en);
          $("footerDate").textContent = fmt(heroData.footer);
        }
        
        $("lang").onclick = () => {
          lang = lang === "uk" ? "en" : "uk";
          try { localStorage.setItem("lang", lang); } catch {}
          applyLang();
          if (currentType) show(currentType);
        };

        async function load() {
          try {
            const res = await fetch(`${API_URL}/api/content`, { credentials: "include" });
            if (res.status === 401) return toLogin();
            if (!res.ok) throw new Error(`content: ${res.status}`);
            const data = await res.json();
            items = data.items;
            document.querySelector(".logo").textContent = `${data.user} ♡`;
            heroData = data.hero;
          } catch (error) {
            console.error("Dashboard loading error:", error);
            $("title").textContent = t("oops");
            $("story").textContent = t("refresh");
          }
          applyLang();
          document.body.classList.add("ready");
        }

        function show(type) {
        currentType = type;
        if (type !== "future") $("view").dataset.type = type;
                
        if (type === "letter") return showLetters();
        if (type === "future") return showFuture();
        if (type === "memory") return showMemoriesJar();
                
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
            for (const [tag, text] of [["small", fmt(i.date)], ["h3", i.title], ["p", type === "timeline" ? "" : i.body]]) {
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
        $("view").replaceChildren(...(list.length ? list : [t("soon")]));
        [...$("view").children].forEach((el, i) => el.style.setProperty("--i", i));
        $("view").scrollIntoView({ behavior: "smooth" });
        }

        function showMemoriesJar() {
    const view = $("view");

    const memories = items.filter(function(item) {
        return item.type === "memory" && String(item.body || item.title || "").trim();
    });

    const section = document.createElement("section");
    section.className = "memory-experience";

    section.innerHTML = `
        <div class="memory-heading">
            <span class="memory-eyebrow">${t("eyebrow")}</span>
            <h2>${t("jarTitle")}</h2>
            <p>${t("jarSub")}</p>
        </div>

        <div class="memory-layout">

            <div class="memory-scene">

                <div class="memory-glow"></div>

                <button class="memory-jar" type="button" aria-label="${t("jarLabel")}">

                    <svg viewBox="0 0 320 390" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">

                        <defs>

                            <linearGradient id="jarGlass" x1="0" y1="0" x2="1" y2="0">
                                <stop offset="0" stop-color="#fff" stop-opacity=".48"/>
                                <stop offset=".18" stop-color="#fff" stop-opacity=".12"/>
                                <stop offset=".50" stop-color="#fff" stop-opacity=".04"/>
                                <stop offset=".82" stop-color="#fff" stop-opacity=".18"/>
                                <stop offset="1" stop-color="#fff" stop-opacity=".42"/>
                            </linearGradient>

                            <linearGradient id="jarMetal" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0" stop-color="#fff0eb"/>
                                <stop offset=".35" stop-color="#d8aeb0"/>
                                <stop offset=".7" stop-color="#bc8992"/>
                                <stop offset="1" stop-color="#e7c4c4"/>
                            </linearGradient>

                            <linearGradient id="jarPaper" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0" stop-color="#fff9e9"/>
                                <stop offset="1" stop-color="#e9d8bd"/>
                            </linearGradient>

                            <clipPath id="jarClip">
                                <path d="M111 103 H209 V123 C209 136 232 140 238 158 C241 167 242 176 242 187 V296 C242 328 219 351 187 351 H133 C101 351 78 328 78 296 V187 C78 176 79 167 82 158 C88 140 111 136 111 123 Z"/>
                            </clipPath>

                        </defs>

                        <!-- Shadow -->

                        <ellipse cx="160" cy="362" rx="83" ry="12"
                            fill="#96747b" opacity=".16"/>

                        <!-- Notes inside the jar -->

                        <g clip-path="url(#jarClip)">

                            <path d="M94 248 L145 230 L160 273 L108 291 Z"
                                fill="url(#jarPaper)" stroke="#d3bda0" stroke-width="1"/>

                            <path d="M164 184 L218 198 L207 239 L153 226 Z"
                                fill="#f3e4cd" stroke="#d4c0a7" stroke-width="1"/>

                            <path d="M128 291 L184 273 L200 309 L143 327 Z"
                                fill="#f7e9d4" stroke="#d3bda0" stroke-width="1"/>

                            <path d="M173 247 L225 258 L214 285 L165 274 Z"
                                fill="#eadbd2" stroke="#cdb6a9" stroke-width="1"/>

                            <path d="M104 264 L138 252 M174 199 L207 208 M145 304 L179 292 M180 258 L211 266"
                                fill="none" stroke="#bda68f" stroke-width="1.5" opacity=".65"/>

                            <path d="M100 185 L143 170 L157 202 L113 219 Z"
                                fill="#e8d9ed" stroke="#cbbbd5" stroke-width="1"/>

                            <path d="M111 192 L139 183"
                                fill="none" stroke="#b7a3c0" stroke-width="1.5" opacity=".7"/>

                        </g>

                        <!-- Main glass body -->

                        <path
                            d="M111 103 H209 V123 C209 136 232 140 238 158 C241 167 242 176 242 187 V296 C242 328 219 351 187 351 H133 C101 351 78 328 78 296 V187 C78 176 79 167 82 158 C88 140 111 136 111 123 Z"
                            fill="url(#jarGlass)"
                            stroke="#bd929b"
                            stroke-width="2.4"
                        />

                        <!-- Open jar rim -->

                        <ellipse cx="160" cy="104" rx="49" ry="8"
                            fill="#d8b1b5"
                            stroke="#bd929b"
                            stroke-width="1.5"
                        />
                        
                        <ellipse cx="160" cy="102" rx="40" ry="5"
                            fill="#80616e"
                            opacity=".9"
                        />
                        
                        <ellipse cx="160" cy="101" rx="34" ry="3"
                            fill="#59434d"
                            opacity=".9"
                        />
                        
                        <path d="M115 104 Q160 113 205 104"
                            fill="none"
                            stroke="#fff"
                            stroke-width="1.5"
                            opacity=".5"
                        />

                        <!-- Glass reflections -->

                        <path
                            d="M95 170 C89 190 90 222 91 267"
                            stroke="#fff"
                            stroke-width="7"
                            stroke-linecap="round"
                            opacity=".65"
                            fill="none"
                        />

                        <path
                            d="M103 153 C98 170 98 184 99 196"
                            stroke="#fff"
                            stroke-width="3"
                            stroke-linecap="round"
                            opacity=".6"
                            fill="none"
                        />

                        <path
                            d="M228 176 C232 206 231 255 226 286"
                            stroke="#fff"
                            stroke-width="5"
                            stroke-linecap="round"
                            opacity=".42"
                            fill="none"
                        />

                        <path
                            d="M110 329 C132 343 188 343 210 329"
                            stroke="#fff"
                            stroke-width="4"
                            stroke-linecap="round"
                            opacity=".45"
                            fill="none"
                        />

                        <!-- Glass bottom -->

                        <path
                            d="M92 304 C104 337 126 344 160 344 C194 344 216 337 228 304"
                            stroke="#fff"
                            stroke-width="3"
                            opacity=".4"
                            fill="none"
                        />

                        <!-- Animated lid -->

                        <g class="jar-lid">
                        
                            <rect x="100" y="69" width="120" height="40" rx="9"
                                fill="url(#jarMetal)"
                                stroke="#b78791"
                                stroke-width="1.5"
                            />
                        
                            <ellipse cx="160" cy="70" rx="60" ry="9"
                                fill="#f6e1de"
                                stroke="#c99da4"
                                stroke-width="1.5"
                            />
                        
                            <path d="M106 84 H214 M106 92 H214 M106 100 H214"
                                stroke="#fff0eb"
                                stroke-width="1.5"
                                opacity=".55"
                                fill="none"
                            />
                        
                            <ellipse cx="160" cy="109" rx="54" ry="7"
                                fill="#e6c6c6"
                                stroke="#b78791"
                                stroke-width="1.2"
                            />
                        
                            <path d="M119 74 H180"
                                stroke="#fff"
                                stroke-width="3"
                                stroke-linecap="round"
                                opacity=".65"
                            />
                        
                        </g>

                    </svg>

                </button>

            </div>

            <article class="memory-note" aria-live="polite">

                <span class="memory-note-eyebrow">${t("noteEyebrow")}</span>

                <h3 class="memory-note-title">${t("waiting")}</h3>

                <p class="memory-note-text">
                    ${t("tap")}
                </p>

                <small class="memory-note-date" hidden></small>

                <span class="memory-note-mark">♡</span>

                <span class="memory-note-count"></span>

            </article>

        </div>

        <p class="memory-hint">
            ${t("again")}
        </p>

    `;

    const scene = section.querySelector(".memory-scene");
    const jar = section.querySelector(".memory-jar");
    const note = section.querySelector(".memory-note");
    const layout = section.querySelector(".memory-layout");
    const noteTitle = section.querySelector(".memory-note-title");
    const noteText = section.querySelector(".memory-note-text");
    const noteDate = section.querySelector(".memory-note-date");
    const hint = section.querySelector(".memory-hint");

    const noteCount = section.querySelector(".memory-note-count");

        
        if (hint) {
            const noteStack = document.createElement("div");
            noteStack.className = "memory-note-stack";
        
            note.parentNode.insertBefore(noteStack, note);
            noteStack.appendChild(hint);
            noteStack.appendChild(note);
        }

    let bag = [], seen = 0;
    let drawing = false;

    let lidOpen = false;

        function wait(ms) {
            return new Promise(function(resolve) {
                setTimeout(resolve, ms);
            });
        }
        
        async function openJarLid() {
            lidOpen = true;
        
            scene.classList.remove("is-closing");
            scene.classList.add("is-opening");
        
            await wait(700);
        }
        
        async function closeJarLid() {
            if (!lidOpen) return;
        
            scene.classList.remove("is-opening");
            scene.classList.add("is-closing");
        
            lidOpen = false;
        
            await wait(800);
        
            scene.classList.remove("is-closing");
        }

    if (!memories.length) {
        jar.disabled = true;
        jar.classList.add("is-empty");

        noteTitle.textContent = t("emptyTitle");
        noteText.textContent = t("emptyText")
        hint.textContent = t("emptyHint")
    } else {
        hint.textContent = t("again")
    }

function formatMemoryDate(value) {
    return fmt(value);
}


function smokeAway(count = 16, dissolve = true) {
    if (dissolve) note.classList.add("is-smoking");
    const l = layout.getBoundingClientRect();
    const n = note.getBoundingClientRect();

    for (let i = 0; i < count; i++) {
        const puff = document.createElement("i");
        puff.className = "smoke";
        puff.style.left = `${n.left - l.left + Math.random() * n.width}px`;
        puff.style.top = `${n.top - l.top + n.height * (0.15 + Math.random() * 0.75)}px`;
        puff.style.setProperty("--x", `${Math.random() * 90 - 45}px`);
        puff.style.setProperty("--d", `${Math.random() * 0.4}s`);
        layout.append(puff);
        setTimeout(() => puff.remove(), 2000);
    }
}

jar.addEventListener("click", async function() {

    if (drawing || !memories.length) return;

    drawing = true;
    if (hint) {
    hint.classList.add("is-revealed");
    }
        
    jar.disabled = true;

    let flight = null;

    try {

        // 1. Select a random memory.

        if (!bag.length) {                       // новый круг
            bag = memories.map((_, i) => i).sort(() => Math.random() - .5);
            seen = 0;
            scene.classList.remove("is-complete");
        }
        const memory = memories[bag.pop()];
        seen++;

        const displayTitle = memory.title && memory.body
            ? memory.title
            : t("noteEyebrow")

        const displayText = String(
            memory.body || memory.title || ""
        ).trim();

        const rawDate = String(memory.date || "");

        const dateText = formatMemoryDate(rawDate);


        // 2. Shake the jar.

        scene.classList.remove("is-rattling");
        scene.classList.remove("is-opening", "is-closing");

        scene.classList.add("is-rattling");

        await wait(420);

        scene.classList.remove("is-rattling");


        // 3. Open the lid.

        await openJarLid();


        // 4. Measure the actual positions.

        const layoutRect = layout.getBoundingClientRect();
        const jarRect = jar.getBoundingClientRect();
        const noteRect = note.getBoundingClientRect();

        const paperWidth = 48;
        const paperHeight = 64;

        // The paper starts at the actual jar opening.

        const startX =
            jarRect.left - layoutRect.left + jarRect.width * 0.5;

        const startY =
            jarRect.top - layoutRect.top + jarRect.height * (104 / 390);

        const targetX =
            noteRect.left - layoutRect.left + noteRect.width / 2;

        const targetY =
            noteRect.top - layoutRect.top + noteRect.height / 2;

        const startLeft = startX - paperWidth / 2;
        const startTop = startY - paperHeight / 2;

        const targetLeft = targetX - paperWidth / 2;
        const targetTop = targetY - paperHeight / 2;

        const h0 = paperHeight * 0.46;
        const exitY = startY - h0 / 2 - 12;   // где записка уже полностью над горлышком


        // 5. Calculate a different flight curve for each layout.

        const mobile = window.matchMedia("(max-width: 680px)").matches;

        const points = [{ x: startX, y: exitY }];
        
        function cubicPoint(p0, p1, p2, p3, t) {
            const u = 1 - t;
        
            return {
                x: u * u * u * p0.x +
                    3 * u * u * t * p1.x +
                    3 * u * t * t * p2.x +
                    t * t * t * p3.x,
        
                y: u * u * u * p0.y +
                    3 * u * u * t * p1.y +
                    3 * u * t * t * p2.y +
                    t * t * t * p3.y
            };
        }
        
        function addCurve(p0, p1, p2, p3, steps) {
            for (let i = 1; i <= steps; i++) {
                points.push(cubicPoint(p0, p1, p2, p3, i / steps));
            }
        }
        
        const start = { x: startX, y: exitY };
        const target = { x: targetX, y: targetY };
        
        if (mobile) {
            const sideX = Math.max(
                startX + 12,
                Math.min(
                    layoutRect.width - paperWidth / 2 - 8,
                    jarRect.left - layoutRect.left + jarRect.width * 0.88
                )
            );
        
            const upper = {
                x: sideX,
                y: Math.max(14, exitY - 55)
            };
        
            const lower = {
                x: sideX,
                y: jarRect.bottom - layoutRect.top + paperHeight / 2 + 18
            };
        
            // Сначала заметка поднимается, затем обходит банку справа.
            addCurve(
                start,
                { x: startX, y: exitY - 95 },
                { x: sideX, y: exitY - 110 },
                upper,
                14
            );
        
            // Спускается вдоль внешней стороны банки.
            addCurve(
                upper,
                { x: sideX + 10, y: upper.y + 75 },
                { x: sideX + 10, y: lower.y - 75 },
                lower,
                16
            );
        
            // Обходит дно банки и мягко направляется к карточке.
            addCurve(
                lower,
                { x: sideX, y: lower.y + 70 },
                { x: targetX, y: targetY - 75 },
                target,
                16
            );
        
        } else {
            const controlX = startX + (targetX - startX) * 0.55;
        
            const controlY = Math.min(exitY, targetY) -
                Math.min(90, jarRect.height * 0.23);
        
            for (let i = 1; i <= 36; i++) {
                const t = i / 36;
                const u = 1 - t;
        
                points.push({
                    x: u * u * startX +
                        2 * u * t * controlX +
                        t * t * targetX,
        
                    y: u * u * exitY +
                        2 * u * t * controlY +
                        t * t * targetY
                });
            }
        }


        // 6. Create the folded paper.

        flight = document.createElement("div");
        flight.className = "memory-flight";

        flight.style.left = `${startLeft}px`;
        flight.style.top = `${startTop}px`;

        const paper = document.createElement("div");
        paper.className = "memory-flight-paper";

        const stamp = document.createElement("span");
        stamp.className = "memory-flight-stamp";
        stamp.textContent = "♡";

        const content = document.createElement("div");
        content.className = "memory-flight-content";

        const eyebrow = document.createElement("span");
        eyebrow.className = "memory-note-eyebrow";
        eyebrow.textContent = t("noteEyebrow")

        const title = document.createElement("h3");
        title.className = "memory-note-title";
        title.textContent = displayTitle;

        const text = document.createElement("p");
        text.className = "memory-note-text";
        text.textContent = displayText;

        const date = document.createElement("small");
        date.className = "memory-note-date";
        date.textContent = dateText;
        date.hidden = !rawDate;

        const mark = document.createElement("span");
        mark.className = "memory-note-mark";
        mark.textContent = "♡";

        content.append(eyebrow, title, text, date, mark);
        paper.append(stamp, content);
        flight.append(paper);

        layout.append(flight);


        // 7. Launch the paper from the opening.

        const yLow = startY + h0 / 2 + 2;     // записка спрятана внутри банки
        const rise = [];
        for (let i = 0; i < 8; i++) {
          const t = i / 8;
          rise.push({ x: startX, y: yLow + (exitY - yLow) * (1 - (1 - t) ** 2) });
        }
        points.unshift(...rise);

        const flightKeyframes = points.map(function(point, index) {
            const progress = index / (points.length - 1);
        
            const scale = 0.46 + 0.54 * Math.min(1, progress * 3.5);
            const lift = 12 * (1 - Math.min(1, progress * 7));
            const rotation = -11 + 8 * Math.sin(progress * Math.PI) + 8 * progress;
        
            // сколько записки ещё ниже края горлышка: это скрываем
            const below = point.y + lift + paperHeight * scale / 2 - startY;
            const cut = index <= rise.length + 1 && below > 0 ? Math.min(paperHeight, below / scale) : -60;
        
            return {
                left: `${point.x - paperWidth / 2}px`,
                top: `${point.y - paperHeight / 2}px`,
                opacity: 1,
                clipPath: `inset(-60px -60px ${cut}px -60px)`,
                transform: `translateY(${lift}px) scale(${scale}) rotate(${rotation}deg)`,
                offset: progress
            };
        });

        
        
        const travel = flight.animate(flightKeyframes, {
            duration: mobile ? 1850 : 1450,
            easing: "linear",
            fill: "forwards"
            
         });

        smokeAway();
            
        // 8. Close the lid while the paper is travelling.

        await wait(280);

        const closing = closeJarLid();


        // Wait until the paper reaches the memory card.

        await travel.finished;
        await closing;


// 9. Новая записка проявляется под дымком
note.classList.remove("is-smoking");
note.classList.add("is-hidden");

const hintTopBefore = hint ? hint.getBoundingClientRect().top : null;

noteTitle.textContent = displayTitle;
noteText.textContent = displayText;
noteDate.textContent = dateText;
noteDate.hidden = !rawDate;

noteCount.textContent = `№ ${seen}`;

if (hint && hintTopBefore !== null) {
    const hintTopAfter = hint.getBoundingClientRect().top;
    const shift = hintTopBefore - hintTopAfter;

    if (Math.abs(shift) > 1) {
        hint.animate(
            [
                { transform: `translateY(${shift}px)` },
                { transform: "translateY(0)" }
            ],
            {
                duration: 420,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)"
            }
        );
    }
}

const nr = note.getBoundingClientRect();
const lr = layout.getBoundingClientRect();
const cx = nr.left - lr.left + nr.width / 2;
const cy = nr.top - lr.top + nr.height / 2;

await flight.animate([
    { left: `${targetLeft}px`, top: `${targetTop}px` },
    { left: `${cx - paperWidth / 2}px`, top: `${cy - paperHeight / 2}px` }
], { duration: 260, easing: "ease-out", fill: "forwards" }).finished;

smokeAway(10, false);
note.classList.remove("is-hidden");
note.classList.add("is-arriving");
flight.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: "forwards" });

await wait(900);
note.classList.remove("is-arriving");
flight.remove();
flight = null;

if (!bag.length) {
    scene.classList.add("is-complete");
    hint.textContent = t("allDone");
} else {
    hint.textContent = t("again")
}
            
note.classList.remove("is-smoking");


    } catch (error) {

        console.error("Memory animation error:", error);

    } finally {
        
        if (flight) flight.remove();
        layout.classList.remove("is-transferring");
        note.classList.remove("is-smoking");
        note.classList.remove("is-smoking", "is-hidden", "is-arriving");

        if (lidOpen) {
            await closeJarLid();
        }

        scene.classList.remove(
            "is-rattling",
            "is-opening",
            "is-closing"
        );

        jar.disabled = false;
        drawing = false;

    }

});
        
        
        function reserveSpace() {

        // Mobile: use the actual content height.
        // Do not temporarily reveal the hint during measurements.
        if (window.matchMedia("(max-width: 680px)").matches) {
           layout.style.minHeight = "";
           return;
         }
                
            const keep = {
                title: noteTitle.textContent,
                text: noteText.textContent,
                date: noteDate.textContent,
                dateHidden: noteDate.hidden,
                hintRevealed: hint.classList.contains("is-revealed")
            };
        
            const noteStack = note.parentElement;
            const mobile = window.matchMedia("(max-width: 680px)").matches;
        
            const sceneHeight = scene.getBoundingClientRect().height;
            const stackMargin = parseFloat(getComputedStyle(noteStack).marginTop) || 0;
        
            // Temporarily reveal the hint to include its height in measurements.
            const hintTransition = hint.style.transition;
        
            if (memories.length) {
                hint.style.transition = "none";
                hint.classList.add("is-revealed");
                void hint.offsetHeight;
            }
        
            let maxStackHeight = noteStack.offsetHeight + stackMargin;
        
            for (const m of memories) {
                noteTitle.textContent = m.title && m.body ? m.title : t("noteEyebrow");
                noteText.textContent = String(m.body || m.title || "").trim();
                noteDate.textContent = formatMemoryDate(String(m.date || ""));
                noteDate.hidden = !m.date;
        
                maxStackHeight = Math.max(
                    maxStackHeight,
                    noteStack.offsetHeight + stackMargin
                );
            }
        
            // Restore the displayed memory.
            noteTitle.textContent = keep.title;
            noteText.textContent = keep.text;
            noteDate.textContent = keep.date;
            noteDate.hidden = keep.dateHidden;
        
            if (!keep.hintRevealed) {
                hint.classList.remove("is-revealed");
            }
        
            hint.style.transition = hintTransition;
        
            // Desktop: jar and note are side by side.
            // Mobile: jar and note are stacked vertically.
            const requiredHeight = mobile
                ? sceneHeight + maxStackHeight
                : Math.max(sceneHeight, maxStackHeight);
        
            layout.style.minHeight = Math.ceil(requiredHeight) + "px";
        }
        
        let resizeTimer;
        addEventListener("resize", () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => { if (section.isConnected && !drawing) reserveSpace(); }, 200);
        });
        
        view.replaceChildren(section);
        reserveSpace();
        view.scrollIntoView({ behavior: "smooth" });

        }

        function openMoment(item) {
            const dialog = document.createElement("dialog");
            dialog.className = "letter";
        
            const close = document.createElement("button");
            close.textContent = "×";
            close.setAttribute("aria-label", t("close"));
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
                dialog.append(t("photoSoon"));
            }
        
            dialog.onclose = () => dialog.remove();
            document.body.append(dialog);
            dialog.showModal();
        }

        async function api(path, body) {
          const res = await fetch(`${API_URL}${path}`, {
            method: body ? "POST" : "GET",
            credentials: "include",
            headers: body ? { "Content-Type": "application/json" } : {},
            body: body && JSON.stringify(body)
          });
          if (res.status === 401) toLogin();
          if (!res.ok) throw new Error(res.status);
          return res.json();
        }
        
        async function showFuture(scroll = true) {
            const view = $("view");
            if (scroll) view.scrollIntoView({ behavior: "smooth" });
        
            try {
                if (scroll) view.classList.add("fading");
        
                const [{ me, plans }] = await Promise.all([
                    api("/api/plans"),
                    new Promise(r => setTimeout(r, scroll ? 250 : 0))
                ]);
        
                const form = document.createElement("form");
                form.className = "plan-form";
        
                const input = document.createElement("input");
                input.maxLength = 200;
                input.placeholder = t("planPlaceholder");
        
                const add = document.createElement("button");
                add.textContent = t("add");
                form.append(input, add);
        
                form.onsubmit = async e => {
                    e.preventDefault();
                    if (!input.value.trim()) return;
        
                    add.disabled = true;
        
                    try {
                        await api("/api/plans", { text: input.value });
                        await showFuture(false);
                    } catch {
                        add.disabled = false;
                    }
                };
        
                const list = plans.map(p => {
                    const row = document.createElement("article");
                    row.className = `item plan ${p.status}`;
        
                    const who = document.createElement("small");
                    who.textContent = p.author;
        
                    const text = document.createElement("p");
                    text.textContent = p.text;
        
                    const actions = document.createElement("div");
                    actions.className = "plan-actions";
        
                    const act = (label, run) => {
                        const b = document.createElement("button");
                        b.type = "button";
                        b.textContent = label;
                        b.onclick = async () => {
                            b.disabled = true;
                            try {
                                await run();
                                await showFuture(false);
                            } catch {
                                b.disabled = false;
                            }
                        };
                        actions.append(b);
                    };
        
                    const setStatus = status => () => api("/api/plans/status", { id: p.id, status });
        
                    if (p.status === "planned") {
                        act(t("done"), setStatus("completed"));
                        act(t("cancel"), setStatus("cancelled"));
                    } else {
                        act(t("back"), setStatus("planned"));
                    }
        
                    if (p.author === me) act("×", () => api("/api/plans/delete", { id: p.id }));
        
                    row.append(who, text, actions);
                    return row;
                });
        
                view.dataset.type = "future";
                view.replaceChildren(form, ...(list.length ? list : [t("noPlans")]));
                view.classList.remove("fading");
        
            } catch {
                view.dataset.type = "future";
                view.replaceChildren(t("failed"));
                view.classList.remove("fading");
            }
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
          $("view").replaceChildren(...(list.length ? list : [t("soon")]));
          [...$("view").children].forEach((el, i) => el.style.setProperty("--i", i));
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
                close.setAttribute("aria-label", t("close"));
                close.onclick = () => dialog.close();
        
                const date = fmt(letter.date);
        
                dialog.append(close);
        
                for (const [tag, text] of [["small", date], ["h3", letter.title], ["p", letter.body]]) {
                    if (!text) continue;
        
                    const el = document.createElement(tag);
                    el.textContent = text;
                    dialog.append(el);
                }
        
                dialog.onclose = () => {
                    dialog.remove();
                    envelope.classList.remove("open");
                };
        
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
