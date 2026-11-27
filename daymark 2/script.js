
/* =========================================
   DAYMARK — COMPLETE APPLICATION LOGIC
   ========================================= */

(() => {
  "use strict";

  // Keep the original storage key.
  const KEY = "daymark.v1";

  const $ = (selector, root = document) =>
    root.querySelector(selector);

  const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];

  const uid = () =>
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8);

  // =====================================
  // DATE HELPERS
  // =====================================

  function dateKey(date) {
    const d = new Date(date);

    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  function startOfDay(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function formatTime(timestamp) {
    if (!timestamp) return "";

    return new Date(timestamp).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit"
    });
  }

  function formatDate(date) {
    return new Date(date).toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric"
    });
  }

  // =====================================
  // LOCAL STORAGE
  // =====================================

  function createSampleTasks() {
    const now = Date.now();
    const minute = 60000;

    return [
      {
        id: uid(),
        text: "Review the week and choose one priority",
        done: true,
        at: now - 90 * minute,
        doneAt: now - 80 * minute,
        plannedDate: dateKey(new Date())
      },
      {
        id: uid(),
        text: "Read a few pages of something inspiring",
        done: false,
        at: now - 60 * minute,
        doneAt: null,
        plannedDate: dateKey(new Date())
      },
      {
        id: uid(),
        text: "Take a short walk and reset",
        done: false,
        at: now - 35 * minute,
        doneAt: null,
        plannedDate: dateKey(new Date())
      },
      {
        id: uid(),
        text: "Prepare a fresh start for tomorrow",
        done: false,
        at: now - 10 * minute,
        doneAt: null,
        plannedDate: dateKey(new Date())
      }
    ];
  }

  function loadTasks() {
    try {
      const saved = localStorage.getItem(KEY);

      if (saved === null) {
        return createSampleTasks();
      }

      const parsed = JSON.parse(saved);

      if (!Array.isArray(parsed)) {
        return createSampleTasks();
      }

      // Preserve existing task IDs and content.
      return parsed.map(task => ({
        ...task,
        id: task.id || uid(),
        text: String(task.text || ""),
        done: Boolean(task.done),
        at: Number(task.at) || Date.now(),
        doneAt: task.doneAt || null
      }));

    } catch (error) {
      console.error("Could not load DAYMARK tasks:", error);
      return createSampleTasks();
    }
  }

  const state = {
    tasks: loadTasks(),
    filter: "all",
    view: "today",
    selectedDate: new Date(),
    weekOffset: 0
  };

  function saveTasks() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state.tasks));
    } catch (error) {
      console.error("Could not save DAYMARK tasks:", error);
    }
  }

  // =====================================
  // CLOCK AND GREETING
  // =====================================

  function updateClock() {
    const now = new Date();
    const hour = now.getHours();

    let greeting = "Good evening.";

    if (hour < 5) greeting = "Still awake?";
    else if (hour < 12) greeting = "Good morning.";
    else if (hour < 18) greeting = "Good afternoon.";
    else if (hour < 22) greeting = "Good evening.";
    else greeting = "Good night.";

    $("#greeting").textContent = greeting;

    $("#stampMonth").textContent =
      now.toLocaleDateString("en-US", {
        month: "short"
      }).toUpperCase();

    $("#stampDay").textContent = now.getDate();

    $("#stampWeekday").textContent =
      now.toLocaleDateString("en-US", {
        weekday: "short"
      }).toUpperCase();

    $("#topDate").textContent =
      now.toLocaleDateString("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric"
      }).toUpperCase();
  }

  // =====================================
  // TODAY — TASK RENDERING
  // =====================================

  function createTaskElement(task, index) {
    const li = document.createElement("li");

    li.className = "task" + (task.done ? " done" : "");
    li.dataset.id = task.id;

    li.style.animationDelay = `${Math.min(index, 7) * 40}ms`;

    li.innerHTML = `
      <button
        class="check-btn"
        data-action="toggle"
        aria-label="Toggle task completion"
        aria-pressed="${task.done}"
      >
        <span class="check-circle"></span>
      </button>

      <div class="task-content">
        <span class="task-title"></span>
        <span class="task-meta"></span>
      </div>

      <button
        class="icon-btn"
        data-action="edit"
        aria-label="Edit task"
      >
        <svg viewBox="0 0 24 24" fill="none"
          stroke="currentColor" stroke-width="1.6">
          <path d="m4 16.5-.8 4.3 4.3-.8L20 7.5 16.5 4zM14.8 5.7l3.5 3.5"/>
        </svg>
      </button>

      <button
        class="icon-btn"
        data-action="delete"
        aria-label="Delete task"
      >
        <svg viewBox="0 0 24 24" fill="none"
          stroke="currentColor" stroke-width="1.6">
          <path d="M4.5 7h15M9 7V4.5h6V7m-8 0 1 13h8l1-13"/>
        </svg>
      </button>
    `;

    $(".task-title", li).textContent = task.text;

    $(".task-meta", li).textContent = task.done
      ? `completed ${formatTime(task.doneAt || task.at)}`
      : `added ${formatTime(task.at)}`;

    return li;
  }

  function renderToday() {
    const all = state.tasks;

    const completed = all.filter(task => task.done).length;
    const remaining = all.length - completed;

    const percentage = all.length
      ? Math.round((completed / all.length) * 100)
      : 0;

    $("#pct").textContent = percentage;

    $("#tally").textContent =
      `${completed} done · ${remaining} left`;

    $("#progressFill").style.width = percentage + "%";

    $("#progressFraction").textContent =
      `${completed} / ${all.length}`;

    let progressMessage = "One small step is enough.";

    if (!all.length) {
      progressMessage = "A fresh page is waiting.";
    } else if (percentage === 100) {
      progressMessage = "Every mark made. Take a breath.";
    } else if (percentage >= 50) {
      progressMessage = "You are finding your rhythm.";
    } else if (completed > 0) {
      progressMessage = "A start is a start.";
    }

    $("#progressNote").textContent = progressMessage;

    $("#cAll").textContent = all.length;
    $("#cActive").textContent = remaining;
    $("#cDone").textContent = completed;

    const visibleTasks = all.filter(task => {
      if (state.filter === "active") return !task.done;
      if (state.filter === "done") return task.done;
      return true;
    });

    $("#tasks").replaceChildren(
      ...visibleTasks.map(createTaskElement)
    );

    const empty = visibleTasks.length === 0;

    $("#empty").hidden = !empty;

    const emptyMessages = {
      all: [
        "A clear page.",
        "Add a small intention to begin."
      ],
      active: [
        "All caught up.",
        "No open tasks right now. Enjoy the breathing room."
      ],
      done: [
        "Every beginning counts.",
        "Completed tasks will appear here."
      ]
    };

    $("#emptyTitle").textContent =
      emptyMessages[state.filter][0];

    $("#emptyText").textContent =
      emptyMessages[state.filter][1];
  }

  function setFilter(filter) {
    state.filter = filter;

    $$(".filters button").forEach(button => {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.filter === filter)
      );
    });

    renderToday();
  }

  // =====================================
  // ADD, EDIT, DELETE AND COMPLETE TASKS
  // =====================================

  function addTask(text, date = new Date()) {
    const cleanText = text.trim();

    if (!cleanText) return;

    state.tasks.push({
      id: uid(),
      text: cleanText,
      done: false,
      at: Date.now(),
      doneAt: null,
      plannedDate: dateKey(startOfDay(date))
    });

    saveTasks();
    renderAll();
  }

  function updateTask(id, callback) {
    const task = state.tasks.find(item => item.id === id);

    if (!task) return;

    callback(task);

    saveTasks();
    renderAll();
  }

  function handleTaskActions(event) {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    const row = button.closest("[data-id]");

    if (!row) return;

    const id = row.dataset.id;

    const task = state.tasks.find(item => item.id === id);

    if (!task) return;

    const action = button.dataset.action;

    // COMPLETE / UNCOMPLETE
    if (action === "toggle") {
      updateTask(id, item => {
        item.done = !item.done;
        item.doneAt = item.done ? Date.now() : null;
      });
    }

    // DELETE
    if (action === "delete") {
      state.tasks = state.tasks.filter(item => item.id !== id);

      saveTasks();
      renderAll();
    }

    // EDIT
    if (action === "edit") {
      const title = $(".task-title", row);

      const input = document.createElement("input");

      input.className = "edit-input";
      input.value = task.text;
      input.maxLength = 120;

      title.replaceWith(input);

      input.focus();
      input.select();

      let finished = false;

      function finish(save) {
        if (finished) return;

        finished = true;

        const value = input.value.trim();

        if (save && value) {
          updateTask(id, item => {
            item.text = value;
          });
        } else {
          renderAll();
        }
      }

      input.addEventListener("keydown", event => {
        if (event.key === "Enter") finish(true);
        if (event.key === "Escape") finish(false);
      });

      input.addEventListener("blur", () => finish(true));
    }
  }

  // =====================================
  // PLANNER — WEEKLY CALENDAR
  // =====================================

  function getWeekDates() {
    const base = new Date();

    base.setDate(base.getDate() + state.weekOffset * 7);

    const monday = startOfDay(base);

    monday.setDate(
      monday.getDate() - ((monday.getDay() + 6) % 7)
    );

    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      return date;
    });
  }

  function getTaskDate(task) {
    return task.plannedDate || dateKey(task.at);
  }

  function renderPlanner() {
    const days = getWeekDates();

    const selectedKey = dateKey(state.selectedDate);

    const first = days[0];
    const last = days[6];

    const sameMonth =
      first.getMonth() === last.getMonth();

    $("#plannerMonth").textContent = sameMonth
      ? first.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric"
      })
      : `${first.toLocaleDateString("en-US", {
        month: "short"
      })} — ${last.toLocaleDateString("en-US", {
        month: "short",
        year: "numeric"
      })}`;

    const weekStrip = $("#weekStrip");

    weekStrip.replaceChildren(
      ...days.map(date => {
        const button = document.createElement("button");

        const key = dateKey(date);

        const hasPlans = state.tasks.some(
          task => getTaskDate(task) === key
        );

        button.type = "button";

        button.className =
          "day-button" +
          (key === selectedKey ? " selected" : "") +
          (hasPlans ? " has-plans" : "");

        button.dataset.date = key;

        const weekday = document.createElement("small");
        weekday.textContent = date
          .toLocaleDateString("en-US", { weekday: "short" })
          .toUpperCase();

        const number = document.createElement("strong");
        number.textContent = date.getDate();

        const dot = document.createElement("i");

        button.append(weekday, number, dot);

        return button;
      })
    );

    $("#selectedDateLabel").textContent =
      formatDate(state.selectedDate);

    const plans = state.tasks.filter(
      task => getTaskDate(task) === selectedKey
    );

    $("#selectedCount").textContent =
      `${plans.length} ${plans.length === 1 ? "plan" : "plans"}`;

    const host = $("#plannerTasks");

    if (!plans.length) {
      host.innerHTML = `
        <p class="planner-empty">
          No plans for this day yet.
          Keep it open, or add something small.
        </p>
      `;
      return;
    }

    host.replaceChildren(
      ...plans.map(task => {
        const row = document.createElement("div");

        row.className =
          "planner-task" + (task.done ? " done-plan" : "");

        const dot = document.createElement("span");
        dot.className = "dot";

        const text = document.createElement("span");
        text.textContent = task.text;

        row.append(dot, text);

        return row;
      })
    );
  }

  // =====================================
  // INSIGHTS — STATISTICS AND CHART
  // =====================================

  function renderInsights() {
    const all = state.tasks;

    const completed = all.filter(task => task.done);

    const active = all.length - completed.length;

    const rate = all.length
      ? Math.round((completed.length / all.length) * 100)
      : 0;

    $("#totalDone").textContent = completed.length;

    $("#completionRate").innerHTML =
      `${rate}<small>%</small>`;

    $("#totalTasks").textContent = all.length;

    // Weekly activity chart

    const today = startOfDay(new Date());

    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today);

      date.setDate(today.getDate() - (6 - index));

      const key = dateKey(date);

      const count = completed.filter(task => {
        const completedDate = task.doneAt || task.at;
        return dateKey(completedDate) === key;
      }).length;

      return { date, count };
    });

    const max = Math.max(1, ...days.map(day => day.count));

    const chart = $("#weekChart");

    chart.replaceChildren(
      ...days.map(({ date, count }) => {
        const column = document.createElement("div");
        column.className = "chart-column";

        const wrap = document.createElement("div");
        wrap.className = "chart-bar-wrap";

        const bar = document.createElement("div");
        bar.className = "chart-bar";

        bar.style.height =
          (count ? Math.max(8, count / max * 100) : 3) + "%";

        wrap.appendChild(bar);

        const label = document.createElement("small");

        label.textContent = date
          .toLocaleDateString("en-US", { weekday: "short" })
          .slice(0, 1);

        column.append(wrap, label);

        return column;
      })
    );

    // Reflection

    $("#reflectionText").textContent = completed.length
      ? `You've completed ${completed.length} ${completed.length === 1 ? "task" : "tasks"
      } in this little collection. Small steps add up.`
      : "Showing up is a meaningful first step. Keep making room for what matters.";

    // Recent completed tasks

    const wins = completed
      .slice()
      .sort((a, b) => (b.doneAt || b.at) - (a.doneAt || a.at))
      .slice(0, 6);

    $("#recentCount").textContent =
      `${wins.length} ${wins.length === 1 ? "ITEM" : "ITEMS"}`;

    const host = $("#recentWins");

    if (!wins.length) {
      host.innerHTML = `
        <p class="planner-empty">
          Your completed tasks will become little reminders
          of progress here.
        </p>
      `;
      return;
    }

    host.replaceChildren(
      ...wins.map(task => {
        const row = document.createElement("div");
        row.className = "recent-win";

        const check = document.createElement("span");
        check.className = "win-check";
        check.textContent = "✓";

        const text = document.createElement("span");
        text.textContent = task.text;

        const time = document.createElement("time");

        time.textContent = new Date(
          task.doneAt || task.at
        ).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric"
        });

        row.append(check, text, time);

        return row;
      })
    );
  }

  // =====================================
  // NAVIGATION
  // =====================================

  function showView(name) {
    const validViews = ["today", "planner", "insights"];

    if (!validViews.includes(name)) return;

    state.view = name;

    $$(".view").forEach(view => {
      const active = view.dataset.page === name;

      view.hidden = !active;
      view.classList.toggle("active", active);
    });

    $$("[data-view]").forEach(button => {
      const active = button.dataset.view === name;

      button.classList.toggle("active", active);

      if (active) {
        button.setAttribute("aria-current", "page");
      } else {
        button.removeAttribute("aria-current");
      }
    });

    if (name === "planner") renderPlanner();

    if (name === "insights") renderInsights();

    // Scroll the correct screen to its beginning.
    const shell = $(".app-shell");

    if (window.innerWidth > 760) {
      shell.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  // =====================================
  // RENDER EVERYTHING
  // =====================================

  function renderAll() {
    renderToday();

    if (state.view === "planner") {
      renderPlanner();
    }

    if (state.view === "insights") {
      renderInsights();
    }
  }

  // =====================================
  // EVENT LISTENERS
  // =====================================

  // Page navigation
  $$(".nav-link, .mobile-nav-link").forEach(button => {
    button.addEventListener("click", () => {
      showView(button.dataset.view);
    });
  });

  // Task completion, editing and deleting
  $("#tasks").addEventListener("click", handleTaskActions);

  // Task filters
  $(".filters").addEventListener("click", event => {
    const button = event.target.closest("[data-filter]");

    if (button) {
      setFilter(button.dataset.filter);
    }
  });

  // Add task
  $("#addForm").addEventListener("submit", event => {
    event.preventDefault();

    const input = $("#newTask");

    if (!input.value.trim()) return;

    addTask(input.value);

    input.value = "";
    input.focus();
  });

  // Remove completed tasks
  $("#tidy").addEventListener("click", () => {
    state.tasks = state.tasks.filter(task => !task.done);

    saveTasks();
    renderAll();
  });

  // Select planner date
  $("#weekStrip").addEventListener("click", event => {
    const button = event.target.closest("[data-date]");

    if (!button) return;

    const [year, month, day] =
      button.dataset.date.split("-").map(Number);

    state.selectedDate = new Date(year, month - 1, day);

    renderPlanner();
  });

  // Previous week
  $("#prevWeek").addEventListener("click", () => {
    state.weekOffset--;

    state.selectedDate.setDate(
      state.selectedDate.getDate() - 7
    );

    renderPlanner();
  });

  // Next week
  $("#nextWeek").addEventListener("click", () => {
    state.weekOffset++;

    state.selectedDate.setDate(
      state.selectedDate.getDate() + 7
    );

    renderPlanner();
  });

  // Add a plan to selected date
  $("#plannerAddForm").addEventListener("submit", event => {
    event.preventDefault();

    const input = $("#plannerInput");

    if (!input.value.trim()) return;

    addTask(input.value, state.selectedDate);

    input.value = "";

    renderPlanner();
  });

  // =====================================
  // INITIALIZE APP
  // =====================================

  updateClock();

  renderAll();

  showView("today");

  // Refresh greeting and date periodically.
  setInterval(updateClock, 30000);

})();
