/* MMSU VLE — static app.
 *
 * Hash router + server-less views. Every screen of the original site is here:
 * login, dashboard, course catalogue, course home with editing mode, activity
 * pages (assignment, quiz + attempt, forum + discussion, page, url), gradebook,
 * calendar, messages, notifications, profile, site administration and the
 * public pages.
 *
 * Reads data/db.json through app-store.js and writes changes to localStorage.
 */
(function () {
  "use strict";

  var V = window.VLE;
  var app = document.getElementById("app");
  var toastEl = document.getElementById("toast");
  var timers = [];
  var flash = null;
  var toastTimer = null;

  /* ------------------------------------------------------------- snippets */

  var ICONS = {
    home: ["M3 10.5 12 3l9 7.5", "M5 9.5V21h14V9.5"],
    book: ["M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z", "M4 19.5A2.5 2.5 0 0 1 6.5 17H20"],
    calendar: ["M8 2v4", "M16 2v4", "M3 9h18", "M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"],
    bell: ["M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9", "M13.7 21a2 2 0 0 1-3.4 0"],
    mail: ["M2 6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z", "m2 7 10 6 10-6"],
    user: ["M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2", "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z"],
    users: ["M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2", "M9 7a4 4 0 1 1 0 8 4 4 0 0 1 0-8z", "M23 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75"],
    plus: ["M12 5v14", "M5 12h14"],
    pencil: ["M12 20h9", "M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"],
    trash: ["M3 6h18", "M8 6V4h8v2", "M19 6l-1 15H6L5 6"],
    clock: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 7v5l3 2"],
    check: ["m20 6-11 11-5-5"],
    chevronRight: ["m9 18 6-6-6-6"],
    logout: ["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "m16 17 5-5-5-5", "M21 12H9"],
    chart: ["M3 3v18h18", "M18 17V9", "M13 17V5", "M8 17v-3"],
    settings: ["M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M12 2v3", "M12 19v3", "M2 12h3", "M19 12h3", "M4.9 4.9 7 7", "M17 17l2.1 2.1", "M19.1 4.9 17 7", "M7 17l-2.1 2.1"],
    file: ["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z", "M14 2v6h6"],
    help: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M9.1 9a3 3 0 1 1 4.8 3c-.9.7-1.9 1.2-1.9 2.5", "M12 18h.01"],
    grid: ["M3 3h7v7H3z", "M14 3h7v7h-7z", "M14 14h7v7h-7z", "M3 14h7v7H3z"],
    arrowRight: ["M5 12h14", "m13 5 7 7-7 7"],
    award: ["M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12z", "M8.2 13.9 7 22l5-3 5 3-1.2-8.1"],
    eye: ["M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"],
    search: ["M21 21l-4.3-4.3", "M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14z"],
    up: ["M12 19V5", "m5 12 7-7 7 7"],
    down: ["M12 5v14", "m19 12-7 7-7-7"],
  };

  var GLYPHS = {
    assign: ["M9 3h6v3H9z", "M6 5h12v16H6z", "m9 13 2 2 4-4"],
    quiz: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M9.5 9a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8", "M12 17h.01"],
    forum: ["M21 12a8 8 0 0 1-8 8H7l-4 3V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8z", "M8 11h8", "M8 15h5"],
    page: ["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z", "M14 2v6h6", "M8 13h8", "M8 17h5"],
    url: ["M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1", "M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"],
  };

  function svg(paths, cls) {
    return (
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" class="' +
      (cls || "i") +
      '" aria-hidden="true">' +
      paths
        .map(function (d) {
          return '<path d="' + d + '"/>';
        })
        .join("") +
      "</svg>"
    );
  }

  function icon(name, cls) {
    return svg(ICONS[name] || ICONS.file, cls);
  }

  function glyph(type, cls) {
    return svg(GLYPHS[type] || GLYPHS.page, cls || "i");
  }

  function h(value) {
    return V.esc(value);
  }

  function href(path) {
    return "#/" + path;
  }

  function badge(text, kind) {
    return '<span class="badge badge-' + (kind || "gray") + '">' + h(text) + "</span>";
  }

  function notice(kind, text) {
    return '<div class="notice notice-' + kind + '">' + text + "</div>";
  }

  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.hidden = true;
    }, 2600);
  }

  function setFlash(kind, text) {
    flash = { kind: kind, text: text };
  }

  function takeFlash() {
    var value = flash;
    flash = null;
    return value;
  }

  function card(title, body, actions, foot) {
    return (
      '<div class="card">' +
      (title ? '<div class="card-head"><h2 class="card-title">' + title + "</h2>" + (actions || "") + "</div>" : "") +
      '<div class="card-body">' +
      body +
      "</div>" +
      (foot ? '<div class="card-foot">' + foot + "</div>" : "") +
      "</div>"
    );
  }

  function empty(text) {
    return '<div class="empty">' + text + "</div>";
  }

  function userChip(user, size) {
    return '<span class="avatar' + (size === "lg" ? " avatar-lg" : "") + '">' + h(V.initials(user)) + "</span>";
  }

  function userName(user) {
    if (!user) return "Unknown user";
    return '<a href="' + href("user/" + user.id) + '">' + h(V.fullName(user)) + "</a>";
  }

  /* ---------------------------------------------------------------- router */

  function parseRoute() {
    var raw = String(location.hash || "").replace(/^#\/?/, "");
    var qIndex = raw.indexOf("?");
    var path = qIndex >= 0 ? raw.slice(0, qIndex) : raw;
    var query = new URLSearchParams(qIndex >= 0 ? raw.slice(qIndex + 1) : "");
    var parts = path
      .split("/")
      .filter(Boolean)
      .map(function (part) {
        try {
          return decodeURIComponent(part);
        } catch (error) {
          return part;
        }
      });
    return { parts: parts, query: query };
  }

  function navigate(path) {
    var target = "#/" + path;
    if (location.hash === target) render();
    else location.hash = target;
  }

  function render() {
    timers.forEach(function (id) {
      clearInterval(id);
    });
    timers = [];

    var route = parseRoute();
    var parts = route.parts;
    var user = V.currentUser();
    var first = parts[0] || (user ? "my" : "login");
    var html = "";
    var title = "";
    var nearest = null;

    if (!user && ["login", "forgot", "help", "privacy", "support"].indexOf(first) < 0) first = "login";

    switch (first) {
      case "login":
        html = loginView();
        title = "Log in to the site";
        break;
      case "forgot":
        html = forgotView();
        title = "Forgotten your username or password?";
        break;
      case "my":
        html = shell(user, dashboardView(user));
        title = "Dashboard";
        break;
      case "courses":
        html = shell(user, catalogueView(user, route.query.get("q") || ""));
        title = "Course catalogue";
        break;
      case "course":
        var courseHtml = courseView(parts[1], parts[2] || "", route.query, user);
        html = shell(user, courseHtml);
        var courseRow = V.get("courses", parts[1]);
        title = courseRow ? courseRow.fullname : "Course";
        break;
      case "grades":
        html = shell(user, gradesView(user));
        title = "Grades";
        break;
      case "calendar":
        html = shell(user, calendarView(user, route.query));
        title = "Calendar";
        break;
      case "messages":
        html = shell(user, messagesView(user, parts[1]));
        title = "Messages";
        break;
      case "notifications":
        html = shell(user, notificationsView(user));
        title = "Notifications";
        break;
      case "user":
        html = shell(user, profileView(user, parts[1]));
        title = "Profile";
        break;
      case "mod":
        var mod = modView(parts[1], parts[2], parts[3], parts[4], user, route.query);
        html = mod.html;
        title = mod.title;
        nearest = mod.nearest;
        break;
      case "admin":
        var admin = adminView(user, parts[1] || "", route.query);
        if (admin.redirect) {
          navigate(admin.redirect);
          return;
        }
        html = shell(user, admin.html);
        title = "Site administration";
        break;
      case "help":
        html = (user ? shell(user, pageView("Help", HELP_HTML)) : publicShell(pageView("Help", HELP_HTML)));
        title = "Help";
        break;
      case "privacy":
        html = (user ? shell(user, pageView("Data retention summary", PRIVACY_HTML)) : publicShell(pageView("Data retention summary", PRIVACY_HTML)));
        title = "Data retention summary";
        break;
      case "support":
        html = (user ? shell(user, pageView("Contact site support", supportView(user))) : publicShell(pageView("Contact site support", supportView(null))));
        title = "Contact site support";
        break;
      default:
        html = shell(user, notFoundView("Page not found"));
        title = "Page not found";
    }

    app.innerHTML = html;
    document.title = title ? title + " | " + V.siteName() : V.siteName();
    window.scrollTo(0, 0);

    if (nearest === "quiz") setupQuizTimer();

    var takeCookie = document.getElementById("cookies-dialog");
    if (takeCookie) takeCookie.addEventListener("close", function () {});
  }

  /* ---------------------------------------------------------------- layout */

  function navbar(user) {
    if (!user) return "";
    var unread = V.unreadNotifications(user.id).length;
    var inbox = V.unreadMessages(user.id).length;
    var current = parseRoute().parts;
    var onDashboard = current[0] === "my";
    var onCourses = current[0] === "courses" || current[0] === "course";
    var onAdmin = current[0] === "admin";
    var settings = V.settings();

    return (
      '<header class="topbar"><div class="topbar-inner">' +
      '<a class="brand" href="' + href("my") + '">' +
      '<img src="assets/mmsu-logo.png" alt="" width="34" height="34">' +
      '<span class="brand-name">' + h(settings.siteName || "MMSU Virtual Learning Environment") +
      '<span class="brand-sub">' + h(settings.siteShortName || "mVLE") + "</span></span></a>" +
      '<nav class="topnav">' +
      '<a href="' + href("my") + '" class="' + (onDashboard ? "active" : "") + '">' + icon("home") + "Dashboard</a>" +
      '<a href="' + href("courses") + '" class="' + (onCourses ? "active" : "") + '">' + icon("book") + "My courses</a>" +
      (user.role === "admin"
        ? '<a href="' + href("admin") + '" class="' + (onAdmin ? "active" : "") + '">' + icon("settings") + "Site administration</a>"
        : "") +
      "</nav>" +
      '<div class="topbar-right">' +
      '<a class="icon-btn" href="' + href("calendar") + '" title="Calendar" aria-label="Calendar">' + icon("calendar") + "</a>" +
      '<a class="icon-btn" href="' + href("messages") + '" title="Messages" aria-label="Messages (' + inbox + ' unread)">' + icon("mail") +
      (inbox ? '<span class="count">' + inbox + "</span>" : "") +
      "</a>" +
      '<a class="icon-btn" href="' + href("notifications") + '" title="Notifications" aria-label="Notifications (' + unread + ' unread)">' + icon("bell") +
      (unread ? '<span class="count">' + unread + "</span>" : "") +
      "</a>" +
      '<details class="menu"><summary class="icon-btn" title="Your account" aria-label="Your account">' + userChip(user) + "</summary>" +
      '<div class="menu-panel">' +
      '<div class="menu-head"><strong>' + h(V.fullName(user)) + "</strong>" + h(V.roleLabel(user.role)) + "</div>" +
      '<a href="' + href("user/" + user.id) + '">Profile</a>' +
      '<a href="' + href("grades") + '">Grades</a>' +
      '<a href="' + href("messages") + '">Messages</a>' +
      '<a href="' + href("notifications") + '">Notifications</a>' +
      '<button type="button" data-action="logout">Log out</button>' +
      "</div></details>" +
      "</div></div></header>"
    );
  }

  function footer(user) {
    return (
      '<footer class="footer"><div class="container">' +
      '<div class="footer-links"><a href="' + href("support") + '">Contact site support</a>' +
      '<a href="' + href("privacy") + '">Data retention summary</a>' +
      '<a href="' + href("help") + '">Help</a></div>' +
      '<div class="footer-meta"><p class="mb0">' +
      (user ? "You are logged in as " + h(V.fullName(user)) + " (" + h(user.username) + ")" : "You are not logged in.") +
      '</p><span class="muted">·</span><p class="mb0">Powered by <strong>Moodle</strong> · ' + h(V.siteShortName()) + "</p></div>" +
      "</div></footer>"
    );
  }

  function shell(user, content) {
    return navbar(user) + '<main class="main"><div class="container">' + content + "</div></main>" + footer(user);
  }

  function publicShell(content) {
    return (
      '<header class="topbar"><div class="topbar-inner">' +
      '<a class="brand" href="' + href("login") + '"><img src="assets/mmsu-logo.png" alt="" width="34" height="34">' +
      '<span class="brand-name">' + h(V.siteName()) + '<span class="brand-sub">' + h(V.siteShortName()) + "</span></span></a>" +
      '<div class="topbar-right"><a class="btn btn-outline btn-sm" style="background:#fff" href="' + href("login") + '">Log in</a></div>' +
      "</div></header>" +
      '<main class="main"><div class="container">' + content + "</div></main>" +
      '<footer class="footer"><div class="container"><div class="footer-links"><a href="' + href("support") + '">Contact site support</a>' +
      '<a href="' + href("privacy") + '">Data retention summary</a></div><p class="mb0">You are not logged in.</p></div></footer>'
    );
  }

  function pageView(title, body) {
    return (
      '<div class="page-head"><div><h1 class="page-title">' + h(title) + "</h1></div></div>" +
      card(null, '<div class="prose">' + body + "</div>")
    );
  }

  function notFoundView(message) {
    return (
      '<div class="page-head"><div><h1 class="page-title">' + h(message || "Not found") + "</h1>" +
      '<p class="page-subtitle">The page you asked for does not exist in this site.</p></div></div>' +
      card(null, '<p class="mb0"><a class="btn btn-primary" href="' + href("my") + '">Back to dashboard</a></p>')
    );
  }

  /* --------------------------------------------------------------- login */

  function loginView() {
    var settings = V.settings();
    var state = takeFlash();

    return (
      '<div class="login-shell"><main class="login-main"><div class="login-wrap">' +
      '<div class="login-card">' +
      '<div class="login-head"><img src="assets/mmsu-logo.png" alt="' + h(settings.siteName) + '" width="112" height="112">' +
      '<h1 class="sr-only">Log in to ' + h(settings.siteName || "the site") + "</h1>" +
      '<p class="site-short">' + h(settings.siteShortName || "mVLE") + "</p></div>" +
      '<div class="login-body">' +
      '<form class="login-form" data-form="login">' +
      (state ? notice(state.kind, h(state.text)) : "") +
      '<div class="field"><label class="sr-only" for="username">Username</label>' +
      '<input class="input" id="username" name="username" type="text" autocomplete="username" placeholder="Username" required autofocus></div>' +
      '<div class="field"><label class="sr-only" for="password">Password</label>' +
      '<input class="input" id="password" name="password" type="password" autocomplete="current-password" placeholder="Password" required></div>' +
      '<button class="btn btn-primary btn-block btn-lg" type="submit">Log in</button>' +
      '<p class="small" style="margin:0.7rem 0 0"><a href="' + href("forgot") + '">Lost password?</a></p>' +
      "</form>" +
      '<hr class="divider">' +
      '<div class="login-note">' +
      "<h2>Is this your first time here?</h2>" +
      "<p>For <strong>Students:</strong></p>" +
      '<p class="indent">To proceed, use your student number as the username and your mVLE password.</p>' +
      "<p>For <strong>Faculty:</strong></p>" +
      '<p class="indent">Request an authentication credential from the ITC.</p>' +
      '<p class="muted small">By logging in to ' + h(settings.siteShortName || "mVLE") +
      ", I explicitly and unambiguously consent to the collection, processing and storage of my personal data by MMSU " +
      'for the purpose(s) described in the <a href="' + href("privacy") + '">MMSU Data Privacy Notice</a>.</p>' +
      '<details class="login-demo"><summary>Demo accounts</summary><ul>' +
      "<li>Student — <code>2021-00123</code> / <code>mmsu2026</code></li>" +
      "<li>Faculty — <code>jomar.aquino</code> / <code>mmsu2026</code></li>" +
      "<li>Administrator — <code>admin</code> / <code>mmsu2026</code></li>" +
      "</ul></details>" +
      "</div>" +
      '<hr class="divider">' +
      '<button class="btn btn-secondary" type="button" data-action="cookies">Cookies notice</button>' +
      "</div></div>" +
      '<p class="login-foot-note">' + h(settings.summary || "") + "</p>" +
      "</div></main>" +
      '<footer class="login-footer"><div class="container">' +
      '<div class="footer-links"><a href="' + href("support") + '">Contact site support</a>' +
      '<a href="' + href("privacy") + '">Data retention summary</a></div>' +
      '<p class="mb0">You are not logged in.</p></div></footer>' +
      cookiesDialog() +
      "</div>"
    );
  }

  function cookiesDialog() {
    return (
      '<dialog id="cookies-dialog"><div class="dialog-body"><h2>Cookies notice</h2>' +
      '<p class="small">This site stores your session, your demo changes and the cookie notice flag in your browser ' +
      "(<code>localStorage</code>). The <strong>MoodleSession</strong> equivalent keeps you logged in and is destroyed when you log out.</p>" +
      '<p class="small">We do not use advertising or third-party tracking cookies. Clearing your browser storage will sign you out ' +
      "and restore the demo data.</p></div>" +
      '<div class="dialog-actions"><button class="btn btn-primary" type="button" data-action="close-cookies">Close</button></div></dialog>'
    );
  }

  function forgotView() {
    var state = takeFlash();
    return (
      '<div class="login-shell"><main class="login-main"><div class="login-wrap">' +
      '<div class="login-card"><div class="login-head"><img src="assets/mmsu-logo.png" alt="" width="112" height="112">' +
      '<p class="site-short">' + h(V.siteShortName()) + "</p></div>" +
      '<div class="login-body"><h1 class="section-heading" style="font-size:1.2rem">Forgotten your username or password?</h1>' +
      (state ? notice(state.kind, h(state.text)) : "") +
      '<p class="small muted">Enter your username or email address and a reset request is recorded for the site administrator. ' +
      "This static demo cannot send email, so the request is written to the notification list instead.</p>" +
      '<form data-form="forgot"><div class="field"><label class="label" for="forgot-id">Username or email address</label>' +
      '<input class="input" id="forgot-id" name="identifier" type="text" required></div>' +
      '<button class="btn btn-primary" type="submit">Search</button></form>' +
      '<hr class="divider"><p class="small mb0"><a href="' + href("login") + '">Back to log in</a></p>' +
      "</div></div></div></main>" +
      '<footer class="login-footer"><div class="container"><div class="footer-links">' +
      '<a href="' + href("support") + '">Contact site support</a><a href="' + href("privacy") + '">Data retention summary</a></div>' +
      '<p class="mb0">You are not logged in.</p></div></footer></div>'
    );
  }

  /* ------------------------------------------------------------ dashboard */

  function dashboardView(user) {
    var courses = V.myCourses(user);
    var due = upcomingItems(user).slice(0, 8);
    var announcements = V.find("activities", function (activity) {
      return activity.type === "forum" && Number(V.parseJson(activity.config, {}).announcement);
    }).slice(0, 3);

    var courseCards = courses.length
      ? '<div class="grid grid-cards">' + courses.map(function (course) { return courseCard(course, user); }).join("") + "</div>"
      : empty('You are not enrolled in any course yet. <a href="' + href("courses") + '">Browse the course catalogue</a>.');

    var timeline = due.length
      ? '<ul class="timeline">' + due.map(function (item) {
          return "<li><div class=\"when\">" + h(V.fmtDate(item.date).replace(/,.*$/, "")) + "</div>" +
            '<div class="what"><strong><a href="' + item.href + '">' + h(item.title) + "</a></strong>" +
            '<span class="muted small">' + h(item.course + (item.kind ? " · " + item.kind : "")) + "</span></div></li>";
        }).join("") + "</ul>"
      : empty("Nothing due in the next weeks.");

    return (
      '<div class="page-head"><div><h1 class="page-title">Dashboard</h1>' +
      '<p class="page-subtitle">Welcome back, ' + h(user.firstname) + ". " + h(V.fmtLongDate(new Date())) + " · " + h(V.siteShortName()) + "</p></div>" +
      '<div class="row"><a class="btn btn-secondary" href="' + href("courses") + '">Course catalogue</a>' +
      '<a class="btn btn-outline" href="' + href("calendar") + '">Calendar</a></div></div>' +
      '<div class="grid grid-sidebar"><div class="stack">' +
      card("Course overview", courseCards, '<a href="' + href("courses") + '">All courses</a>') +
      (announcements.length ? card("Latest announcements", announcements.map(announcementRow).join("")) : "") +
      "</div><div class=\"stack\">" +
      card("Timeline", timeline, '<a href="' + href("calendar") + '">Calendar</a>') +
      card("Quick access", '<div class="tile-grid">' +
        tile("grades", "Grades", "award") +
        tile("messages", "Messages", "mail") +
        tile("notifications", "Notifications", "bell") +
        tile("user/" + user.id, "Profile", "user") +
        (user.role === "admin" ? tile("admin", "Site administration", "settings") : "") +
        "</div>") +
      card("Site", '<p class="small mb0">You are logged in as <strong>' + h(V.fullName(user)) + "</strong> (" + h(V.roleLabel(user.role)) + "). " +
        '<a href="' + href("profile") + '" hidden></a>' +
        "Use the account menu to edit your profile or log out.</p>") +
      "</div></div>"
    );
  }

  function tile(path, label, iconName) {
    return '<a class="tile" href="' + href(path) + '">' + icon(iconName) + h(label) + "</a>";
  }

  function announcementRow(activity) {
    var course = V.get("courses", activity.courseId);
    var discussion = V.find("forum_discussions", function (row) { return row.activityId === activity.id; })[0];
    return '<div style="padding:0.5rem 0;border-bottom:1px solid #eef0f1">' +
      '<a href="' + href("mod/forum/" + activity.id) + '"><strong>' + h(discussion ? discussion.subject : activity.name) + "</strong></a>" +
      '<div class="muted small">' + h(course ? course.shortname : "") + " · " + h(V.fmtDate(discussion ? discussion.created : activity.opendate)) + "</div></div>";
  }

  function upcomingItems(user) {
    var items = [];
    var courses = V.myCourses(user).map(function (course) { return course.id; });
    V.all("activities").forEach(function (activity) {
      if (!activity.duedate || courses.indexOf(activity.courseId) < 0) return;
      var date = V.toDate(activity.duedate);
      if (!date || date.getTime() < Date.now() - 86400000) return;
      var course = V.get("courses", activity.courseId);
      items.push({
        date: date,
        title: activity.name,
        course: course ? course.shortname : "",
        kind: V.activityTypeLabel(activity.type) + " due",
        href: href("mod/" + (activity.type === "assign" ? "assign" : activity.type) + "/" + activity.id),
      });
    });
    V.all("events").forEach(function (event) {
      if (event.courseId && courses.indexOf(event.courseId) < 0) return;
      var date = V.toDate(event.timestart);
      if (!date || date.getTime() < Date.now() - 86400000) return;
      var course = event.courseId ? V.get("courses", event.courseId) : null;
      items.push({
        date: date,
        title: event.name,
        course: course ? course.shortname : "Site event",
        kind: "",
        href: href("calendar?m=" + V.dateInputValue(date).slice(0, 7)),
      });
    });
    items.sort(function (a, b) { return a.date - b.date; });
    return items;
  }

  function courseCard(course, user) {
    var progress = V.progress(user.id, course.id);
    var teacher = V.get("users", course.teacherId);
    var enrollment = V.enrollmentFor(course.id, user.id);
    return (
      '<article class="course-card">' +
      '<div class="course-thumb"><div class="short">' + h(course.shortname) + "</div>" +
      "<h3><a href=\"" + href("course/" + course.id) + '">' + h(course.fullname) + "</a></h3></div>" +
      '<div class="course-card-body">' +
      '<p class="small muted mb0">' + h(teacher ? V.fullName(teacher) : "No teacher") + "</p>" +
      (progress.total
        ? '<div><div class="progress"><span style="width:' + progress.percent + '%"></span></div>' +
          '<p class="small muted mb0 mt0">' + progress.done + " of " + progress.total + " activities complete</p></div>"
        : '<p class="small muted mb0">No completion tracking</p>') +
      "</div>" +
      '<div class="course-card-foot"><span>' + h(enrollment ? V.roleLabel(enrollment.role) : V.roleLabel(user.role)) + "</span>" +
      '<a href="' + href("course/" + course.id) + '">Continue ' + icon("arrowRight") + "</a></div>" +
      "</article>"
    );
  }

  /* ------------------------------------------------------------ catalogue */

  function catalogueView(user, search) {
    var term = search.trim().toLowerCase();
    var categories = V.all("categories").slice().sort(function (a, b) { return Number(a.sortorder) - Number(b.sortorder); });
    var courses = V.visibleCourses().filter(function (course) {
      if (!term) return true;
      return (course.fullname + " " + course.shortname + " " + course.summary).toLowerCase().indexOf(term) >= 0;
    });

    var groups = categories.map(function (category) {
      var inCategory = courses.filter(function (course) { return course.categoryId === category.id; });
      if (!inCategory.length) return "";
      return (
        '<div class="card" style="margin-bottom:1rem"><div class="card-head"><h2 class="card-title">' + h(category.name) + "</h2>" +
        '<span class="muted small">' + V.countLabel(inCategory.length, "course") + "</span></div>" +
        '<div class="card-body"><div class="grid grid-cards">' +
        inCategory.map(function (course) { return catalogueCard(course, user); }).join("") +
        "</div></div></div>"
      );
    }).join("");

    var uncategorised = courses.filter(function (course) {
      return !categories.some(function (category) { return category.id === course.categoryId; });
    });
    if (uncategorised.length) {
      groups += '<div class="card" style="margin-bottom:1rem"><div class="card-head"><h2 class="card-title">Other courses</h2></div>' +
        '<div class="card-body"><div class="grid grid-cards">' +
        uncategorised.map(function (course) { return catalogueCard(course, user); }).join("") +
        "</div></div></div>";
    }

    return (
      '<div class="page-head"><div><h1 class="page-title">Course catalogue</h1>' +
      '<p class="page-subtitle">' + V.countLabel(courses.length, "course") + " available · " + V.countLabel(V.myCourses(user).length, "enrolment") + "</p></div>" +
      '<form class="inline-form" data-form="search"><div class="field"><label class="sr-only" for="catalogue-search">Search courses</label>' +
      '<input class="input" id="catalogue-search" name="q" type="search" placeholder="Search courses" value="' + h(search) + '"></div>' +
      '<button class="btn btn-primary" type="submit">Search</button></form></div>' +
      (groups || empty("No course matches “" + h(search) + "”."))
    );
  }

  function catalogueCard(course, user) {
    var enrollment = V.enrollmentFor(course.id, user.id);
    var teacher = V.get("users", course.teacherId);
    var counts = V.find("activities", function (activity) { return activity.courseId === course.id; }).length;
    var action = enrollment
      ? '<a class="btn btn-outline btn-sm" href="' + href("course/" + course.id) + '">Open course</a>'
      : Number(course.selfEnroll)
        ? '<form class="inline-form" data-form="enrol" data-id="' + h(course.id) + '">' +
          '<input class="input input-sm" name="key" placeholder="Enrolment key" style="width:130px" aria-label="Enrolment key for ' + h(course.shortname) + '">' +
          '<button class="btn btn-primary btn-sm" type="submit">Enrol me</button></form>'
        : '<span class="muted small">Enrolment key required — contact the teacher.</span>';

    return (
      '<article class="course-card"><div class="course-thumb" style="background-image:linear-gradient(120deg,' + h(course.color || "#104600") + ', #1c6b00)">' +
      '<div class="short">' + h(course.shortname) + "</div>" +
      "<h3><a href=\"" + href("course/" + course.id) + '">' + h(course.fullname) + "</a></h3></div>" +
      '<div class="course-card-body"><p class="small muted mb0">' + h(teacher ? V.fullName(teacher) : "No teacher") + " · " +
      V.countLabel(counts, "activity", "activities") + "</p>" +
      '<p class="small mb0">' + h(V.snippet(course.summary, 110)) + "</p></div>" +
      '<div class="course-card-foot">' + action + "</div></article>"
    );
  }

  /* --------------------------------------------------------------- course */

  function courseView(id, tab, query, user) {
    var course = V.get("courses", id);
    if (!course) return notFoundView("Course not found");
    var access = V.courseAccess(course, user);
    if (Number(course.visible) === 0 && !access.canManage) return notFoundView("Course not available");

    var teacher = V.get("users", course.teacherId);
    var category = V.get("categories", course.categoryId);
    var memberCount = V.participants(course.id).length;
    var editing = query.get("edit") === "1" && access.canManage;

    var tabs = [
      { key: "", label: "Course", href: href("course/" + course.id) },
      { key: "participants", label: "Participants", href: href("course/" + course.id + "/participants") },
      { key: "grades", label: "Grades", href: href("course/" + course.id + "/grades") },
    ];
    if (access.canManage) tabs.push({ key: "settings", label: "Settings", href: href("course/" + course.id + "/settings") });

    var content = "";
    if (tab === "participants") content = courseParticipantsView(course, access);
    else if (tab === "grades") content = courseGradesView(course, access, user);
    else if (tab === "settings") content = access.canManage ? courseSettingsView(course, access) : notFoundView("Not available");
    else content = courseHomeView(course, access, user, editing);

    return (
      '<section class="course-banner" style="border-radius:8px">' +
      '<div style="padding:0 1rem"><h1><a href="' + href("course/" + course.id) + '">' + h(course.fullname) + "</a></h1>" +
      '<div class="course-meta"><span>' + h(course.shortname) + "</span>" +
      "<span>" + h(category ? category.name : "Uncategorised") + "</span>" +
      "<span>" + h(teacher ? V.fullName(teacher) : "No teacher") + "</span>" +
      "<span>" + V.countLabel(memberCount, "participant") + "</span>" +
      "<span>" + h(V.fmtDate(course.startdate)) + " – " + h(V.fmtDate(course.enddate)) + "</span></div></div></section>" +
      '<div class="course-tabs" style="border:1px solid var(--line);border-top:0;border-radius:0 0 8px 8px;margin-bottom:1.25rem">' +
      tabs.map(function (item) {
        return '<a class="' + ((tab === item.key) ? "active" : "") + '" href="' + item.href + '">' + h(item.label) + "</a>";
      }).join("") + "</div>" +
      content
    );
  }

  function courseHomeView(course, access, user, editing) {
    var sections = V.courseSections(course.id, editing);
    var activities = V.courseActivities(course.id, editing);
    var progress = V.progress(user.id, course.id);

    var toolbar = access.canManage
      ? '<div class="row row-between" style="margin-bottom:0.9rem">' +
        '<div class="row"><a class="btn ' + (editing ? "btn-primary" : "btn-outline") + '" href="' + href("course/" + course.id + (editing ? "" : "?edit=1")) + '">' +
        icon("pencil") + (editing ? "Turn editing off" : "Turn editing on") + "</a>" +
        '<a class="btn btn-secondary" href="' + href("course/" + course.id + "/settings") + '">' + icon("settings") + "Edit settings</a></div>" +
        '<span class="muted small">' + V.countLabel(activities.length, "activity", "activities") + " in " + V.countLabel(sections.length, "section") + "</span></div>"
      : "";

    var body = sections.map(function (section) {
      var rows = V.sectionActivities(section.id).filter(function (activity) {
        return editing || Number(activity.visible) !== 0;
      }).map(function (activity) {
        return activityRow(activity, user, access, course, editing);
      }).join("");

      return (
        '<section class="section-block">' +
        '<div class="section-head"><h2>' + h(section.name || "Topic " + section.sectionnum) + "</h2>" +
        (section.summary ? "<p>" + h(section.summary) + "</p>" : "") + "</div>" +
        (rows || (editing ? "" : '<div class="empty">No activities yet.</div>')) +
        (editing ? editingSectionTools(course, section) : "") +
        "</section>"
      );
    }).join("");

    var summary = course.summary
      ? card("Course summary", '<p class="small mb0">' + h(course.summary) + "</p>")
      : "";

    return (
      toolbar +
      '<div class="grid grid-sidebar"><div class="stack">' + (body || empty("This course has no sections yet.")) +
      (editing ? addSectionForm(course) : "") + "</div>" +
      '<div class="stack">' + summary +
      card("Course progress", progress.total
        ? '<div class="progress"><span style="width:' + progress.percent + '%"></span></div>' +
          '<p class="small muted mb0" style="margin-top:0.5rem">' + progress.done + " of " + progress.total + " tracked activities complete (" + progress.percent + "%)</p>"
        : '<p class="small muted mb0">No completion tracking is enabled in this course.</p>') +
      card("Course administration", '<div class="stack">' +
        '<a href="' + href("course/" + course.id + "/participants") + '">Participants (' + V.participants(course.id).length + ")</a>" +
        '<a href="' + href("course/" + course.id + "/grades") + '">Gradebook</a>' +
        '<a href="' + href("calendar") + '">Course calendar</a>' +
        (access.canManage
          ? '<a href="' + href("course/" + course.id + "/settings") + '">Edit course settings</a>' +
            '<button class="btn btn-link" type="button" data-action="unenrol-self" data-id="' + h(course.id) + '">Unenrol me from this course</button>'
          : '<button class="btn btn-link" type="button" data-action="unenrol-self" data-id="' + h(course.id) + '">Unenrol me from this course</button>') +
        "</div>") +
      "</div></div>"
    );
  }

  function activityRow(activity, user, access, course, editing) {
    var items = [V.activityTypeLabel(activity.type)];
    if (activity.duedate) items.push("Due " + V.fmtDateTime(activity.duedate));
    if (Number(activity.maxgrade) > 0) items.push("Grade: " + activity.maxgrade);
    if (activity.completion && activity.completion !== "none") {
      var done = V.completedIds(user.id).indexOf(activity.id) >= 0;
      items.push("Completion: " + (done ? "done" : "not done"));
    }

    var status = "";
    if (!editing) {
      if (activity.type === "assign") {
        var submission = V.activitySubmission(activity.id, user.id);
        var grade = V.activityGrade(activity.id, user.id);
        if (grade) status = badge("Graded " + grade.grade + "/" + grade.maxgrade, "green");
        else if (submission) status = badge("Submitted", "blue");
        else status = badge("Not submitted", "amber");
      } else if (activity.type === "quiz") {
        var attempt = V.latestAttempt(activity.id, user.id);
        if (attempt) status = badge("Attempt " + attempt.attemptNumber + ": " + attempt.score + "/" + attempt.maxscore, "green");
        else status = badge("Not attempted", "amber");
      } else if (activity.type === "forum") {
        var posts = V.find("forum_posts", function (post) { return post.userId === user.id; }).filter(function (post) {
          var discussion = V.get("forum_discussions", post.discussionId);
          return discussion && discussion.activityId === activity.id;
        }).length;
        status = posts ? badge(V.countLabel(posts, "post"), "blue") : "";
      }
    }

    var tools = editing
      ? '<div class="activity-actions">' +
        '<button class="btn btn-secondary btn-sm" type="button" data-action="move-activity" data-id="' + h(activity.id) + '" data-dir="-1" title="Move up">' + icon("up") + "</button>" +
        '<button class="btn btn-secondary btn-sm" type="button" data-action="move-activity" data-id="' + h(activity.id) + '" data-dir="1" title="Move down">' + icon("down") + "</button>" +
        '<button class="btn btn-secondary btn-sm" type="button" data-action="toggle-activity" data-id="' + h(activity.id) + '">' +
        icon("eye") + (Number(activity.visible) ? "Hide" : "Show") + "</button>" +
        '<button class="btn btn-danger btn-sm" type="button" data-action="delete-activity" data-id="' + h(activity.id) + '">' + icon("trash") + "</button>" +
        "</div>"
      : "";

    return (
      '<div class="activity-row' + (Number(activity.visible) === 0 ? " hidden-row" : "") + '">' +
      '<span class="activity-glyph">' + glyph(activity.type) + "</span>" +
      '<div class="activity-main"><a href="' + href("mod/" + activity.type + "/" + activity.id) + '">' + h(activity.name) + "</a>" +
      (Number(activity.visible) === 0 ? " " + badge("Hidden", "gray") : "") +
      '<div class="activity-meta">' + items.map(function (item) { return "<span>" + h(item) + "</span>"; }).join("") +
      (status ? "<span>" + status + "</span>" : "") + "</div>" +
      (activity.intro ? '<p class="activity-summary">' + h(V.snippet(activity.intro, 130)) + "</p>" : "") +
      "</div>" + tools + "</div>"
    );
  }

  function editingSectionTools(course, section) {
    return (
      '<div style="padding:0.75rem 1rem;border-top:1px dashed var(--line);background:#fbfcfb">' +
      '<details><summary class="btn btn-outline btn-sm" style="display:inline-flex">' + icon("plus") + "Add an activity or resource</summary>" +
      '<form style="margin-top:0.75rem" data-form="add-activity" data-course="' + h(course.id) + '" data-section="' + h(section.id) + '">' +
      '<div class="grid grid-2">' +
      '<div class="field"><label class="label">Type</label><select class="select" name="type">' +
      '<option value="assign">Assignment</option><option value="quiz">Quiz</option><option value="forum">Forum</option>' +
      '<option value="page">Page</option><option value="url">URL</option></select></div>' +
      '<div class="field"><label class="label">Name</label><input class="input" name="name" required placeholder="e.g. Laboratory Activity 2"></div>' +
      "</div>" +
      '<div class="field"><label class="label">Description</label><textarea class="textarea" name="intro" rows="3"></textarea></div>' +
      '<div class="grid grid-3">' +
      '<div class="field"><label class="label">Maximum grade</label><input class="input" name="maxgrade" type="number" min="0" value="0"></div>' +
      '<div class="field"><label class="label">Due date</label><input class="input" name="duedate" type="datetime-local"></div>' +
      '<div class="field"><label class="label">Completion</label><select class="select" name="completion">' +
      '<option value="none">Do not indicate</option><option value="auto">Show as complete when viewed</option>' +
      '<option value="manual">Students mark as complete</option></select></div>' +
      "</div>" +
      '<button class="btn btn-primary" type="submit">Add activity</button></form></details></div>'
    );
  }

  function addSectionForm(course) {
    var next = V.courseSections(course.id, true).length + 1;
    return (
      '<div class="card"><div class="card-head"><h2 class="card-title">Add a topic</h2></div>' +
      '<div class="card-body"><form data-form="add-section" data-id="' + h(course.id) + '">' +
      '<div class="grid grid-2"><div class="field"><label class="label">Topic name</label>' +
      '<input class="input" name="name" placeholder="Topic ' + next + '" value="Topic ' + next + '"></div>' +
      '<div class="field"><label class="label">Summary</label><input class="input" name="summary" placeholder="Optional summary"></div></div>' +
      '<button class="btn btn-primary" type="submit">Add topic</button></form></div></div>'
    );
  }

  /* ---------------------------------------------------- course participants */

  function courseParticipantsView(course, access) {
    var entries = V.participants(course.id);
    var rows = entries.map(function (entry) {
      return (
        "<tr><td>" + userChip(entry.user) + " " + userName(entry.user) + "<div class=\"small muted\">" + h(entry.user.email) + "</div></td>" +
        "<td>" + h(V.roleLabel(entry.enrollment.role)) + "</td>" +
        "<td>" + h(entry.user.department || "—") + "</td>" +
        "<td>" + h(V.timeAgo(entry.enrollment.lastaccess)) + "</td>" +
        "<td>" + (access.canManage ? '<button class="btn btn-link" type="button" data-action="unenrol-user" data-course="' + h(course.id) + '" data-id="' + h(entry.user.id) + '">Unenrol</button>' : "") + "</td></tr>"
      );
    }).join("");

    var enrolForm = "";
    if (access.canManage) {
      var candidates = V.find("users", function (user) {
        return Number(user.status === "active") && !V.enrollmentFor(course.id, user.id);
      });
      enrolForm = card("Enrol users", '<form data-form="enrol-user" data-id="' + h(course.id) + '">' +
        '<div class="grid grid-3"><div class="field"><label class="label">User</label><select class="select" name="userId">' +
        candidates.map(function (user) {
          return '<option value="' + h(user.id) + '">' + h(V.fullName(user) + " (" + user.username + ")") + "</option>";
        }).join("") + "</select></div>" +
        '<div class="field"><label class="label">Role</label><select class="select" name="role">' +
        '<option value="student">Student</option><option value="editingteacher">Editing teacher</option>' +
        '<option value="teacher">Non-editing teacher</option></select></div>' +
        '<div class="field" style="display:flex;align-items:flex-end"><button class="btn btn-primary" type="submit">Enrol</button></div></div></form>');
    }

    return (
      '<div class="page-head"><div><h1 class="page-title">Participants</h1>' +
      '<p class="page-subtitle">' + V.countLabel(entries.length, "person", "people") + " enrolled in " + h(course.shortname) + "</p></div></div>" +
      '<div class="stack">' +
      card(null, '<div class="table-wrap"><table class="table"><thead><tr><th>Name</th><th>Role</th><th>Department</th><th>Last access</th><th></th></tr></thead>' +
        "<tbody>" + (rows || '<tr><td colspan="5">No participants yet.</td></tr>') + "</tbody></table></div>") +
      enrolForm + "</div>"
    );
  }

  /* ------------------------------------------------------- course gradebook */

  function courseGradesView(course, access, user) {
    if (!access.canManage) return studentCourseReport(course, user);

    var students = V.students(course.id);
    var activities = V.find("activities", function (activity) {
      return activity.courseId === course.id && Number(activity.maxgrade) > 0;
    }).sort(function (a, b) { return Number(a.sortorder || 0) - Number(b.sortorder || 0); });

    if (!students.length) return card("Grader report", empty("No students are enrolled in this course."));
    if (!activities.length) return card("Grader report", empty("No graded activities have been added yet."));

    var head = "<tr><th>Student</th>" + activities.map(function (activity) {
      return '<th class="num">' + h(activity.name) + "<br><span class=\"small muted\">out of " + activity.maxgrade + "</span></th>";
    }).join("") + '<th class="num">Total</th><th class="num">Equivalent</th></tr>';

    var body = students.map(function (student) {
      var totals = V.courseTotals(course.id, student.id);
      var cells = activities.map(function (activity) {
        var grade = V.activityGrade(activity.id, student.id);
        var attempt = activity.type === "quiz" ? V.latestAttempt(activity.id, student.id) : null;
        var value = grade ? grade.grade : attempt ? attempt.score : "";
        return '<td class="num"><input class="grade-input" type="number" min="0" max="' + activity.maxgrade + '" ' +
          'name="grade-' + h(activity.id) + '" value="' + h(value) + '" aria-label="' + h(activity.name + " for " + V.fullName(student)) + '"></td>';
      }).join("");

      return (
        '<tr><td>' + userName(student) + '<div class="small muted">' + h(student.username) + "</div></td>" + cells +
        '<td class="num">' + (totals.percent === null ? "—" : totals.percent + "%") + "</td>" +
        '<td class="num">' + (totals.equivalent
          ? '<span class="grade-pill ' + (totals.equivalent.passed ? "grade-pass" : "grade-fail") + '">' + totals.equivalent.code + "</span>"
          : '<span class="grade-pill grade-none">—</span>') + "</td></tr>"
      );
    }).join("");

    return (
      '<div class="page-head"><div><h1 class="page-title">Grader report</h1>' +
      '<p class="page-subtitle">Type a score and press Enter to save. Totals use the MMSU transmutation table.</p></div>' +
      '<a class="btn btn-secondary" href="' + href("course/" + course.id + "/grades") + '">Student view</a></div>' +
      '<form data-form="save-grades" data-course="' + h(course.id) + '">' +
      card(null, '<div class="table-wrap"><table class="table"><thead>' + head + "</thead><tbody>" + body + "</tbody></table></div>",
        null, '<button class="btn btn-primary" type="submit">Save changes</button>') +
      "</form>"
    );
  }

  function studentCourseReport(course, user) {
    var totals = V.courseTotals(course.id, user.id);
    var rows = totals.items.map(function (item) {
      return "<tr><td>" + h(item.activity.name) + '<div class="small muted">' + h(V.activityTypeLabel(item.activity.type)) + "</div></td>" +
        '<td class="num">' + (item.earned === null ? "—" : item.earned) + " / " + item.max + "</td>" +
        '<td class="num">' + (item.percent === null ? "—" : item.percent + "%") + "</td>" +
        '<td class="num">' + (item.grade && item.grade.feedback ? h(item.grade.feedback) : '<span class="muted">—</span>') + "</td></tr>";
    }).join("");

    return (
      '<div class="page-head"><div><h1 class="page-title">Grades</h1>' +
      '<p class="page-subtitle">' + h(course.fullname) + " · " + h(V.fullName(user)) + "</p></div></div>" +
      card("Your grades",
        totals.items.length
          ? '<div class="table-wrap"><table class="table"><thead><tr><th>Activity</th><th class="num">Score</th><th class="num">Percent</th><th>Feedback</th></tr></thead><tbody>' +
            rows + '<tr><th>Course total</th><th class="num">' + totals.earned + " / " + totals.possible + '</th><th class="num">' +
            (totals.percent === null ? "—" : totals.percent + "%") + "</th><th>" +
            (totals.equivalent ? totals.equivalent.code + " · " + totals.equivalent.label : "—") + "</th></tr></tbody></table></div>"
          : empty("No graded activities yet."))
    );
  }

  function gradesView(user) {
    var courses = V.myCourses(user);
    var rows = courses.map(function (course) {
      var totals = V.courseTotals(course.id, user.id);
      return "<tr><td><a href=\"" + href("course/" + course.id + "/grades") + '">' + h(course.fullname) + "</a></td>" +
        "<td>" + h(course.shortname) + "</td>" +
        '<td class="num">' + totals.items.filter(function (item) { return item.earned !== null; }).length + " / " + totals.items.length + "</td>" +
        '<td class="num">' + (totals.percent === null ? "—" : totals.percent + "%") + "</td>" +
        '<td class="num">' + (totals.equivalent
          ? '<span class="grade-pill ' + (totals.equivalent.passed ? "grade-pass" : "grade-fail") + '">' + totals.equivalent.code + "</span>"
          : '<span class="grade-pill grade-none">—</span>') + "</td></tr>";
    }).join("");

    return (
      '<div class="page-head"><div><h1 class="page-title">Grades</h1>' +
      '<p class="page-subtitle">Grade overview for ' + h(V.fullName(user)) + "</p></div></div>" +
      card(null, rows
        ? '<div class="table-wrap"><table class="table"><thead><tr><th>Course</th><th>Short name</th><th class="num">Graded</th><th class="num">Total</th><th class="num">Equivalent</th></tr></thead><tbody>' +
          rows + "</tbody></table></div>"
        : empty("You are not enrolled in any course."),
        null, "Equivalent grades follow the MMSU transmutation table (1.00 highest, 5.00 failed).")
    );
  }

  /* ----------------------------------------------------------- course settings */

  function courseSettingsView(course, access) {
    return (
      '<div class="page-head"><div><h1 class="page-title">Edit course settings</h1>' +
      '<p class="page-subtitle">' + h(course.fullname) + "</p></div>" +
      '<a class="btn btn-secondary" href="' + href("course/" + course.id) + '">Back to course</a></div>' +
      card(null, '<form data-form="course-settings" data-id="' + h(course.id) + '">' +
        '<div class="field"><label class="label" for="cs-fullname">Course full name</label>' +
        '<input class="input" id="cs-fullname" name="fullname" value="' + h(course.fullname) + '" required></div>' +
        '<div class="grid grid-2"><div class="field"><label class="label" for="cs-short">Short name</label>' +
        '<input class="input" id="cs-short" name="shortname" value="' + h(course.shortname) + '" required></div>' +
        '<div class="field"><label class="label" for="cs-cat">Category</label><select class="select" id="cs-cat" name="categoryId">' +
        V.all("categories").map(function (category) {
          return '<option value="' + h(category.id) + '"' + (category.id === course.categoryId ? " selected" : "") + ">" + h(category.name) + "</option>";
        }).join("") + "</select></div></div>" +
        '<div class="field"><label class="label" for="cs-summary">Summary</label>' +
        '<textarea class="textarea" id="cs-summary" name="summary" rows="4">' + h(course.summary) + "</textarea></div>" +
        '<div class="grid grid-3"><div class="field"><label class="label" for="cs-start">Start date</label>' +
        '<input class="input" id="cs-start" name="startdate" type="date" value="' + h(V.dateInputValue(course.startdate)) + '"></div>' +
        '<div class="field"><label class="label" for="cs-end">End date</label>' +
        '<input class="input" id="cs-end" name="enddate" type="date" value="' + h(V.dateInputValue(course.enddate)) + '"></div>' +
        '<div class="field"><label class="label" for="cs-key">Enrolment key</label>' +
        '<input class="input" id="cs-key" name="enrollmentKey" value="' + h(course.enrollmentKey) + '"></div></div>' +
        '<div class="grid grid-2"><div class="field"><label class="label" for="cs-teacher">Teacher</label>' +
        '<select class="select" id="cs-teacher" name="teacherId">' +
        V.find("users", function (user) { return user.role === "teacher" || user.role === "admin"; }).map(function (teacher) {
          return '<option value="' + h(teacher.id) + '"' + (teacher.id === course.teacherId ? " selected" : "") + ">" + h(V.fullName(teacher)) + "</option>";
        }).join("") + "</select></div>" +
        '<div class="field"><label class="label">Options</label>' +
        '<label class="check"><input type="checkbox" name="visible" value="1"' + (Number(course.visible) ? " checked" : "") + "> Course is visible</label>" +
        '<label class="check"><input type="checkbox" name="selfEnroll" value="1"' + (Number(course.selfEnroll) ? " checked" : "") + "> Allow self enrolment</label></div></div>" +
        '<button class="btn btn-primary" type="submit">Save changes</button></form>')
    );
  }

  /* --------------------------------------------------------------- calendar */

  function calendarView(user, query) {
    var monthParam = query.get("m") || V.dateInputValue(new Date()).slice(0, 7);
    var monthDate = new Date(monthParam + "-01T00:00:00+08:00");
    if (isNaN(monthDate.getTime())) monthDate = new Date();
    var year = monthDate.getFullYear();
    var month = monthDate.getMonth();

    var first = new Date(year, month, 1);
    var startOffset = first.getDay();
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var events = calendarEvents(user);
    var todayKey = V.dateInputValue(new Date());

    var cells = [];
    for (var i = 0; i < startOffset; i += 1) {
      var stray = new Date(year, month, 1 - (startOffset - i));
      cells.push('<div class="cal-cell out"><div class="cal-daynum">' + stray.getDate() + "</div></div>");
    }
    for (var day = 1; day <= daysInMonth; day += 1) {
      var key = year + "-" + String(month + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0");
      var dayEvents = events.filter(function (event) { return event.key === key; });
      cells.push(
        '<div class="cal-cell' + (key === todayKey ? " today" : "") + '"><div class="cal-daynum">' + day + "</div>" +
        dayEvents.map(function (event) {
          return '<a class="cal-event' + (event.due ? " due" : "") + '" href="' + event.href + '" title="' + h(event.name + " · " + V.fmtTime(event.date)) + '">' +
            h(V.fmtTime(event.date) + " " + V.snippet(event.name, 22)) + "</a>";
        }).join("") + "</div>"
      );
    }

    var prev = new Date(year, month - 1, 1);
    var next = new Date(year, month + 1, 1);
    var monthLabel = new Intl.DateTimeFormat("en-PH", { month: "long", year: "numeric" }).format(first);

    var upcoming = events.filter(function (event) { return event.date.getTime() >= Date.now() - 86400000; }).slice(0, 12);

    var addForm = user.role === "teacher" || user.role === "admin"
      ? card("Add an event", '<form data-form="add-event">' +
        '<div class="grid grid-2"><div class="field"><label class="label">Event name</label>' +
        '<input class="input" name="name" required placeholder="e.g. CS 101 online review"></div>' +
        '<div class="field"><label class="label">Course</label><select class="select" name="courseId">' +
        '<option value="">Site event</option>' +
        V.find("courses", function (course) { return course.teacherId === user.id || user.role === "admin"; }).map(function (course) {
          return '<option value="' + h(course.id) + '">' + h(course.shortname) + "</option>";
        }).join("") + "</select></div></div>" +
        '<div class="grid grid-3"><div class="field"><label class="label">Starts</label>' +
        '<input class="input" name="timestart" type="datetime-local" required></div>' +
        '<div class="field"><label class="label">Duration (hours)</label>' +
        '<input class="input" name="timeduration" type="number" min="0" value="0"></div>' +
        '<div class="field" style="display:flex;align-items:flex-end"><button class="btn btn-primary" type="submit">Add event</button></div></div>' +
        '<div class="field"><label class="label">Description</label><textarea class="textarea" name="description" rows="2"></textarea></div></form>')
      : "";

    return (
      '<div class="page-head"><div><h1 class="page-title">Calendar</h1>' +
      '<p class="page-subtitle">Course deadlines, quizzes and site events</p></div>' +
      '<div class="row"><a class="btn btn-secondary" href="' + href("calendar?m=" + prev.getFullYear() + "-" + String(prev.getMonth() + 1).padStart(2, "0")) + '">Previous</a>' +
      '<strong>' + h(monthLabel) + "</strong>" +
      '<a class="btn btn-secondary" href="' + href("calendar?m=" + next.getFullYear() + "-" + String(next.getMonth() + 1).padStart(2, "0")) + '">Next</a></div></div>' +
      '<div class="grid grid-sidebar"><div class="stack">' +
      card(null, '<div class="calendar-grid">' +
        ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(function (dow) { return '<div class="dow">' + dow + "</div>"; }).join("") +
        cells.join("") + "</div>") +
      "</div><div class=\"stack\">" +
      card("Upcoming", upcoming.length
        ? '<ul class="timeline">' + upcoming.map(function (event) {
            return '<li><div class="when">' + h(V.fmtDate(event.date).replace(/,.*$/, "")) + '</div><div class="what"><strong><a href="' + event.href + '">' +
              h(event.name) + "</a></strong><span class=\"muted small\">" + h(V.fmtTime(event.date) + (event.course ? " · " + event.course : "")) + "</span></div></li>";
          }).join("") + "</ul>"
        : empty("No upcoming events.")) +
      addForm + "</div></div>"
    );
  }

  function calendarEvents(user) {
    var courseIds = V.myCourses(user).map(function (course) { return course.id; });
    var events = [];

    V.all("events").forEach(function (event) {
      if (event.courseId && courseIds.indexOf(event.courseId) < 0) return;
      var date = V.toDate(event.timestart);
      if (!date) return;
      var course = event.courseId ? V.get("courses", event.courseId) : null;
      events.push({
        date: date,
        key: V.dateInputValue(date),
        name: event.name,
        course: course ? course.shortname : "",
        href: href("calendar?m=" + V.dateInputValue(date).slice(0, 7)),
      });
    });

    V.all("activities").forEach(function (activity) {
      if (!activity.duedate || courseIds.indexOf(activity.courseId) < 0) return;
      var date = V.toDate(activity.duedate);
      if (!date) return;
      var course = V.get("courses", activity.courseId);
      events.push({
        date: date,
        key: V.dateInputValue(date),
        name: activity.name,
        course: course ? course.shortname : "",
        due: true,
        href: href("mod/" + activity.type + "/" + activity.id),
      });
    });

    events.sort(function (a, b) { return a.date - b.date; });
    return events;
  }

  /* --------------------------------------------------------------- messages */

  function messagesView(user, otherId) {
    var contacts = contactList(user);
    var other = otherId ? V.get("users", otherId) : null;

    if (other) {
      V.find("messages", function (row) {
        return row.fromId === other.id && row.toId === user.id && !row.readAt;
      }).forEach(function (row) {
        V.update("messages", row.id, { readAt: new Date().toISOString() });
      });
    }

    var list = contacts.length
      ? contacts.map(function (contact) {
          var unread = V.find("messages", function (row) {
            return row.fromId === contact.user.id && row.toId === user.id && !row.readAt;
          }).length;
          var last = lastMessage(user.id, contact.user.id);
          return '<a class="thread-item' + (other && other.id === contact.user.id ? " active" : "") + '" href="' + href("messages/" + contact.user.id) + '">' +
            userChip(contact.user) + '<div style="min-width:0;flex:1">' +
            '<div class="who">' + h(V.fullName(contact.user)) + (unread ? " " + badge(String(unread), "amber") : "") + "</div>" +
            '<div class="preview">' + h(last ? V.snippet(last.body, 42) : V.roleLabel(contact.user.role)) + "</div></div></a>";
        }).join("")
      : empty("No contacts yet — enrol in a course first.");

    var conversation = other ? conversationView(user, other) : card("Select a conversation", '<p class="small muted mb0">Choose a contact on the left, or start a new message below.</p>' + composeForm(user, contacts));

    return (
      '<div class="page-head"><div><h1 class="page-title">Messages</h1>' +
      '<p class="page-subtitle">' + V.countLabel(V.unreadMessages(user.id).length, "unread message") + "</p></div></div>" +
      '<div class="message-layout"><div class="card"><div class="thread-list">' + list + "</div></div>" +
      "<div>" + conversation + "</div></div>"
    );
  }

  function contactList(user) {
    var seen = {};
    var contacts = [];
    V.participantsOfUser(user.id).forEach(function (person) {
      if (person.id === user.id || seen[person.id]) return;
      seen[person.id] = true;
      contacts.push({ user: person });
    });
    return contacts.sort(function (a, b) { return V.fullName(a.user).localeCompare(V.fullName(b.user)); });
  }

  function lastMessage(userId, otherId) {
    return V.find("messages", function (row) {
      return (row.fromId === userId && row.toId === otherId) || (row.fromId === otherId && row.toId === userId);
    }).sort(function (a, b) { return String(a.created).localeCompare(String(b.created)); }).pop() || null;
  }

  function conversationView(user, other) {
    var thread = V.find("messages", function (row) {
      return (row.fromId === user.id && row.toId === other.id) || (row.fromId === other.id && row.toId === user.id);
    }).sort(function (a, b) { return String(a.created).localeCompare(String(b.created)); });

    return (
      '<div class="card"><div class="card-head"><h2 class="card-title">' + h(V.fullName(other)) + "</h2>" +
      '<a class="small" href="' + href("user/" + other.id) + '">View profile</a></div>' +
      '<div class="card-body">' +
      (thread.length
        ? thread.map(function (message) {
            var mine = message.fromId === user.id;
            return '<div class="bubble' + (mine ? " mine" : "") + '"><div class="bubble-head"><strong>' +
              h(mine ? "You" : V.fullName(V.get("users", message.fromId))) + "</strong><span>" + h(V.fmtDateTime(message.created)) + "</span>" +
              (mine && message.readAt ? "<span>" + badge("Read", "green") + "</span>" : "") + "</div>" +
              '<div class="bubble-body">' + h(message.body) + "</div></div>";
          }).join("")
        : empty("No messages yet. Say hello below.")) +
      '<hr class="divider">' +
      '<form data-form="send-message" data-to="' + h(other.id) + '">' +
      '<div class="field"><label class="label" for="msg-subject">Subject</label>' +
      '<input class="input" id="msg-subject" name="subject" placeholder="Optional subject"></div>' +
      '<div class="field"><label class="label" for="msg-body">Message</label>' +
      '<textarea class="textarea" id="msg-body" name="body" rows="3" required></textarea></div>' +
      '<button class="btn btn-primary" type="submit">Send message</button></form>' +
      "</div></div>"
    );
  }

  function composeForm(user, contacts) {
    return (
      '<form class="mt1" data-form="send-message">' +
      '<div class="field"><label class="label">To</label><select class="select" name="toId">' +
      contacts.map(function (contact) {
        return '<option value="' + h(contact.user.id) + '">' + h(V.fullName(contact.user)) + "</option>";
      }).join("") + "</select></div>" +
      '<div class="field"><label class="label">Subject</label><input class="input" name="subject" placeholder="Optional subject"></div>' +
      '<div class="field"><label class="label">Message</label><textarea class="textarea" name="body" rows="3" required></textarea></div>' +
      '<button class="btn btn-primary" type="submit">Send message</button></form>'
    );
  }

  /* ---------------------------------------------------------- notifications */

  function notificationsView(user) {
    var rows = V.find("notifications", function (row) { return row.userId === user.id; })
      .sort(function (a, b) { return String(b.created).localeCompare(String(a.created)); });

    var list = rows.length
      ? rows.map(function (row) {
          return '<div class="activity-row" style="' + (row.readAt ? "" : "background:#fbfdf8") + '">' +
            '<span class="activity-glyph">' + icon(row.readAt ? "check" : "bell") + "</span>" +
            '<div class="activity-main"><strong>' + h(row.subject) + "</strong>" +
            '<p class="small mb0">' + h(row.body) + "</p>" +
            '<div class="activity-meta"><span>' + h(V.timeAgo(row.created)) + "</span>" +
            (row.link ? '<a href="' + h("#" + row.link) + '">Open</a>' : "") +
            (row.readAt ? "" : '<button class="btn btn-link btn-sm" type="button" data-action="read-notification" data-id="' + h(row.id) + '">Mark read</button>') +
            "</div></div></div>";
        }).join("")
      : empty("You have no notifications.");

    return (
      '<div class="page-head"><div><h1 class="page-title">Notifications</h1>' +
      '<p class="page-subtitle">' + V.countLabel(V.unreadNotifications(user.id).length, "unread notification") + "</p></div>" +
      (rows.some(function (row) { return !row.readAt; })
        ? '<button class="btn btn-secondary" type="button" data-action="read-all-notifications">Mark all as read</button>'
        : "") + "</div>" +
      card(null, list)
    );
  }

  /* ---------------------------------------------------------------- profile */

  function profileView(actor, userId) {
    var user = V.get("users", userId || actor.id);
    if (!user) return notFoundView("User not found");
    var isSelf = user.id === actor.id;
    var courses = V.myCourses(user);
    var own = isSelf;

    var editForm = own
      ? card("Edit profile", '<form data-form="profile">' +
        '<div class="grid grid-2"><div class="field"><label class="label">First name</label>' +
        '<input class="input" name="firstname" value="' + h(user.firstname) + '" required></div>' +
        '<div class="field"><label class="label">Last name</label>' +
        '<input class="input" name="lastname" value="' + h(user.lastname) + '" required></div></div>' +
        '<div class="grid grid-2"><div class="field"><label class="label">Email address</label>' +
        '<input class="input" name="email" type="email" value="' + h(user.email) + '"></div>' +
        '<div class="field"><label class="label">Phone</label>' +
        '<input class="input" name="phone" value="' + h(user.phone) + '"></div></div>' +
        '<div class="grid grid-2"><div class="field"><label class="label">City</label>' +
        '<input class="input" name="city" value="' + h(user.city) + '"></div>' +
        '<div class="field"><label class="label">Department</label>' +
        '<input class="input" name="department" value="' + h(user.department) + '"></div></div>' +
        '<div class="field"><label class="label">Description</label>' +
        '<textarea class="textarea" name="description" rows="3">' + h(user.description) + "</textarea></div>" +
        '<button class="btn btn-primary" type="submit">Update profile</button></form>')
      : "";

    var passwordForm = own
      ? card("Change password", '<form data-form="password">' +
        '<div class="grid grid-2"><div class="field"><label class="label">Current password</label>' +
        '<input class="input" name="current" type="password" required></div>' +
        '<div class="field"><label class="label">New password</label>' +
        '<input class="input" name="next" type="password" required minlength="4"></div></div>' +
        '<button class="btn btn-primary" type="submit">Save</button></form>',
        null, "This demo stores passwords in plain text inside data/db.json — never reuse a real password.")
      : "";

    var courseList = courses.length
      ? '<ul class="mb0">' + courses.map(function (course) {
          return '<li><a href="' + href("course/" + course.id) + '">' + h(course.fullname) + "</a></li>";
        }).join("") + "</ul>"
      : '<p class="small muted mb0">No courses.</p>';

    return (
      '<div class="page-head"><div><h1 class="page-title">' + h(V.fullName(user)) + "</h1>" +
      '<p class="page-subtitle">' + h(V.roleLabel(user.role)) + (user.status !== "active" ? " · suspended" : "") + "</p></div>" +
      (isSelf ? "" : '<a class="btn btn-secondary" href="' + href("messages/" + user.id) + '">Send message</a>') + "</div>" +
      '<div class="grid grid-sidebar"><div class="stack">' +
      card(null, '<div class="row" style="margin-bottom:1rem">' + userChip(user, "lg") +
        '<div><h2 class="card-title" style="font-size:1.15rem">' + h(V.fullName(user)) + "</h2>" +
        '<p class="small muted mb0">' + h(user.email) + "</p>" +
        '<div class="row" style="margin-top:0.35rem">' + badge(V.roleLabel(user.role), "green") +
        (user.status !== "active" ? badge("Suspended", "red") : badge("Active", "blue")) + "</div></div></div>" +
        '<dl class="kv"><dt>Username</dt><dd>' + h(user.username) + "</dd>" +
        "<dt>ID number</dt><dd>" + h(user.idnumber || "—") + "</dd>" +
        "<dt>Department</dt><dd>" + h(user.department || "—") + "</dd>" +
        "<dt>Phone</dt><dd>" + h(user.phone || "—") + "</dd>" +
        "<dt>City</dt><dd>" + h(user.city || "—") + "</dd>" +
        "<dt>Country</dt><dd>" + h(user.country || "—") + "</dd>" +
        "<dt>First access</dt><dd>" + h(V.fmtDateTime(user.created)) + "</dd>" +
        "<dt>Last access</dt><dd>" + h(V.timeAgo(user.lastlogin)) + "</dd></dl>" +
        (user.description ? '<hr class="divider"><p class="small mb0">' + h(user.description) + "</p>" : "")) +
      (own ? editForm : card("Courses", courseList)) +
      "</div><div class=\"stack\">" +
      (own ? card("Courses", courseList) + passwordForm + card("Demo data", '<p class="small">Every change you make is stored in this browser only.</p><button class="btn btn-secondary" type="button" data-action="reset-demo">Reset demo data</button>') : "") +
      "</div></div>"
    );
  }

  /* ------------------------------------------------------------- activities */

  function modView(type, id, extra, extra2, user, query) {
    if (type === "quiz" && extra === "attempt") {
      return quizAttemptView(extra2, user);
    }
    var activity = V.get("activities", id);
    if (!activity) return { html: shell(user, notFoundView("Activity not found")), title: "Not found" };
    var course = V.get("courses", activity.courseId);
    var access = V.courseAccess(course, user);
    var content = "";
    var nearest = "";

    if (type === "assign") content = assignmentView(activity, course, access, user);
    else if (type === "quiz") {
      content = quizView(activity, course, access, user);
    } else if (type === "forum") {
      if (extra) content = discussionView(activity, course, access, user, extra);
      else content = forumView(activity, course, access, user);
    } else if (type === "page") content = pageResourceView(activity, course, access, user);
    else if (type === "url") content = urlResourceView(activity, course, access, user);
    else content = shell(user, notFoundView("Unsupported activity"));

    return { html: shell(user, content), title: activity.name, nearest: nearest };
  }

  function modHeader(activity, course, label) {
    return (
      '<div class="breadcrumb"><a href="' + href("my") + '">Dashboard</a><span>/</span>' +
      '<a href="' + href("course/" + course.id) + '">' + h(course.shortname) + "</a><span>/</span><span>" + h(label || V.activityTypeLabel(activity.type)) + "</span></div>" +
      '<div class="page-head"><div><h1 class="page-title">' + h(activity.name) + "</h1>" +
      '<p class="page-subtitle">' + h(course.fullname) + " · " + h(V.activityTypeLabel(activity.type)) + "</p></div>" +
      '<a class="btn btn-secondary" href="' + href("course/" + course.id) + '">Back to course</a></div>'
    );
  }

  function activityMetaCard(activity, extraRows) {
    var rows = ['<dt>Type</dt><dd>' + h(V.activityTypeLabel(activity.type)) + "</dd>"];
    if (activity.opendate) rows.push("<dt>Opens</dt><dd>" + h(V.fmtDateTime(activity.opendate)) + "</dd>");
    if (activity.duedate) rows.push("<dt>Due</dt><dd>" + h(V.fmtDateTime(activity.duedate)) + "</dd>");
    if (Number(activity.maxgrade) > 0) rows.push("<dt>Grade</dt><dd>" + activity.maxgrade + " points</dd>");
    (extraRows || []).forEach(function (row) { rows.push(row); });
    return card("Details", '<dl class="kv">' + rows.join("") + "</dl>");
  }

  function assignmentView(activity, course, access, user) {
    var submission = V.activitySubmission(activity.id, user.id);
    var grade = V.activityGrade(activity.id, user.id);
    var intro = '<p class="mod-intro">' + h(activity.intro) + "</p>";

    var studentCard = access.canManage
      ? ""
      : card("Submission status", grade
          ? notice("success", "Graded: <strong>" + grade.grade + " / " + grade.maxgrade + "</strong>" + (grade.feedback ? " — " + h(grade.feedback) : ""))
          : submission
            ? notice("info", "Submitted " + h(V.timeAgo(submission.submittedAt)) + " (attempt " + submission.attemptNumber + "). You can resubmit until the due date.")
            : notice("warning", "Nothing has been submitted yet.") +
              '<form data-form="submit-assignment" data-id="' + h(activity.id) + '">' +
              '<div class="field"><label class="label" for="sub-text">Online text</label>' +
              '<textarea class="textarea" id="sub-text" name="text" rows="7" required placeholder="Type your answer here"></textarea></div>' +
              '<div class="field"><label class="label" for="sub-file">File name (optional)</label>' +
              '<input class="input" id="sub-file" name="filename" placeholder="e.g. lab1-juan.pdf">' +
              '<p class="hint">A static site cannot store uploads; the file name and your text are saved in the JSON data.</p></div>' +
              '<button class="btn btn-primary" type="submit">Submit assignment</button></form>',
        null,
        submission ? "Submitted " + h(V.fmtDateTime(submission.submittedAt)) : "");

    var graderCard = access.canManage
      ? graderTable(activity, course)
      : "";

    return (
      modHeader(activity, course) +
      '<div class="grid grid-sidebar"><div class="stack">' +
      card("Description", intro) + studentCard + graderCard +
      "</div><div class=\"stack\">" + activityMetaCard(activity) +
      (submission ? card("Your submission", '<p class="small" style="white-space:pre-wrap">' + h(submission.text) + "</p>" +
        (submission.filename ? '<p class="small muted mb0">File: ' + h(submission.filename) + "</p>" : "")) : "") +
      "</div></div>"
    );
  }

  function graderTable(activity, course) {
    var students = V.students(course.id);
    var rows = students.map(function (student) {
      var submission = V.activitySubmission(activity.id, student.id);
      var grade = V.activityGrade(activity.id, student.id);
      return "<tr><td>" + userName(student) + '<div class="small muted">' + h(student.username) + "</div></td>" +
        "<td>" + (submission ? h(V.fmtDateTime(submission.submittedAt)) : '<span class="muted">No submission</span>') + "</td>" +
        "<td>" + (submission ? '<details><summary class="small">View text</summary><p class="small" style="white-space:pre-wrap">' + h(submission.text) + "</p></details>" : "—") + "</td>" +
        '<td><form class="inline-form" data-form="grade-submission" data-activity="' + h(activity.id) + '" data-user="' + h(student.id) + '">' +
        '<input class="grade-input" type="number" min="0" max="' + activity.maxgrade + '" name="grade" value="' + h(grade ? grade.grade : "") + '" aria-label="Grade">' +
        '<input class="input input-sm" name="feedback" placeholder="Feedback" value="' + h(grade ? grade.feedback : "") + '" style="width:150px" aria-label="Feedback">' +
        '<button class="btn btn-primary btn-sm" type="submit">Save</button></form></td></tr>';
    }).join("");

    return card("Submissions", students.length
      ? '<div class="table-wrap"><table class="table"><thead><tr><th>Student</th><th>Submitted</th><th>Answer</th><th>Grade</th></tr></thead><tbody>' +
        rows + "</tbody></table></div>"
      : empty("No students are enrolled."));
  }

  function quizView(activity, course, access, user) {
    var config = V.parseJson(activity.config, {});
    var attempts = V.find("quiz_attempts", function (row) {
      return row.activityId === activity.id && row.userId === user.id;
    }).sort(function (a, b) { return Number(a.attemptNumber) - Number(b.attemptNumber); });
    var questions = V.find("quiz_questions", function (row) { return row.activityId === activity.id; });
    var attemptsAllowed = Number(config.attempts) || 1;
    var open = attempts.filter(function (attempt) { return attempt.state === "finished"; }).length < attemptsAllowed;

    var attemptRows = attempts.map(function (attempt) {
      return "<tr><td>" + attempt.attemptNumber + "</td><td>" + h(V.fmtDateTime(attempt.startedAt)) + "</td>" +
        "<td>" + h(V.fmtDateTime(attempt.submittedAt)) + "</td>" +
        '<td class="num">' + (attempt.state === "finished" ? attempt.score + " / " + attempt.maxscore : "in progress") + "</td>" +
        '<td><a href="' + href("mod/quiz/" + activity.id + "/attempt/" + attempt.id) + '">' + (attempt.state === "finished" ? "Review" : "Continue") + "</a></td></tr>";
    }).join("");

    return (
      modHeader(activity, course) +
      '<div class="grid grid-sidebar"><div class="stack">' +
      card("Description", '<p class="mod-intro">' + h(activity.intro) + "</p>") +
      card("Attempts", attempts.length
        ? '<div class="table-wrap"><table class="table"><thead><tr><th>Attempt</th><th>Started</th><th>Completed</th><th class="num">Score</th><th></th></tr></thead><tbody>' +
          attemptRows + "</tbody></table></div>"
        : empty("You have not attempted this quiz yet."),
        null,
        open
          ? '<form data-form="start-quiz" data-id="' + h(activity.id) + '"><button class="btn btn-primary" type="submit">' +
            (attempts.length ? "Attempt quiz again" : "Attempt quiz now") + "</button></form>"
          : "No attempts remaining.") +
      "</div><div class=\"stack\">" +
      activityMetaCard(activity, [
        "<dt>Questions</dt><dd>" + questions.length + "</dd>",
        "<dt>Time limit</dt><dd>" + (config.timeLimit ? config.timeLimit + " minutes" : "None") + "</dd>",
        "<dt>Attempts allowed</dt><dd>" + attemptsAllowed + "</dd>",
      ]) +
      "</div></div>"
    );
  }

  function quizAttemptView(attemptId, user) {
    var attempt = V.get("quiz_attempts", attemptId);
    if (!attempt || attempt.userId !== user.id) {
      return { html: shell(user, notFoundView("Attempt not found")), title: "Attempt", nearest: "" };
    }
    var activity = V.get("activities", attempt.activityId);
    var course = V.get("courses", activity.courseId);
    var config = V.parseJson(activity.config, {});
    var questions = V.find("quiz_questions", function (row) { return row.activityId === activity.id; })
      .sort(function (a, b) { return Number(a.sortorder) - Number(b.sortorder); });
    var answers = V.parseJson(attempt.answers, {});
    var finished = attempt.state === "finished";
    var limitMs = (Number(config.timeLimit) || 30) * 60000;
    var deadline = V.toDate(attempt.startedAt).getTime() + limitMs;

    var body = questions.map(function (question, index) {
      var options = V.parseJson(question.options, []);
      var given = answers[question.id];
      var correct = V.parseJson(question.answer, "");
      var isCorrect = finished && checkAnswer(question.type, correct, given);

      var control = "";
      if (question.type === "shortanswer") {
        control = '<input class="input" name="q-' + h(question.id) + '" value="' + h(given || "") + '"' + (finished ? " disabled" : "") +
          ' aria-label="Answer for question ' + (index + 1) + '">';
      } else {
        control = options.map(function (option) {
          return '<label class="q-option"><input type="radio" name="q-' + h(question.id) + '" value="' + h(option) + '"' +
            (String(given) === String(option) ? " checked" : "") + (finished ? " disabled" : "") + "> <span>" + h(option) + "</span></label>";
        }).join("");
      }

      return '<div class="question" style="' + (finished ? "border-color:" + (isCorrect ? "#c8e3bd" : "#f0cdc7") : "") + '">' +
        '<h3><span class="q-num">' + (index + 1) + ".</span>" + h(question.question) + " " +
        '<span class="muted small">(' + question.points + " points)</span></h3>" + control +
        (finished
          ? '<p class="small mb0" style="margin-top:0.5rem">' +
            (isCorrect ? badge("Correct", "green") : badge("Incorrect", "red")) +
            ' <span class="muted">Correct answer: ' + h(Array.isArray(correct) ? correct[0] : correct) + "</span></p>"
          : "") +
        "</div>";
    }).join("");

    var timer = finished
      ? ""
      : '<div class="quiz-timer">' + icon("clock") + 'Time remaining <strong id="quiz-clock">--:--</strong></div>';

    var form = finished
      ? '<div class="row row-between mt1"><a class="btn btn-secondary" href="' + href("mod/quiz/" + activity.id) + '">Back to quiz</a>' +
        '<div>' + badge("Score " + attempt.score + " / " + attempt.maxscore, "green") + "</div></div>"
      : '<form data-form="finish-quiz" data-id="' + h(attempt.id) + '">' + body +
        '<button class="btn btn-primary btn-lg" type="submit">Submit all and finish</button></form>';

    var html =
      modHeader(activity, course, "Attempt " + attempt.attemptNumber) +
      timer +
      (finished ? notice("info", "This attempt was submitted " + h(V.fmtDateTime(attempt.submittedAt)) + ". Your score is " +
        "<strong>" + attempt.score + " / " + attempt.maxscore + "</strong>.") : "") +
      (finished ? body : form);

    return { html: shell(user, html), title: activity.name + " attempt", nearest: finished ? "" : "quiz", attemptId: attempt.id, deadline: deadline };
  }

  function checkAnswer(type, correct, given) {
    if (given === undefined || given === null || given === "") return false;
    if (type === "shortanswer") {
      var list = Array.isArray(correct) ? correct : [correct];
      var normal = String(given).trim().toLowerCase().replace(/\s+/g, " ");
      return list.some(function (option) {
        return String(option).trim().toLowerCase() === normal;
      });
    }
    return String(correct).trim() === String(given).trim();
  }

  function forumView(activity, course, access, user) {
    var discussions = V.find("forum_discussions", function (row) { return row.activityId === activity.id; })
      .sort(function (a, b) { return Number(b.pinned) - Number(a.pinned) || String(b.created).localeCompare(String(a.created)); });
    var config = V.parseJson(activity.config, {});
    var canStart = !config.announcement || access.canManage;

    var rows = discussions.map(function (discussion) {
      var author = V.get("users", discussion.userId);
      var posts = V.find("forum_posts", function (row) { return row.discussionId === discussion.id; }).length;
      return '<div class="discussion">' + userChip(author) + '<div style="min-width:0;flex:1">' +
        "<h3><a href=\"" + href("mod/forum/" + activity.id + "/" + discussion.id) + '">' +
        (Number(discussion.pinned) ? badge("Pinned", "amber") + " " : "") + h(discussion.subject) + "</a></h3>" +
        '<p class="small mb0">' + h(V.snippet(discussion.message, 160)) + "</p>" +
        '<div class="small muted" style="margin-top:0.25rem">' + h(V.fullName(author)) + " · " +
        h(V.timeAgo(discussion.created)) + " · " + V.countLabel(posts, "reply", "replies") + "</div></div></div>";
    }).join("");

    var form = canStart
      ? card("Start a new discussion", '<form data-form="add-discussion" data-id="' + h(activity.id) + '">' +
        '<div class="field"><label class="label">Subject</label><input class="input" name="subject" required></div>' +
        '<div class="field"><label class="label">Message</label><textarea class="textarea" name="message" rows="4" required></textarea></div>' +
        '<button class="btn btn-primary" type="submit">Post to forum</button></form>')
      : notice("info", "Only teachers can start a discussion in this announcement forum.");

    return (
      modHeader(activity, course) +
      '<div class="grid grid-sidebar"><div class="stack">' +
      card("Discussions", rows || empty("No discussions yet.")) + form +
      "</div><div class=\"stack\">" + activityMetaCard(activity, [
        "<dt>Discussions</dt><dd>" + discussions.length + "</dd>",
        Number(config.announcement) ? "<dt>Type</dt><dd>Announcements (teachers only)</dd>" : "",
      ].filter(Boolean)) + "</div></div>"
    );
  }

  function discussionView(activity, course, access, user, discussionId) {
    var discussion = V.get("forum_discussions", discussionId);
    if (!discussion) return notFoundView("Discussion not found");
    var author = V.get("users", discussion.userId);
    var posts = V.find("forum_posts", function (row) { return row.discussionId === discussion.id; })
      .sort(function (a, b) { return String(a.created).localeCompare(String(b.created)); });

    var thread = posts.map(function (post) {
      var poster = V.get("users", post.userId);
      return '<div class="post"><div class="post-head">' + userChip(poster) + "<strong>" + h(V.fullName(poster)) + "</strong>" +
        "<span>" + h(V.fmtDateTime(post.created)) + "</span></div>" +
        '<div class="post-body">' + h(post.message) + "</div></div>";
    }).join("");

    return (
      modHeader(activity, course, "Discussion") +
      '<div class="grid grid-sidebar"><div class="stack">' +
      card(h(discussion.subject), '<p class="small muted">Started by ' + h(V.fullName(author)) + " · " + h(V.fmtDateTime(discussion.created)) + "</p>" +
        '<div class="post" style="margin-top:0.75rem"><div class="post-body">' + h(discussion.message) + "</div></div>" +
        (thread ? '<hr class="divider">' + thread : "")) +
      card("Reply", '<form data-form="reply-post" data-discussion="' + h(discussion.id) + '" data-activity="' + h(activity.id) + '">' +
        '<div class="field"><label class="label" for="reply-body">Your reply</label>' +
        '<textarea class="textarea" id="reply-body" name="message" rows="4" required></textarea></div>' +
        '<button class="btn btn-primary" type="submit">Post reply</button></form>') +
      "</div><div class=\"stack\">" + activityMetaCard(activity) +
      card("Forum", '<p class="small mb0"><a href="' + href("mod/forum/" + activity.id) + '">Back to ' + h(activity.name) + "</a></p>") +
      "</div></div>"
    );
  }

  function pageResourceView(activity, course, access, user) {
    V.markComplete(user.id, activity.id);
    return (
      modHeader(activity, course) +
      '<div class="grid grid-sidebar"><div class="stack">' +
      card("Page content", '<p class="mod-intro">' + h(activity.intro) + "</p>") +
      "</div><div class=\"stack\">" + activityMetaCard(activity) + "</div></div>"
    );
  }

  function urlResourceView(activity, course, access, user) {
    var config = V.parseJson(activity.config, {});
    V.markComplete(user.id, activity.id);
    return (
      modHeader(activity, course) +
      '<div class="grid grid-sidebar"><div class="stack">' +
      card("Description", '<p class="mod-intro">' + h(activity.intro) + "</p>" +
        (config.url ? '<p class="mt1"><a class="btn btn-primary" href="' + h(config.url) + '" target="_blank" rel="noopener">Open resource</a></p>' : "")) +
      "</div><div class=\"stack\">" + activityMetaCard(activity) + "</div></div>"
    );
  }

  /* ----------------------------------------------------------------- admin */

  function adminView(user, section, query) {
    if (!user || user.role !== "admin") return { redirect: "my" };
    var tabs = [
      { key: "", label: "Overview", href: href("admin") },
      { key: "users", label: "Users", href: href("admin/users") },
      { key: "courses", label: "Courses", href: href("admin/courses") },
      { key: "enrolments", label: "Enrolments", href: href("admin/enrolments") },
      { key: "settings", label: "Settings", href: href("admin/settings") },
      { key: "logs", label: "Logs", href: href("admin/logs") },
    ];

    var body = "";
    if (section === "users") body = adminUsers(user);
    else if (section === "courses") body = adminCourses(user);
    else if (section === "enrolments") body = adminEnrolments(user, query);
    else if (section === "settings") body = adminSettings();
    else if (section === "logs") body = adminLogs();
    else body = adminOverview(user);

    return { html:
      '<div class="page-head"><div><h1 class="page-title">Site administration</h1>' +
      '<p class="page-subtitle">' + h(V.siteName()) + " · " + h(V.fullName(user)) + "</p></div></div>" +
      '<nav class="admin-tabs">' + tabs.map(function (tab) {
        return '<a class="' + (section === tab.key ? "active" : "") + '" href="' + tab.href + '">' + h(tab.label) + "</a>";
      }).join("") + "</nav>" + body };
  }

  function adminOverview(user) {
    var stats = [
      { label: "Users", value: V.all("users").length },
      { label: "Courses", value: V.all("courses").length },
      { label: "Enrolments", value: V.all("enrollments").length },
      { label: "Activities", value: V.all("activities").length },
      { label: "Submissions", value: V.all("submissions").length },
      { label: "Quiz attempts", value: V.all("quiz_attempts").length },
    ];

    var recent = V.all("logs").slice(-8).reverse().map(logRow).join("");

    return (
      '<div class="stack">' +
      '<div class="grid grid-3">' + stats.map(function (stat) {
        return '<div class="stat"><div class="stat-value">' + stat.value + '</div><div class="stat-label">' + h(stat.label) + "</div></div>";
      }).join("") + "</div>" +
      card("Latest activity", recent
        ? '<div class="table-wrap"><table class="table"><thead><tr><th>When</th><th>User</th><th>Action</th><th>Detail</th></tr></thead><tbody>' +
          recent + "</tbody></table></div>"
        : empty("No log entries yet.")) +
      card("Demo data", '<p class="small">This static build keeps every change in your browser. Resetting restores the seeded JSON from <code>data/db.json</code>.</p>' +
        '<button class="btn btn-secondary" type="button" data-action="reset-demo">Reset demo data</button>') +
      "</div>"
    );
  }

  function logRow(row) {
    var user = V.get("users", row.userId);
    return "<tr><td>" + h(V.fmtDateTime(row.created)) + "</td><td>" + h(user ? V.fullName(user) : "—") + "</td>" +
      "<td>" + h(row.action) + "</td><td>" + h(row.detail) + "</td></tr>";
  }

  function adminUsers(actor) {
    var rows = V.all("users").map(function (user) {
      return "<tr><td>" + userChip(user) + " " + userName(user) + '<div class="small muted">' + h(user.username) + "</div></td>" +
        "<td>" + h(user.email) + "</td>" +
        '<td><form class="inline-form" data-form="admin-role" data-id="' + h(user.id) + '">' +
        '<select class="select input-sm" name="role" aria-label="Role">' +
        ["student", "teacher", "admin"].map(function (role) {
          return '<option value="' + role + '"' + (role === user.role ? " selected" : "") + ">" + h(V.roleLabel(role)) + "</option>";
        }).join("") + '</select><button class="btn btn-secondary btn-sm" type="submit">Save</button></form></td>' +
        '<td><form class="inline-form" data-form="admin-status" data-id="' + h(user.id) + '">' +
        '<select class="select input-sm" name="status" aria-label="Status">' +
        ["active", "suspended"].map(function (status) {
          return '<option value="' + status + '"' + (status === user.status ? " selected" : "") + ">" + h(status) + "</option>";
        }).join("") + '</select><button class="btn btn-secondary btn-sm" type="submit">Save</button></form></td>' +
        '<td><form class="inline-form" data-form="admin-reset" data-id="' + h(user.id) + '">' +
        '<input class="input input-sm" name="password" placeholder="New password" style="width:120px" aria-label="New password">' +
        '<button class="btn btn-secondary btn-sm" type="submit">Reset</button></form></td>' +
        "<td>" + (user.id === actor.id ? '<span class="muted small">you</span>' :
          '<button class="btn btn-link btn-sm" type="button" data-action="admin-delete-user" data-id="' + h(user.id) + '">Delete</button>') + "</td></tr>";
    }).join("");

    var create = card("Add a new user", '<form data-form="admin-create-user">' +
      '<div class="grid grid-3"><div class="field"><label class="label">Username</label><input class="input" name="username" required></div>' +
      '<div class="field"><label class="label">First name</label><input class="input" name="firstname" required></div>' +
      '<div class="field"><label class="label">Last name</label><input class="input" name="lastname" required></div></div>' +
      '<div class="grid grid-3"><div class="field"><label class="label">Email</label><input class="input" name="email" type="email"></div>' +
      '<div class="field"><label class="label">Role</label><select class="select" name="role">' +
      '<option value="student">Student</option><option value="teacher">Teacher</option><option value="admin">Administrator</option></select></div>' +
      '<div class="field"><label class="label">Password</label><input class="input" name="password" value="mmsu2026" required></div></div>' +
      '<div class="grid grid-2"><div class="field"><label class="label">ID number</label><input class="input" name="idnumber"></div>' +
      '<div class="field"><label class="label">Department</label><input class="input" name="department"></div></div>' +
      '<button class="btn btn-primary" type="submit">Add user</button></form>');

    return '<div class="stack">' + create + card("Users (" + V.all("users").length + ")",
      '<div class="table-wrap"><table class="table"><thead><tr><th>User</th><th>Email</th><th>Role</th><th>Status</th><th>Password</th><th></th></tr></thead><tbody>' +
      rows + "</tbody></table></div>") + "</div>";
  }

  function adminCourses() {
    var rows = V.all("courses").map(function (course) {
      var category = V.get("categories", course.categoryId);
      var teacher = V.get("users", course.teacherId);
      var students = V.students(course.id).length;
      return "<tr><td><a href=\"" + href("course/" + course.id) + '">' + h(course.fullname) + "</a>" +
        '<div class="small muted">' + h(course.shortname) + "</div></td>" +
        "<td>" + h(category ? category.name : "—") + "</td>" +
        "<td>" + h(teacher ? V.fullName(teacher) : "—") + "</td>" +
        '<td class="num">' + students + "</td>" +
        "<td>" + (Number(course.visible) ? badge("Visible", "green") : badge("Hidden", "gray")) + "</td>" +
        '<td><button class="btn btn-link btn-sm" type="button" data-action="admin-delete-course" data-id="' + h(course.id) + '">Delete</button></td></tr>';
    }).join("");

    var create = card("Add a new course", '<form data-form="admin-create-course">' +
      '<div class="grid grid-2"><div class="field"><label class="label">Full name</label>' +
      '<input class="input" name="fullname" required placeholder="e.g. CS 102 – Data Structures"></div>' +
      '<div class="field"><label class="label">Short name</label><input class="input" name="shortname" required placeholder="CS102"></div></div>' +
      '<div class="grid grid-3"><div class="field"><label class="label">Category</label><select class="select" name="categoryId">' +
      V.all("categories").map(function (category) {
        return '<option value="' + h(category.id) + '">' + h(category.name) + "</option>";
      }).join("") + "</select></div>" +
      '<div class="field"><label class="label">Teacher</label><select class="select" name="teacherId">' +
      V.find("users", function (user) { return user.role === "teacher" || user.role === "admin"; }).map(function (teacher) {
        return '<option value="' + h(teacher.id) + '">' + h(V.fullName(teacher)) + "</option>";
      }).join("") + "</select></div>" +
      '<div class="field"><label class="label">Enrolment key</label><input class="input" name="enrollmentKey" placeholder="optional"></div></div>' +
      '<div class="field"><label class="label">Summary</label><textarea class="textarea" name="summary" rows="2"></textarea></div>' +
      '<button class="btn btn-primary" type="submit">Add course</button></form>');

    var addCategory = card("Add a category", '<form class="inline-form" data-form="admin-create-category">' +
      '<div class="field"><label class="label">Name</label><input class="input" name="name" required></div>' +
      '<div class="field"><label class="label">ID number</label><input class="input" name="idnumber"></div>' +
      '<div class="field"><label class="label">Description</label><input class="input" name="description"></div>' +
      '<button class="btn btn-secondary" type="submit">Add category</button></form>');

    return '<div class="stack">' + create +
      card("Courses (" + V.all("courses").length + ")",
        '<div class="table-wrap"><table class="table"><thead><tr><th>Course</th><th>Category</th><th>Teacher</th><th class="num">Students</th><th>Visibility</th><th></th></tr></thead><tbody>' +
        rows + "</tbody></table></div>") +
      addCategory + "</div>";
  }

  function adminEnrolments(actor, query) {
    var courseId = query.get("course") || (V.all("courses")[0] || {}).id;
    var course = V.get("courses", courseId);
    if (!course) return card("Enrolments", empty("No courses yet."));

    var rows = V.participants(course.id).map(function (entry) {
      return "<tr><td>" + userChip(entry.user) + " " + userName(entry.user) + "</td>" +
        "<td>" + h(V.roleLabel(entry.enrollment.role)) + "</td>" +
        "<td>" + h(V.fmtDate(entry.enrollment.enrolledAt)) + "</td>" +
        "<td>" + h(V.timeAgo(entry.enrollment.lastaccess)) + "</td>" +
        '<td><button class="btn btn-link btn-sm" type="button" data-action="unenrol-user" data-course="' + h(course.id) + '" data-id="' + h(entry.user.id) + '">Unenrol</button></td></tr>';
    }).join("");

    var candidates = V.find("users", function (user) { return !V.enrollmentFor(course.id, user.id); });

    return '<div class="stack">' +
      card(null, '<form class="inline-form" data-form="pick-course"><div class="field"><label class="label">Course</label>' +
        '<select class="select" name="courseId">' + V.all("courses").map(function (item) {
          return '<option value="' + h(item.id) + '"' + (item.id === course.id ? " selected" : "") + ">" + h(item.fullname) + "</option>";
        }).join("") + '</select></div><button class="btn btn-secondary" type="submit">Show</button></form>') +
      card("Enrol someone in " + h(course.shortname), '<form data-form="admin-enrol" data-course="' + h(course.id) + '">' +
        '<div class="grid grid-3"><div class="field"><label class="label">User</label><select class="select" name="userId">' +
        candidates.map(function (user) {
          return '<option value="' + h(user.id) + '">' + h(V.fullName(user) + " (" + user.username + ")") + "</option>";
        }).join("") + "</select></div>" +
        '<div class="field"><label class="label">Role</label><select class="select" name="role">' +
        '<option value="student">Student</option><option value="editingteacher">Editing teacher</option>' +
        '<option value="teacher">Non-editing teacher</option></select></div>' +
        '<div class="field" style="display:flex;align-items:flex-end"><button class="btn btn-primary" type="submit">Enrol</button></div></div></form>') +
      card("Enrolments (" + V.participants(course.id).length + ")",
        '<div class="table-wrap"><table class="table"><thead><tr><th>User</th><th>Role</th><th>Enrolled</th><th>Last access</th><th></th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="5">No enrolments.</td></tr>') + "</tbody></table></div>") +
      "</div>";
  }

  function adminSettings() {
    var rows = V.all("settings").map(function (setting) {
      return '<div class="field"><label class="label" for="set-' + h(setting.id) + '">' + h(setting.key) + "</label>" +
        '<input class="input" id="set-' + h(setting.id) + '" name="set-' + h(setting.id) + '" value="' + h(setting.value) + '"></div>';
    }).join("");

    return card("Site settings", '<form data-form="admin-settings">' + rows +
      '<button class="btn btn-primary" type="submit">Save settings</button></form>',
      null, "These values appear in the site header, the login page and the footer.");
  }

  function adminLogs() {
    var rows = V.all("logs").slice().reverse().map(logRow).join("");
    return card("Logs", rows
      ? '<div class="table-wrap"><table class="table"><thead><tr><th>When</th><th>User</th><th>Action</th><th>Detail</th></tr></thead><tbody>' + rows + "</tbody></table></div>"
      : empty("No log entries yet."),
      '<button class="btn btn-secondary" type="button" data-action="clear-logs">Clear all logs</button>');
  }

  /* ---------------------------------------------------------- public pages */

  var HELP_HTML = [
    "<h2>Getting started</h2>",
    "<ul>",
    "<li>Log in with your student number (students) or the credential issued by the ITC (faculty).</li>",
    "<li>Your dashboard lists every course you are enrolled in with a progress bar.</li>",
    "<li>Open a course to see its sections, activities and resources.</li>",
    "</ul>",
    "<h2>Assignments</h2>",
    "<p>Open the assignment, read the description and submit your answer as online text. Your teacher is notified " +
      "immediately, and the grade and feedback appear in the gradebook once marked.</p>",
    "<h2>Quizzes</h2>",
    "<p>Quizzes are timed. The timer starts when you open the attempt and the attempt is submitted automatically when " +
      "time runs out. Multiple-choice and true/false answers are marked instantly; short answers accept the accepted " +
      "spellings listed by your teacher.</p>",
    "<h2>Forums and messages</h2>",
    "<p>Each course has an announcements forum and a discussion forum. Private messages reach any participant of your " +
      "courses from the envelope icon in the header.</p>",
    "<h2>Grades</h2>",
    "<p>The gradebook shows each graded activity, your percentage and the MMSU transmuted equivalent (1.00 to 5.00).</p>",
  ].join("");

  var PRIVACY_HTML = [
    "<h2>Data retention summary</h2>",
    "<p>This site stores the minimum data required to run a course: your name, username, email address, department, " +
      "enrolments, submissions, quiz attempts, forum posts, grades and access logs.</p>",
    "<h3>How long data is kept</h3>",
    "<ul>",
    "<li>Course content and grades — retained for the duration of the course and the following academic year.</li>",
    "<li>Access logs — retained for twelve months.</li>",
    "<li>Messages and forum posts — retained until the course is archived.</li>",
    "</ul>",
    "<h3>Where the data lives</h3>",
    "<p>In this static clone, everything is in <code>data/db.json</code> in the repository plus your browser's local " +
      "storage. There is no server, no analytics and no third-party tracking, and no data leaves your device.</p>",
    "<h3>Your rights</h3>",
    "<p>Under the Data Privacy Act of 2012 (RA 10173) you may request access to, correction of, or deletion of your " +
      "personal data by contacting the MMSU Data Protection Officer through the ITC.</p>",
  ].join("");

  function supportView(user) {
    var settings = V.settings();
    return [
      "<p>If you cannot log in, or a course site is not behaving as expected, contact the Information Technology Center.</p>",
      '<dl class="kv">',
      "<dt>Email</dt><dd>" + h(settings.supportEmail || "itc@mmsu.edu.ph") + "</dd>",
      "<dt>Phone</dt><dd>+63 77 670 1000 local 100</dd>",
      "<dt>Office</dt><dd>MMSU Main Campus, City of Batac, Ilocos Norte</dd>",
      "<dt>Hours</dt><dd>Monday to Friday, 8:00 AM – 5:00 PM</dd>",
      "</dl>",
      "<h3>Before you ask for help</h3>",
      "<ul>",
      "<li>Check that you are using your student number, not your email address, to log in.</li>",
      "<li>Clear your browser cache if a page looks out of date.</li>",
      "<li>Include the course short name and the activity name in your message.</li>",
      "</ul>",
      user ? '<p class="small muted">You are logged in as ' + h(V.fullName(user)) + ".</p>" : "",
    ].join("");
  }

  /* --------------------------------------------------------------- actions */

  function findForm(target) {
    return target.closest ? target.closest("form[data-form]") : null;
  }

  function formValues(form) {
    var data = {};
    new FormData(form).forEach(function (value, key) {
      data[key] = value;
    });
    return data;
  }

  function onSubmit(event) {
    var form = findForm(event.target);
    if (!form) return;
    event.preventDefault();

    var values = formValues(form);
    var kind = form.dataset.form;
    var user = V.currentUser();
    var courseId = form.dataset.course || form.dataset.id;

    switch (kind) {
      case "login": {
        var result = V.login(values.username, values.password);
        if (result.error) {
          setFlash("danger", result.error);
          render();
        } else navigate("my");
        break;
      }
      case "forgot": {
        var found = V.one("users", function (row) {
          return row.username.toLowerCase() === String(values.identifier).toLowerCase() ||
            (row.email || "").toLowerCase() === String(values.identifier).toLowerCase();
        });
        if (!found) {
          setFlash("danger", "No account matches that username or email address.");
        } else {
          V.notify(found.id, "Password reset requested", "A password reset was requested for your account. Contact the ITC to complete it.", "/support");
          setFlash("success", "A reset request has been recorded. Contact the ITC to complete it.");
        }
        render();
        break;
      }
      case "search":
        navigate("courses?q=" + encodeURIComponent(values.q || ""));
        break;
      case "enrol": {
        var course = V.get("courses", form.dataset.id);
        if (!course) break;
        if (String(values.key || "").trim().toUpperCase() !== String(course.enrollmentKey || "").trim().toUpperCase()) {
          toast("That enrolment key is not correct.");
          break;
        }
        V.insert("enrollments", {
          courseId: course.id, userId: user.id, role: "student", status: "active",
          enrolledAt: new Date().toISOString(), lastaccess: new Date().toISOString(),
        });
        V.log(user.id, "enrolled", course.id, "Self-enrolled in " + course.shortname);
        navigate("course/" + course.id);
        break;
      }
      case "add-section": {
        var target = V.get("courses", form.dataset.id);
        var sections = V.courseSections(target.id, true);
        V.insert("sections", {
          courseId: target.id, sectionnum: sections.length + 1,
          name: values.name || "Topic " + (sections.length + 1), summary: values.summary || "", visible: 1,
        });
        toast("Topic added.");
        render();
        break;
      }
      case "add-activity": {
        var activityCourse = form.dataset.course;
        var maxgrade = Number(values.maxgrade) || 0;
        V.insert("activities", {
          courseId: activityCourse, sectionId: form.dataset.section, type: values.type,
          name: values.name, intro: values.intro || "", duedate: V.fromInput(values.duedate),
          opendate: new Date().toISOString(), maxgrade: maxgrade, visible: 1,
          completion: values.completion || "none", sortorder: V.sectionActivities(form.dataset.section).length + 1,
          config: "{}",
        });
        V.log(user.id, "added-activity", activityCourse, "Added " + values.type + ": " + values.name);
        toast("Activity added.");
        render();
        break;
      }
      case "course-settings": {
        var edited = V.get("courses", form.dataset.id);
        V.update("courses", edited.id, {
          fullname: values.fullname, shortname: values.shortname, categoryId: values.categoryId,
          summary: values.summary, startdate: V.fromInput(values.startdate), enddate: V.fromInput(values.enddate),
          enrollmentKey: values.enrollmentKey, teacherId: values.teacherId,
          visible: values.visible ? 1 : 0, selfEnroll: values.selfEnroll ? 1 : 0,
        });
        V.log(user.id, "updated-course", edited.id, "Updated settings for " + values.shortname);
        toast("Course settings saved.");
        navigate("course/" + edited.id);
        break;
      }
      case "enrol-user":
      case "admin-enrol": {
        var enrolCourse = form.dataset.id || form.dataset.course;
        V.insert("enrollments", {
          courseId: enrolCourse, userId: values.userId, role: values.role || "student", status: "active",
          enrolledAt: new Date().toISOString(), lastaccess: new Date().toISOString(),
        });
        V.log(user.id, "enrolled-user", enrolCourse, "Enrolled " + V.fullName(V.get("users", values.userId)));
        toast("User enrolled.");
        render();
        break;
      }
      case "pick-course":
        navigate("admin/enrolments?course=" + values.courseId);
        break;
      case "submit-assignment": {
        var assignment = V.get("activities", form.dataset.id);
        var previous = V.find("submissions", function (row) {
          return row.activityId === assignment.id && row.userId === user.id;
        });
        V.insert("submissions", {
          activityId: assignment.id, userId: user.id, status: "submitted", text: values.text,
          filename: values.filename || "", submittedAt: new Date().toISOString(), attemptNumber: previous.length + 1,
        });
        V.markComplete(user.id, assignment.id);
        var teacher = V.get("users", V.get("courses", assignment.courseId).teacherId);
        if (teacher) V.notify(teacher.id, "New submission: " + assignment.name, V.fullName(user) + " submitted the assignment.", "/mod/assign/" + assignment.id);
        V.log(user.id, "submitted", assignment.id, "Submitted " + assignment.name);
        toast("Assignment submitted.");
        render();
        break;
      }
      case "grade-submission": {
        var graded = V.get("activities", form.dataset.activity);
        var score = Number(values.grade);
        if (isNaN(score) || score < 0) {
          toast("Enter a score first.");
          break;
        }
        V.saveGrade(graded.courseId, graded.id, form.dataset.user, score, values.feedback || "");
        V.notify(form.dataset.user, "Assignment graded: " + graded.name, "Your submission has been graded. Score: " + score + " / " + graded.maxgrade + ".", "/mod/assign/" + graded.id);
        toast("Grade saved.");
        render();
        break;
      }
      case "save-grades": {
        var reportCourse = V.get("courses", form.dataset.course);
        var saved = 0;
        V.students(reportCourse.id).forEach(function (student) {
          V.find("activities", function (activity) {
            return activity.courseId === reportCourse.id && Number(activity.maxgrade) > 0;
          }).forEach(function (activity) {
            var key = "grade-" + activity.id;
            if (!(key in values)) return;
            var raw = String(values[key]).trim();
            if (!raw) return;
            var value = Number(raw);
            if (isNaN(value)) return;
            V.saveGrade(reportCourse.id, activity.id, student.id, value, "");
            saved += 1;
          });
        });
        toast(saved ? "Saved " + saved + " grade" + (saved === 1 ? "" : "s") + "." : "No scores to save.");
        render();
        break;
      }
      case "start-quiz": {
        var quiz = V.get("activities", form.dataset.id);
        var questions = V.find("quiz_questions", function (row) { return row.activityId === quiz.id; });
        var max = questions.reduce(function (total, question) { return total + Number(question.points || 0); }, 0);
        var attempts = V.find("quiz_attempts", function (row) { return row.activityId === quiz.id && row.userId === user.id; });
        var attempt = V.insert("quiz_attempts", {
          activityId: quiz.id, userId: user.id, attemptNumber: attempts.length + 1,
          startedAt: new Date().toISOString(), submittedAt: "", state: "inprogress", score: 0, maxscore: max, answers: "{}",
        });
        navigate("mod/quiz/" + quiz.id + "/attempt/" + attempt.id);
        break;
      }
      case "finish-quiz": {
        var current = V.get("quiz_attempts", form.dataset.id);
        var quizActivity = V.get("activities", current.activityId);
        var quizQuestions = V.find("quiz_questions", function (row) { return row.activityId === quizActivity.id; });
        var answers = {};
        var score = 0;
        var maxScore = 0;
        quizQuestions.forEach(function (question) {
          var points = Number(question.points) || 0;
          maxScore += points;
          var given = values["q-" + question.id];
          answers[question.id] = given === undefined ? "" : given;
          if (checkAnswer(question.type, V.parseJson(question.answer, ""), given)) score += points;
        });
        V.update("quiz_attempts", current.id, {
          submittedAt: new Date().toISOString(), state: "finished", score: score, maxscore: maxScore,
          answers: JSON.stringify(answers),
        });
        V.markComplete(user.id, quizActivity.id);
        V.log(user.id, "attempted-quiz", quizActivity.id, "Scored " + score + "/" + maxScore + " on " + quizActivity.name);
        toast("Quiz submitted: " + score + "/" + maxScore);
        navigate("mod/quiz/" + quizActivity.id + "/attempt/" + current.id);
        break;
      }
      case "add-discussion": {
        var forumActivity = V.get("activities", form.dataset.id);
        var discussion = V.insert("forum_discussions", {
          activityId: forumActivity.id, userId: user.id, subject: values.subject,
          message: values.message, pinned: 0, created: new Date().toISOString(), lastpost: new Date().toISOString(),
        });
        V.markComplete(user.id, forumActivity.id);
        V.log(user.id, "posted", forumActivity.id, "Started discussion: " + values.subject);
        navigate("mod/forum/" + forumActivity.id + "/" + discussion.id);
        break;
      }
      case "reply-post": {
        var discussionRow = V.get("forum_discussions", form.dataset.discussion);
        V.insert("forum_posts", {
          discussionId: discussionRow.id, userId: user.id, parentId: "", subject: "Re: " + discussionRow.subject,
          message: values.message, created: new Date().toISOString(),
        });
        V.update("forum_discussions", discussionRow.id, { lastpost: new Date().toISOString() });
        V.markComplete(user.id, form.dataset.activity);
        toast("Reply posted.");
        render();
        break;
      }
      case "send-message": {
        var recipientId = form.dataset.to || values.toId;
        if (!recipientId || recipientId === user.id) {
          toast("Choose a recipient.");
          break;
        }
        V.insert("messages", {
          fromId: user.id, toId: recipientId, subject: values.subject || "", body: values.body,
          created: new Date().toISOString(), readAt: "",
        });
        V.notify(recipientId, "New message from " + V.fullName(user), V.snippet(values.body, 120), "/messages/" + user.id);
        toast("Message sent.");
        navigate("messages/" + recipientId);
        break;
      }
      case "add-event": {
        V.insert("events", {
          courseId: values.courseId || "", activityId: "", name: values.name, description: values.description || "",
          timestart: V.fromInput(values.timestart), timeduration: Number(values.timeduration) || 0,
          type: values.courseId ? "course" : "site", userId: user.id,
        });
        toast("Event added.");
        render();
        break;
      }
      case "profile": {
        V.update("users", user.id, {
          firstname: values.firstname, lastname: values.lastname, email: values.email,
          phone: values.phone, city: values.city, department: values.department, description: values.description,
        });
        toast("Profile updated.");
        render();
        break;
      }
      case "password": {
        if (values.current !== user.password) {
          toast("Your current password is not correct.");
          break;
        }
        V.update("users", user.id, { password: values.next });
        toast("Password changed.");
        render();
        break;
      }
      case "admin-create-user": {
        if (V.one("users", function (row) { return row.username.toLowerCase() === String(values.username).toLowerCase(); })) {
          toast("That username is already taken.");
          break;
        }
        V.insert("users", {
          username: values.username, email: values.email || "", password: values.password || "mmsu2026",
          firstname: values.firstname, lastname: values.lastname, role: values.role, status: "active",
          idnumber: values.idnumber || "", department: values.department || "", phone: "", city: "",
          country: "Philippines", description: "", created: new Date().toISOString(), lastlogin: "",
        });
        V.log(user.id, "created-user", values.username, "Created user " + values.username);
        toast("User created.");
        render();
        break;
      }
      case "admin-role": {
        V.update("users", form.dataset.id, { role: values.role });
        toast("Role updated.");
        render();
        break;
      }
      case "admin-status": {
        V.update("users", form.dataset.id, { status: values.status });
        toast("Status updated.");
        render();
        break;
      }
      case "admin-reset": {
        if (!values.password) {
          toast("Enter a new password.");
          break;
        }
        V.update("users", form.dataset.id, { password: values.password });
        toast("Password reset.");
        render();
        break;
      }
      case "admin-create-course": {
        var key = String(values.shortname).toUpperCase().replace(/[^A-Z0-9]/g, "");
        var newCourse = V.insert("courses", {
          categoryId: values.categoryId, fullname: values.fullname, shortname: key,
          summary: values.summary || "", visible: 1, teacherId: values.teacherId,
          startdate: new Date().toISOString(), enddate: "",
          enrollmentKey: values.enrollmentKey || key, selfEnroll: 1, numsections: 0,
          color: "#104600", created: new Date().toISOString(),
        });
        V.insert("enrollments", {
          courseId: newCourse.id, userId: values.teacherId, role: "editingteacher", status: "active",
          enrolledAt: new Date().toISOString(), lastaccess: new Date().toISOString(),
        });
        V.insert("sections", { courseId: newCourse.id, sectionnum: 1, name: "General", summary: "", visible: 1 });
        V.log(user.id, "created-course", newCourse.id, "Created course " + values.shortname);
        toast("Course created.");
        render();
        break;
      }
      case "admin-create-category": {
        V.insert("categories", {
          name: values.name, idnumber: values.idnumber || "", description: values.description || "",
          sortorder: V.all("categories").length + 1,
        });
        toast("Category added.");
        render();
        break;
      }
      case "admin-settings": {
        V.all("settings").forEach(function (setting) {
          var key = "set-" + setting.id;
          if (key in values) V.update("settings", setting.id, { value: values[key] });
        });
        toast("Settings saved.");
        render();
        break;
      }
      default:
        break;
    }
  }

  function onClick(event) {
    var trigger = event.target.closest ? event.target.closest("[data-action]") : null;
    if (!trigger) return;
    var action = trigger.dataset.action;
    var id = trigger.dataset.id;
    var user = V.currentUser();

    switch (action) {
      case "logout":
        V.logout();
        navigate("login");
        break;
      case "cookies": {
        var dialog = document.getElementById("cookies-dialog");
        if (dialog && dialog.showModal) dialog.showModal();
        break;
      }
      case "close-cookies": {
        var open = document.getElementById("cookies-dialog");
        if (open) open.close();
        break;
      }
      case "unenrol-self": {
        var enrollment = V.enrollmentFor(id, user.id);
        if (!enrollment) break;
        if (!confirm("Unenrol from this course?")) break;
        V.remove("enrollments", enrollment.id);
        V.log(user.id, "unenrolled", id, "Unenrolled self");
        toast("You have been unenrolled.");
        navigate("courses");
        break;
      }
      case "unenrol-user": {
        var targetEnrolment = V.enrollmentFor(trigger.dataset.course, id);
        if (!targetEnrolment) break;
        if (!confirm("Unenrol this user?")) break;
        V.remove("enrollments", targetEnrolment.id);
        toast("User unenrolled.");
        render();
        break;
      }
      case "move-activity": {
        var activity = V.get("activities", id);
        var siblings = V.sectionActivities(activity.sectionId);
        var index = siblings.findIndex(function (row) { return row.id === activity.id; });
        var swap = siblings[index + Number(trigger.dataset.dir)];
        if (!swap) break;
        var order = Number(activity.sortorder || 0);
        V.update("activities", activity.id, { sortorder: Number(swap.sortorder || 0) });
        V.update("activities", swap.id, { sortorder: order });
        render();
        break;
      }
      case "toggle-activity": {
        var toggle = V.get("activities", id);
        V.update("activities", toggle.id, { visible: Number(toggle.visible) ? 0 : 1 });
        render();
        break;
      }
      case "delete-activity": {
        var doomed = V.get("activities", id);
        if (!confirm("Delete “" + doomed.name + "” and all of its submissions, attempts and posts?")) break;
        V.removeWhere("submissions", function (row) { return row.activityId === id; });
        V.removeWhere("grades", function (row) { return row.activityId === id; });
        V.removeWhere("quiz_attempts", function (row) { return row.activityId === id; });
        V.removeWhere("quiz_questions", function (row) { return row.activityId === id; });
        V.removeWhere("completion", function (row) { return row.activityId === id; });
        V.removeWhere("forum_posts", function (row) {
          var discussion = V.get("forum_discussions", row.discussionId);
          return discussion && discussion.activityId === id;
        });
        V.removeWhere("forum_discussions", function (row) { return row.activityId === id; });
        V.remove("activities", id);
        toast("Activity deleted.");
        render();
        break;
      }
      case "read-notification": {
        V.update("notifications", id, { readAt: new Date().toISOString() });
        render();
        break;
      }
      case "read-all-notifications": {
        V.unreadNotifications(user.id).forEach(function (row) {
          V.update("notifications", row.id, { readAt: new Date().toISOString() });
        });
        render();
        break;
      }
      case "reset-demo": {
        if (!confirm("Reset all demo data in this browser back to data/db.json?")) break;
        V.reset().then(function () {
          toast("Demo data restored.");
          navigate("login");
        });
        break;
      }
      case "admin-delete-user": {
        var victim = V.get("users", id);
        if (!victim) break;
        if (!confirm("Delete " + V.fullName(victim) + " and all of their data?")) break;
        V.removeWhere("enrollments", function (row) { return row.userId === id; });
        V.removeWhere("submissions", function (row) { return row.userId === id; });
        V.removeWhere("quiz_attempts", function (row) { return row.userId === id; });
        V.removeWhere("notifications", function (row) { return row.userId === id; });
        V.removeWhere("messages", function (row) { return row.fromId === id || row.toId === id; });
        V.removeWhere("grades", function (row) { return row.userId === id; });
        V.remove("users", id);
        toast("User deleted.");
        render();
        break;
      }
      case "admin-delete-course": {
        var course = V.get("courses", id);
        if (!course) break;
        if (!confirm("Delete " + course.fullname + " and everything in it?")) break;
        V.removeWhere("activities", function (row) { return row.courseId === id; });
        V.removeWhere("sections", function (row) { return row.courseId === id; });
        V.removeWhere("enrollments", function (row) { return row.courseId === id; });
        V.removeWhere("grades", function (row) { return row.courseId === id; });
        V.removeWhere("submissions", function (row) {
          var activity = V.get("activities", row.activityId);
          return activity && activity.courseId === id;
        });
        V.remove("courses", id);
        toast("Course deleted.");
        render();
        break;
      }
      case "clear-logs": {
        if (!confirm("Clear all log entries?")) break;
        V.removeWhere("logs", function () { return true; });
        toast("Logs cleared.");
        render();
        break;
      }
      default:
        break;
    }
  }

  /* ------------------------------------------------------------- quiz timer */

  function setupQuizTimer() {
    var clock = document.getElementById("quiz-clock");
    var form = document.querySelector('form[data-form="finish-quiz"]');
    if (!clock || !form) return;

    var attempt = V.get("quiz_attempts", form.dataset.id);
    if (!attempt) return;
    var activity = V.get("activities", attempt.activityId);
    var config = V.parseJson(activity.config, {});
    var limit = (Number(config.timeLimit) || 30) * 60000;
    var deadline = V.toDate(attempt.startedAt).getTime() + limit;

    function tick() {
      var left = deadline - Date.now();
      if (left <= 0) {
        clock.textContent = "0:00";
        var timer = clock.closest(".quiz-timer");
        if (timer) timer.classList.add("urgent");
        timers.forEach(clearInterval);
        timers = [];
        toast("Time is up — submitting your attempt.");
        if (form.requestSubmit) form.requestSubmit();
        else form.submit();
        return;
      }
      var minutes = Math.floor(left / 60000);
      var seconds = Math.floor((left % 60000) / 1000);
      clock.textContent = minutes + ":" + String(seconds).padStart(2, "0");
      var wrapper = clock.closest(".quiz-timer");
      if (wrapper) wrapper.classList.toggle("urgent", left < 60000);
    }

    tick();
    timers.push(setInterval(tick, 1000));
  }

  /* ------------------------------------------------------------------ boot */

  app.addEventListener("submit", onSubmit);
  app.addEventListener("click", onClick);

  window.addEventListener("hashchange", function () {
    var openDetails = document.querySelectorAll("details.menu[open], details[open]");
    Array.prototype.forEach.call(openDetails, function (details) {
      details.open = false;
    });
    render();
  });

  V.load()
    .then(function () {
      if (!location.hash) location.replace("#/login");
      render();
    })
    .catch(function (error) {
      app.innerHTML =
        '<div class="container" style="padding:3rem 1rem;max-width:640px"><h1>Could not load the site data</h1>' +
        '<p class="muted">' + h(error.message) + "</p>" +
        "<p>This site reads <code>data/db.json</code>, so it must be served over HTTP. " +
        "Open it from GitHub Pages, or run <code>python3 -m http.server</code> in this folder.</p></div>";
      console.error(error);
    });
})();
