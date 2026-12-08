(function () {
  "use strict";

  var data = window.WAYFARE_DATA;
  var state = {
    role: "student",
    screen: "today",
    preference: null,
    mode: "shuttle",
    departureId: "shuttle-2",
    routeId: "covered",
    liveFilter: "All",
    waiting: null,
    noShows: 0,
    reports: [],
    announcements: data.announcements.slice(),
    safeDriveEnabled: false,
    driveMode: false,
    parked: false,
    sharing: false,
    tripShared: false
  };
  var tabs = [
    ["today", "Today"],
    ["live", "Live"],
    ["wait", "Wait"],
    ["drive", "Drive"],
    ["walk", "Walk"],
    ["safety", "Safety"],
    ["safe-drive", "Safe Drive"],
    ["alerts", "Alerts"]
  ];
  var stopNames = data.stops.map(function (stop) { return stop.name; });

  function byId(id) { return document.getElementById(id); }
  function create(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function minutes(time) {
    var parts = time.split(":").map(Number);
    return parts[0] * 60 + parts[1];
  }
  function timeAt(total) {
    var wrapped = (total + 1440) % 1440;
    var hours = Math.floor(wrapped / 60);
    var mins = wrapped % 60;
    return String(hours).padStart(2, "0") + ":" + String(mins).padStart(2, "0");
  }
  function displayTime(time) {
    var parts = time.split(":").map(Number);
    var hour = parts[0] % 12 || 12;
    return hour + ":" + String(parts[1]).padStart(2, "0") + (parts[0] < 12 ? " AM" : " PM");
  }
  function selectedDeparture() {
    return data.departures.find(function (item) { return item.id === state.departureId; }) || null;
  }
  function routesForMode(mode) {
    return data.departures.filter(function (departure) { return departure.mode === mode; });
  }
  function currentRoute() {
    return data.routes.find(function (route) { return route.id === state.routeId; });
  }
  function makeButton(text, className, handler) {
    var button = create("button", className || "btn", text);
    button.type = "button";
    button.addEventListener("click", handler);
    return button;
  }
  function setRole(role) {
    state.role = role;
    byId("role-select").value = role;
    byId("student-view").hidden = role !== "student";
    byId("driver-view").hidden = role !== "driver";
    byId("university-view").hidden = role !== "university";
    renderAll();
    window.scrollTo(0, 0);
  }
  function setScreen(screen) {
    state.screen = screen;
    document.querySelectorAll("#student-view .screen").forEach(function (section) {
      section.hidden = section.id !== screen;
    });
    document.querySelectorAll("#student-tabs .tab").forEach(function (button) {
      button.setAttribute("aria-selected", String(button.dataset.screen === screen));
    });
    window.scrollTo(0, 0);
  }
  function renderTabs() {
    var nav = byId("student-tabs");
    nav.replaceChildren();
    tabs.forEach(function (tab) {
      var button = makeButton(tab[1], "tab", function () { setScreen(tab[0]); });
      button.dataset.screen = tab[0];
      button.setAttribute("aria-selected", String(tab[0] === state.screen));
      nav.appendChild(button);
    });
  }
  function renderOnboarding() {
    byId("onboarding").hidden = state.preference !== null || state.role !== "student";
    byId("preference-select").value = state.preference || "ride";
  }
  function setPreference(preference) {
    state.preference = preference;
    state.mode = preference === "drive" ? "drive" : "shuttle";
    if (state.mode === "shuttle") state.departureId = "shuttle-2";
    renderAll();
  }
  function renderDepartureOptions() {
    var modeSelect = byId("trip-mode");
    modeSelect.value = state.mode;
    var field = byId("departure-field");
    var select = byId("departure-select");
    var departures = routesForMode(state.mode);
    field.hidden = departures.length === 0;
    select.replaceChildren();
    departures.forEach(function (departure) {
      var option = create("option");
      option.value = departure.id;
      option.textContent = departure.name + " · departs " + displayTime(departure.departure);
      select.appendChild(option);
    });
    if (departures.length) {
      if (!departures.some(function (departure) { return departure.id === state.departureId; })) {
        state.departureId = departures[0].id;
      }
      select.value = state.departureId;
    }
  }
  function tripPlan() {
    var classAt = minutes(data.class.time);
    var route = currentRoute();
    if (state.mode === "walk") {
      var leaveWalk = classAt - route.minutes;
      return {
        leave: timeAt(leaveWalk),
        title: route.name,
        detail: route.minutes + " min walk to " + data.class.name + "."
      };
    }
    if (state.mode === "drive") {
      var driveMinutes = 22;
      var campusWalk = 8;
      var parkingBuffer = 5;
      return {
        leave: timeAt(classAt - driveMinutes - campusWalk - parkingBuffer),
        title: "Drive to Library Garage",
        detail: driveMinutes + " min drive + " + parkingBuffer + " min parking buffer + " + campusWalk + " min walk."
      };
    }
    var departure = selectedDeparture();
    if (!departure) return null;
    var leaveTransit = minutes(departure.departure) - departure.walkToStop - departure.buffer;
    var delay = departure.status.match(/\+(\d+)\s*min/);
    var arrivalAtCampus = minutes(departure.departure) + departure.rideMinutes + (delay ? Number(delay[1]) : 0);
    var classArrival = timeAt(arrivalAtCampus + route.minutes);
    return {
      leave: timeAt(leaveTransit),
      title: departure.name + " · departs " + displayTime(departure.departure),
      detail: "Walk " + departure.walkToStop + " min to " + departure.stop + ", allow " + departure.buffer +
        " min before departure. Estimated class arrival " + displayTime(classArrival) + "."
    };
  }
  function renderTripPlan() {
    var plan = tripPlan();
    var host = byId("trip-calculation");
    host.replaceChildren();
    if (!plan) return;
    var leave = create("div");
    var strong = create("strong", "", "Leave by " + displayTime(plan.leave));
    leave.appendChild(strong);
    var forText = create("div", "sub", "for " + plan.title);
    var detail = create("div", "sub", plan.detail);
    host.append(leave, forText, detail);
  }
  function renderDepartures() {
    var homeList = byId("home-list");
    homeList.replaceChildren();
    data.departures.slice(0, 3).forEach(function (departure) {
      var card = create("article", "card departure-card");
      var info = create("div");
      info.append(
        create("h3", "", departure.name),
        create("p", "sub", departure.type + " · departs " + displayTime(departure.departure))
      );
      var eta = create("span", "eta", departure.eta + " min");
      var status = create("span", "status" + (departure.status.indexOf("Delayed") === 0 ? " bad" : ""), departure.status);
      info.appendChild(status);
      card.append(info, eta);
      homeList.appendChild(card);
    });
  }
  function renderToday() {
    var plan = tripPlan();
    var summary = byId("today-summary");
    summary.replaceChildren(
      create("p", "eyebrow", "Next class · " + data.currentTime + " sample time"),
      create("span", "big-time", plan ? "Leave by " + displayTime(plan.leave) : "Plan your trip"),
      create("p", "", data.class.name + " · " + data.class.time + " · " + data.class.room),
      create("p", "sub", plan ? plan.title + ". " + plan.detail : "Choose a travel option to calculate a departure.")
    );
    var changes = byId("class-changes");
    changes.replaceChildren();
    data.classChanges.forEach(function (change) {
      var update = create("article", "card");
      update.append(create("b", "", change.title), create("p", "sub", change.detail));
      changes.appendChild(update);
    });
    renderDepartureOptions();
    renderTripPlan();
    renderDepartures();
  }
  function filteredDepartures() {
    return data.departures.filter(function (departure) {
      return state.liveFilter === "All" || departure.type === state.liveFilter;
    });
  }
  function renderMap() {
    var shown = filteredDepartures();
    var host = byId("live-map");
    host.replaceChildren();
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 360 205");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Illustrative route map filtered to " + state.liveFilter + "; not live vehicle tracking");
    var title = document.createElementNS(svg.namespaceURI, "title");
    title.textContent = "Illustrative route map — " + state.liveFilter;
    svg.appendChild(title);
    var bg = document.createElementNS(svg.namespaceURI, "rect");
    bg.setAttribute("width", "360");
    bg.setAttribute("height", "205");
    bg.setAttribute("fill", "var(--card)");
    svg.appendChild(bg);
    var path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("d", "M26 166 L96 148 L156 112 L229 93 L327 37");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "var(--line)");
    path.setAttribute("stroke-width", "9");
    path.setAttribute("stroke-linecap", "round");
    svg.appendChild(path);
    var positions = [[26, 166], [96, 148], [156, 112], [229, 93], [327, 37]];
    var labels = ["Metro", "Main road", "Home stop", "Gate 2", "Campus"];
    positions.forEach(function (point, index) {
      var circle = document.createElementNS(svg.namespaceURI, "circle");
      circle.setAttribute("cx", point[0]);
      circle.setAttribute("cy", point[1]);
      circle.setAttribute("r", "6");
      circle.setAttribute("fill", "var(--card)");
      circle.setAttribute("stroke", "var(--brand)");
      circle.setAttribute("stroke-width", "3");
      svg.appendChild(circle);
      var text = document.createElementNS(svg.namespaceURI, "text");
      text.setAttribute("x", point[0]);
      text.setAttribute("y", Math.min(point[1] + 20, 198));
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("font-size", "10");
      text.setAttribute("fill", "var(--muted)");
      text.textContent = labels[index];
      svg.appendChild(text);
    });
    shown.forEach(function (departure, index) {
      var point = positions[(index + 2) % positions.length];
      var vehicle = document.createElementNS(svg.namespaceURI, "circle");
      vehicle.setAttribute("cx", point[0] + (index * 9));
      vehicle.setAttribute("cy", point[1] - 8 - (index * 5));
      vehicle.setAttribute("r", "8");
      vehicle.setAttribute("fill", departure.routeColor === "amber" ? "var(--amber)" : departure.routeColor === "blue" ? "#4c87d9" : "var(--brand)");
      vehicle.setAttribute("stroke", "var(--card)");
      vehicle.setAttribute("stroke-width", "2");
      var vehicleTitle = document.createElementNS(svg.namespaceURI, "title");
      vehicleTitle.textContent = departure.name + " · " + departure.status;
      vehicle.appendChild(vehicleTitle);
      svg.appendChild(vehicle);
    });
    host.appendChild(svg);
    host.appendChild(create("div", "map-legend", shown.length + " illustrated route" + (shown.length === 1 ? "" : "s") + " · sample positions, not live tracking"));
  }
  function renderLive() {
    var filterHost = byId("live-filters");
    filterHost.replaceChildren();
    ["All", "Shuttle", "Bus", "Metro"].forEach(function (filter) {
      var button = makeButton(filter, "chip", function () {
        state.liveFilter = filter;
        renderLive();
      });
      button.setAttribute("aria-pressed", String(filter === state.liveFilter));
      filterHost.appendChild(button);
    });
    renderMap();
    var list = byId("live-list");
    list.replaceChildren();
    filteredDepartures().forEach(function (departure) {
      var card = create("article", "card departure-card");
      var info = create("div");
      info.append(
        create("h3", "", departure.name),
        create("p", "sub", departure.type + " · scheduled " + displayTime(departure.departure) + " at " + departure.stop),
        create("span", "status" + (departure.status.indexOf("Delayed") === 0 ? " bad" : ""), departure.status)
      );
      card.append(info, create("span", "eta", departure.type === "Shuttle" ? departure.eta + " min" : displayTime(departure.departure)));
      list.appendChild(card);
    });
    if (!filteredDepartures().length) list.appendChild(create("p", "sub", "No sample services match this filter."));
  }
  function waitingCount(stopName) {
    var stop = data.stops.find(function (item) { return item.name === stopName; });
    return (stop ? stop.waiting : 0) + (state.waiting && state.waiting.stop === stopName ? 1 : 0);
  }
  function renderStopSelect() {
    var select = byId("stop-select");
    var selected = select.value || (state.waiting && state.waiting.stop) || stopNames[0];
    select.replaceChildren();
    stopNames.forEach(function (stopName) {
      var option = create("option");
      option.value = stopName;
      option.textContent = stopName;
      select.appendChild(option);
    });
    select.value = state.waiting ? state.waiting.stop : selected;
  }
  function renderWait() {
    renderStopSelect();
    var active = Boolean(state.waiting);
    byId("wait-button").hidden = active;
    byId("boarded-button").hidden = !active;
    var status = byId("wait-status");
    status.replaceChildren();
    if (active) {
      var remaining = Math.max(0, Math.ceil((state.waiting.expiresAt - Date.now()) / 1000));
      var box = create("div", "ok-box");
      box.append(
        create("b", "", "Driver notified · " + state.waiting.stop),
        create("p", "sub", "1 simulated request at this stop. Expires in " + Math.floor(remaining / 60) + ":" + String(remaining % 60).padStart(2, "0") + " or mark yourself boarded.")
      );
      status.appendChild(box);
    }
    byId("no-show-reminder").hidden = state.noShows < 2;
    if (state.noShows >= 2) {
      byId("no-show-reminder").textContent = "It looks like you may have missed a pickup more than once. Consider choosing a different departure or reporting the stop issue. This reminder is only a demo.";
    }
  }
  function renderDriver() {
    var host = byId("driver-stops");
    host.replaceChildren();
    data.stops.forEach(function (stop) {
      var card = create("article", "card driver-stop");
      var detail = create("div");
      detail.append(create("h3", "", stop.name), create("span", "waiting-count", String(waitingCount(stop.name))), create("span", "sub", "waiting"));
      card.appendChild(detail);
      if (state.waiting && state.waiting.stop === stop.name) {
        card.appendChild(makeButton("Mark boarded", "btn alt", function () {
          state.waiting = null;
          renderAll();
        }));
      }
      host.appendChild(card);
    });
  }
  function renderDrive() {
    var plan = tripPlan();
    var summary = byId("drive-summary");
    summary.replaceChildren(
      create("p", "eyebrow", "Drive plan · simulated"),
      create("span", "big-time", "Leave by " + displayTime(plan.leave)),
      create("p", "", "Best sample option: Library Garage for " + data.class.name + "."),
      create("p", "sub", plan.detail)
    );
    var list = byId("parking-list");
    list.replaceChildren();
    data.parking.forEach(function (parking) {
      var card = create("article", "card departure-card");
      var info = create("div");
      info.append(create("h3", "", parking.name), create("p", "sub", parking.available + " of " + parking.total + " sample spaces"));
      card.append(info, create("span", "pill" + (parking.status === "Full" ? " warn" : ""), parking.status));
      list.appendChild(card);
    });
  }
  function renderWalk() {
    var host = byId("walking-routes");
    host.replaceChildren();
    data.routes.forEach(function (route) {
      var button = create("button", "card route-card");
      button.type = "button";
      button.setAttribute("aria-pressed", String(route.id === state.routeId));
      button.append(
        create("span", "row", ""),
        create("b", "", route.name),
        create("span", "eta", route.minutes + " min"),
        create("span", "pill" + (route.id === "direct" ? " warn" : ""), route.tag),
        create("span", "sub", route.description)
      );
      button.addEventListener("click", function () {
        state.routeId = route.id;
        renderWalk();
        renderTripPlan();
        renderToday();
        renderDrive();
      });
      host.appendChild(button);
    });
    byId("route-note").textContent = currentRoute().note + " Selecting this route updates the leave-by time.";
  }
  function renderAlerts() {
    var list = byId("alert-list");
    list.replaceChildren();
    var alertItems = data.alerts.filter(function (alert) {
      return (alert.kind === "route" && byId("delay-alerts").checked) ||
        (alert.kind === "class" && byId("class-alerts").checked);
    });
    if (byId("weather-alerts").checked) {
      alertItems.push({ title: "Heat warning", detail: "7:20 AM · Covered walkway suggested at Gate 2.", kind: "route" });
    }
    state.announcements.forEach(function (announcement) {
      alertItems.push({ title: "University announcement", detail: announcement.message + " · " + announcement.time, kind: "announcement" });
    });
    alertItems.forEach(function (alert) {
      var card = create("article", "card");
      card.append(create("h3", "", alert.title), create("p", "sub", alert.detail));
      list.appendChild(card);
    });
    if (!alertItems.length) list.appendChild(create("p", "sub", "No class or route changes to show."));
  }
  function renderReports() {
    var host = byId("university-reports");
    host.replaceChildren();
    var allReports = [{ type: "Stop or route hazard", details: "Uneven paving near Gate 2 (sample report)", time: "07:12 AM" }].concat(state.reports);
    allReports.forEach(function (report) {
      var card = create("article", "card");
      card.append(create("b", "", report.type), create("p", "sub", report.details || "No additional details."), create("span", "report-meta", report.time));
      host.appendChild(card);
    });
    if (!allReports.length) host.appendChild(create("p", "sub", "No sample reports."));
    byId("missed-pickups").textContent = String(2 + state.noShows);
  }
  function renderUniversity() {
    var demand = byId("demand-by-stop");
    demand.replaceChildren();
    data.stops.forEach(function (stop) {
      var row = create("div", "row");
      row.append(create("span", "", stop.name), create("b", "", waitingCount(stop.name) + " waiting"));
      demand.appendChild(row);
    });
    var parking = byId("university-parking");
    parking.replaceChildren();
    data.parking.forEach(function (lot) {
      parking.appendChild(create("p", "sub", lot.name + " · " + lot.status + " · " + lot.available + " sample spaces"));
    });
    renderReports();
  }
  function renderSafeDrive() {
    byId("safe-drive-opt-in").checked = state.safeDriveEnabled;
    byId("safe-drive-content").hidden = !state.safeDriveEnabled;
    byId("drive-mode").checked = state.driveMode;
    byId("parked-mode").checked = state.parked;
    var summary = byId("trip-summary");
    summary.replaceChildren();
    if (!state.safeDriveEnabled) return;
    if (state.parked && state.tripShared) {
      summary.append(create("div", "ok-box", "Sample trip summary: 18 min, 4.2 km, no phone interactions recorded. This appears only while marked parked."));
    } else if (state.parked) {
      summary.append(create("p", "sub", "You’re marked parked. A sample summary will appear after a simulated trip."));
    } else {
      summary.append(create("p", "sub", "Trip summary stays hidden until you mark yourself parked."));
    }
  }
  function renderAll() {
    renderOnboarding();
    renderToday();
    renderLive();
    renderWait();
    renderDriver();
    renderDrive();
    renderWalk();
    renderAlerts();
    renderUniversity();
    renderSafeDrive();
  }

  byId("role-select").addEventListener("change", function (event) { setRole(event.target.value); });
  byId("theme-toggle").addEventListener("click", function () {
    var currentTheme = document.documentElement.dataset.theme ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    var dark = currentTheme !== "dark";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    byId("theme-toggle").setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  });
  document.querySelectorAll("[data-preference]").forEach(function (button) {
    button.addEventListener("click", function () { setPreference(button.dataset.preference); });
  });
  byId("preference-select").addEventListener("change", function (event) {
    state.preference = event.target.value;
    state.mode = state.preference === "drive" ? "drive" : "shuttle";
    if (state.mode === "shuttle") state.departureId = "shuttle-2";
    renderAll();
  });
  byId("trip-mode").addEventListener("change", function (event) {
    state.mode = event.target.value;
    var departures = routesForMode(state.mode);
    if (departures.length) state.departureId = departures[0].id;
    renderAll();
  });
  byId("departure-select").addEventListener("change", function (event) {
    state.departureId = event.target.value;
    renderToday();
    renderDrive();
  });
  byId("stop-select").addEventListener("change", function (event) {
    if (state.waiting) state.waiting.stop = event.target.value;
    renderWait();
    renderDriver();
    renderUniversity();
  });
  byId("wait-button").addEventListener("click", function () {
    state.waiting = { stop: byId("stop-select").value, expiresAt: Date.now() + 10 * 60 * 1000 };
    renderAll();
  });
  function clearWaiting() {
    state.waiting = null;
    renderAll();
  }
  byId("boarded-button").addEventListener("click", clearWaiting);
  byId("no-show-button").addEventListener("click", function () {
    state.noShows += 1;
    renderWait();
    renderUniversity();
  });
  byId("safe-drive-opt-in").addEventListener("change", function (event) {
    state.safeDriveEnabled = event.target.checked;
    renderSafeDrive();
  });
  byId("drive-mode").addEventListener("change", function (event) {
    state.driveMode = event.target.checked;
    if (state.driveMode) state.parked = false;
    renderSafeDrive();
  });
  byId("parked-mode").addEventListener("change", function (event) {
    state.parked = event.target.checked;
    if (state.parked && state.driveMode) state.tripShared = true;
    renderSafeDrive();
  });
  document.querySelectorAll(".quiz-answer").forEach(function (button) {
    button.addEventListener("click", function () {
      byId("quiz-feedback").textContent = button.dataset.answer === "correct"
        ? "That’s the safe choice. Placeholder feedback; not official RTA training."
        : "Please stop somewhere safe before interacting with a phone. Placeholder feedback.";
    });
  });
  byId("not-driving").addEventListener("click", function () {
    state.tripShared = false;
    state.driveMode = false;
    byId("not-driving-status").textContent = "Marked as not driving. The sample trip summary has been cleared.";
    renderSafeDrive();
  });
  byId("share-trip").addEventListener("click", function () {
    state.sharing = !state.sharing;
    byId("share-trip").textContent = state.sharing ? "Stop simulated trip sharing" : "Start simulated trip sharing";
    byId("share-status").textContent = state.sharing
      ? "Trip sharing is on for this demo only. No location is collected or sent."
      : "Simulated trip sharing is off.";
  });
  byId("help-button").addEventListener("click", function () {
    byId("help-status").textContent = "Simulated help options: contact your campus support desk or local emergency services directly if you need urgent help. This prototype does not place calls.";
  });
  byId("issue-form").addEventListener("submit", function (event) {
    event.preventDefault();
    var report = {
      type: byId("issue-type").value,
      details: byId("issue-details").value.trim(),
      time: "Just now · simulated"
    };
    state.reports.unshift(report);
    byId("issue-details").value = "";
    byId("issue-status").textContent = "Report added to the simulated University dashboard.";
    renderUniversity();
  });
  byId("announcement-form").addEventListener("submit", function (event) {
    event.preventDefault();
    var input = byId("announcement-input");
    var message = input.value.trim();
    if (!message) return;
    state.announcements.unshift({ message: message, time: "Just now · simulated", kind: "broadcast" });
    input.value = "";
    byId("announcement-status").textContent = "Announcement published to the simulated student Alerts view.";
    renderAlerts();
  });
  ["delay-alerts", "class-alerts", "weather-alerts"].forEach(function (id) {
    byId(id).addEventListener("change", renderAlerts);
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && state.role !== "student") setRole("student");
  });

  renderTabs();
  renderAll();
  setScreen("today");
  byId("theme-toggle").setAttribute(
    "aria-label",
    (window.matchMedia("(prefers-color-scheme: dark)").matches ? "Switch to light mode" : "Switch to dark mode")
  );
  window.setInterval(function () {
    if (state.waiting && Date.now() >= state.waiting.expiresAt) clearWaiting();
    else if (state.waiting) renderWait();
  }, 1000);
}());
