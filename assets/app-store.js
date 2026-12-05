/* MMSU VLE — static data layer.
 *
 * Everything lives in docs/data/db.json. The file is loaded once, kept in
 * memory, and every change is written back to localStorage so the demo keeps
 * your submissions, forum posts and messages between reloads.
 *
 * There is no server here: authentication compares against the demo password
 * stored in the JSON, which is fine for a course demo but is NOT a security
 * boundary. Do not put real accounts or private data in this file.
 */
(function () {
  "use strict";

  var DB_KEY = "mmsu-vle:db:v1";
  var SESSION_KEY = "mmsu-vle:session:v1";
  var SESSION_HOURS = 8;

  var TABLES = [
    "users",
    "categories",
    "courses",
    "enrollments",
    "sections",
    "activities",
    "submissions",
    "quiz_questions",
    "quiz_attempts",
    "forum_discussions",
    "forum_posts",
    "grades",
    "events",
    "messages",
    "notifications",
    "completion",
    "logs",
    "settings",
  ];

  var db = null;
  var session = null;

  /* ------------------------------------------------------------------ data */

  async function load() {
    var saved = null;
    try {
      saved = localStorage.getItem(DB_KEY);
    } catch (error) {
      saved = null;
    }

    if (saved) {
      try {
        db = JSON.parse(saved);
      } catch (error) {
        db = null;
      }
    }

    if (!db) {
      var response = await fetch("data/db.json", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load data/db.json (" + response.status + ")");
      db = await response.json();
    }

    TABLES.forEach(function (table) {
      if (!Array.isArray(db[table])) db[table] = [];
    });

    restoreSession();
    return db;
  }

  function save() {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch (error) {
      console.warn("[vle] could not persist to localStorage:", error);
    }
  }

  async function reset() {
    try {
      localStorage.removeItem(DB_KEY);
      localStorage.removeItem(SESSION_KEY);
    } catch (error) {
      /* ignore */
    }
    var response = await fetch("data/db.json", { cache: "no-store" });
    db = await response.json();
    TABLES.forEach(function (table) {
      if (!Array.isArray(db[table])) db[table] = [];
    });
    session = null;
  }

  /* --------------------------------------------------------------- queries */

  function all(table) {
    return db[table] || [];
  }

  function find(table, predicate) {
    return all(table).filter(predicate);
  }

  function get(table, id) {
    return all(table).find(function (row) {
      return row.id === id;
    }) || null;
  }

  function one(table, predicate) {
    return all(table).find(predicate) || null;
  }

  function insert(table, row) {
    if (!row.id) row.id = nextId(table);
    db[table].push(row);
    save();
    return row;
  }

  function update(table, id, patch) {
    var row = get(table, id);
    if (!row) return null;
    Object.keys(patch).forEach(function (key) {
      row[key] = patch[key];
    });
    save();
    return row;
  }

  function remove(table, id) {
    var rows = db[table] || [];
    var index = rows.findIndex(function (row) {
      return row.id === id;
    });
    if (index >= 0) {
      rows.splice(index, 1);
      save();
      return true;
    }
    return false;
  }

  function removeWhere(table, predicate) {
    var rows = db[table] || [];
    db[table] = rows.filter(function (row) {
      return !predicate(row);
    });
    save();
  }

  function nextId(table) {
    var prefix = table.slice(0, 3);
    var stamp = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    return prefix + "-" + stamp;
  }

  /* ------------------------------------------------------------------ auth */

  function restoreSession() {
    session = null;
    var raw = null;
    try {
      raw = localStorage.getItem(SESSION_KEY);
    } catch (error) {
      raw = null;
    }
    if (!raw) return;
    try {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.exp > Date.now() && get("users", parsed.uid)) {
        session = parsed;
        var user = get("users", parsed.uid);
        user.lastlogin = new Date().toISOString();
      }
    } catch (error) {
      session = null;
    }
  }

  function login(username, password) {
    var key = String(username || "").trim().toLowerCase();
    var user = one("users", function (row) {
      return row.username.toLowerCase() === key || (row.email || "").toLowerCase() === key;
    });
    if (!user) return { error: "Invalid login, please try again." };
    if (user.status !== "active") return { error: "This account has been suspended." };
    if ((user.password || "") !== String(password || "")) {
      return { error: "Invalid login, please try again." };
    }

    user.lastlogin = new Date().toISOString();
    session = { uid: user.id, exp: Date.now() + SESSION_HOURS * 3600 * 1000 };
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch (error) {
      /* ignore */
    }
    save();
    log(user.id, "loggedin", user.id, "Logged in");
    return { user: user };
  }

  function logout() {
    if (session) log(session.uid, "loggedout", session.uid, "Logged out");
    session = null;
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch (error) {
      /* ignore */
    }
  }

  function currentUser() {
    return session ? get("users", session.uid) : null;
  }

  function isAdmin() {
    var user = currentUser();
    return Boolean(user && user.role === "admin");
  }

  function isTeacher() {
    var user = currentUser();
    return Boolean(user && (user.role === "teacher" || user.role === "admin"));
  }

  /* ---------------------------------------------------------------- access */

  function enrollmentFor(courseId, userId) {
    return one("enrollments", function (row) {
      return row.courseId === courseId && row.userId === userId;
    });
  }

  function courseAccess(course, user) {
    if (!course) return { course: null, enrollment: null, isAdmin: false, isTeacher: false, canManage: false, isEnrolled: false };
    var actor = user || currentUser();
    if (!actor) return { course: course, enrollment: null, isAdmin: false, isTeacher: false, canManage: false, isEnrolled: false };
    var enrollment = enrollmentFor(course.id, actor.id);
    var admin = actor.role === "admin";
    var teacher = !admin && (course.teacherId === actor.id || (enrollment && (enrollment.role === "editingteacher" || enrollment.role === "teacher")));
    return {
      course: course,
      enrollment: enrollment,
      isAdmin: admin,
      isTeacher: Boolean(teacher),
      canManage: Boolean(admin || teacher),
      isEnrolled: Boolean(enrollment) || admin || course.teacherId === actor.id,
    };
  }

  function canManage(course) {
    return courseAccess(course).canManage;
  }

  function myCourses(user) {
    var actor = user || currentUser();
    if (!actor) return [];
    if (actor.role === "admin") return all("courses").slice().sort(byCourseName);
    var ids = all("enrollments")
      .filter(function (row) {
        return row.userId === actor.id;
      })
      .map(function (row) {
        return row.courseId;
      });
    if (actor.role === "teacher") {
      all("courses").forEach(function (course) {
        if (course.teacherId === actor.id && ids.indexOf(course.id) < 0) ids.push(course.id);
      });
    }
    return all("courses")
      .filter(function (course) {
        return ids.indexOf(course.id) >= 0;
      })
      .sort(byCourseName);
  }

  function visibleCourses() {
    return all("courses")
      .filter(function (course) {
        return Number(course.visible) !== 0;
      })
      .sort(byCourseName);
  }

  function byCourseName(a, b) {
    return String(a.fullname || "").localeCompare(String(b.fullname || ""));
  }

  function courseSections(courseId, includeHidden) {
    return find("sections", function (row) {
      return row.courseId === courseId && (includeHidden || Number(row.visible) !== 0);
    }).sort(function (a, b) {
      return Number(a.sectionnum) - Number(b.sectionnum);
    });
  }

  function courseActivities(courseId, includeHidden) {
    return find("activities", function (row) {
      return row.courseId === courseId && row.type !== "manual" && (includeHidden || Number(row.visible) !== 0);
    }).sort(function (a, b) {
      return Number(a.sortorder || 0) - Number(b.sortorder || 0) || String(a.name).localeCompare(String(b.name));
    });
  }

  function sectionActivities(sectionId) {
    return find("activities", function (row) {
      return row.sectionId === sectionId && row.type !== "manual";
    }).sort(function (a, b) {
      return Number(a.sortorder || 0) - Number(b.sortorder || 0);
    });
  }

  function participants(courseId) {
    return find("enrollments", function (row) {
      return row.courseId === courseId;
    })
      .map(function (enrollment) {
        return { enrollment: enrollment, user: get("users", enrollment.userId) };
      })
      .filter(function (entry) {
        return Boolean(entry.user);
      })
      .sort(function (a, b) {
        return String(a.user.lastname).localeCompare(String(b.user.lastname));
      });
  }

  function students(courseId) {
    return participants(courseId)
      .filter(function (entry) {
        return entry.enrollment.role === "student" && entry.enrollment.status === "active";
      })
      .map(function (entry) {
        return entry.user;
      });
  }

  /** Every user who shares at least one course with this user (message contacts). */
  function participantsOfUser(userId) {
    var courseIds = all("enrollments")
      .filter(function (row) { return row.userId === userId; })
      .map(function (row) { return row.courseId; });
    var seen = {};
    var people = [];
    all("enrollments").forEach(function (row) {
      if (courseIds.indexOf(row.courseId) < 0 || seen[row.userId]) return;
      var person = get("users", row.userId);
      if (!person) return;
      seen[row.userId] = true;
      people.push(person);
    });
    return people;
  }

  /* -------------------------------------------------------------- progress */

  function completedIds(userId) {
    return find("completion", function (row) {
      return row.userId === userId && Number(row.completed) === 1;
    }).map(function (row) {
      return row.activityId;
    });
  }

  function progress(userId, courseId) {
    var activities = courseActivities(courseId).filter(function (activity) {
      return activity.completion && activity.completion !== "none";
    });
    var done = completedIds(userId);
    var count = activities.filter(function (activity) {
      return done.indexOf(activity.id) >= 0;
    }).length;
    return { done: count, total: activities.length, percent: activities.length ? Math.round((count / activities.length) * 100) : 0 };
  }

  function markComplete(userId, activityId) {
    var activity = get("activities", activityId);
    if (!activity || !activity.completion || activity.completion === "none") return;
    var existing = one("completion", function (row) {
      return row.userId === userId && row.activityId === activityId;
    });
    if (existing) {
      if (!Number(existing.completed)) update("completion", existing.id, { completed: 1, completedAt: new Date().toISOString() });
      return;
    }
    insert("completion", {
      activityId: activityId,
      userId: userId,
      completed: 1,
      completedAt: new Date().toISOString(),
    });
  }

  /* ------------------------------------------------------------- gradebook */

  function activitySubmission(activityId, userId) {
    return find("submissions", function (row) {
      return row.activityId === activityId && row.userId === userId;
    }).sort(function (a, b) {
      return Number(b.attemptNumber || 1) - Number(a.attemptNumber || 1);
    })[0] || null;
  }

  function activityGrade(activityId, userId) {
    return find("grades", function (row) {
      return row.activityId === activityId && row.userId === userId;
    }).sort(function (a, b) {
      return String(b.gradedAt).localeCompare(String(a.gradedAt));
    })[0] || null;
  }

  function latestAttempt(activityId, userId) {
    return find("quiz_attempts", function (row) {
      return row.activityId === activityId && row.userId === userId && row.state === "finished";
    }).sort(function (a, b) {
      return Number(b.attemptNumber || 1) - Number(a.attemptNumber || 1);
    })[0] || null;
  }

  /** One row per graded activity in a course for a single student. */
  function studentGradeItems(courseId, userId) {
    return find("activities", function (activity) {
      return activity.courseId === courseId && Number(activity.maxgrade) > 0 && activity.type !== "manual";
    })
      .sort(function (a, b) {
        return Number(a.sortorder || 0) - Number(b.sortorder || 0);
      })
      .map(function (activity) {
        var grade = activityGrade(activity.id, userId);
        var attempt = activity.type === "quiz" ? latestAttempt(activity.id, userId) : null;
        var earned = grade ? Number(grade.grade) : attempt ? Number(attempt.score) : null;
        var max = Number(activity.maxgrade) || (attempt ? Number(attempt.maxscore) : 0);
        return {
          activity: activity,
          grade: grade,
          attempt: attempt,
          earned: earned,
          max: max,
          percent: earned === null || !max ? null : Math.round((earned / max) * 100),
        };
      });
  }

  function courseTotals(courseId, userId) {
    var items = studentGradeItems(courseId, userId);
    var earned = 0;
    var possible = 0;
    items.forEach(function (item) {
      if (item.earned === null || !item.max) return;
      earned += item.earned;
      possible += item.max;
    });
    var percent = possible ? Math.round((earned / possible) * 100) : null;
    return { items: items, earned: earned, possible: possible, percent: percent, equivalent: percent === null ? null : gradeEquivalent(percent) };
  }

  /** MMSU / Philippine transmuted grade equivalent. */
  function gradeEquivalent(percent) {
    if (percent >= 97) return { code: "1.00", label: "Excellent", passed: true };
    if (percent >= 94) return { code: "1.25", label: "Excellent", passed: true };
    if (percent >= 91) return { code: "1.50", label: "Very Good", passed: true };
    if (percent >= 88) return { code: "1.75", label: "Very Good", passed: true };
    if (percent >= 85) return { code: "2.00", label: "Good", passed: true };
    if (percent >= 82) return { code: "2.25", label: "Good", passed: true };
    if (percent >= 79) return { code: "2.50", label: "Satisfactory", passed: true };
    if (percent >= 76) return { code: "2.75", label: "Fair", passed: true };
    if (percent >= 75) return { code: "3.00", label: "Passed", passed: true };
    return { code: "5.00", label: "Failed", passed: false };
  }

  function saveGrade(courseId, activityId, userId, value, feedback) {
    var activity = get("activities", activityId);
    if (!activity) return null;
    var existing = one("grades", function (row) {
      return row.activityId === activityId && row.userId === userId;
    });
    var actor = currentUser();
    var payload = {
      courseId: courseId,
      activityId: activityId,
      userId: userId,
      itemname: activity.name,
      grade: value,
      maxgrade: Number(activity.maxgrade) || 100,
      graderId: actor ? actor.id : "",
      gradedAt: new Date().toISOString(),
      feedback: feedback || "",
    };
    if (existing) {
      update("grades", existing.id, payload);
    } else {
      payload.id = nextId("grades");
      insert("grades", payload);
    }
    if (actor) log(actor.id, "graded", activityId, "Graded " + fullName(get("users", userId)) + ": " + value + "/" + payload.maxgrade);
    return payload;
  }

  /* ---------------------------------------------------------- notifications */

  function notify(userId, subject, body, link) {
    insert("notifications", {
      userId: userId,
      subject: subject,
      body: body,
      link: link || "",
      created: new Date().toISOString(),
      readAt: "",
    });
  }

  function unreadNotifications(userId) {
    return find("notifications", function (row) {
      return row.userId === userId && !row.readAt;
    });
  }

  function unreadMessages(userId) {
    return find("messages", function (row) {
      return row.toId === userId && !row.readAt;
    });
  }

  function log(userId, action, target, detail) {
    insert("logs", {
      userId: userId,
      action: action,
      target: target || "",
      detail: detail || "",
      created: new Date().toISOString(),
    });
  }

  /* --------------------------------------------------------------- settings */

  function settings() {
    var map = {};
    all("settings").forEach(function (row) {
      map[row.key] = row.value;
    });
    return map;
  }

  function siteName() {
    return settings().siteName || "MMSU Virtual Learning Environment";
  }

  function siteShortName() {
    return settings().siteShortName || "mVLE";
  }

  /* ------------------------------------------------------------ formatting */

  var TZ = "Asia/Manila";
  var dateFmt = new Intl.DateTimeFormat("en-PH", { timeZone: TZ, month: "short", day: "numeric", year: "numeric" });
  var dateTimeFmt = new Intl.DateTimeFormat("en-PH", {
    timeZone: TZ,
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  var timeFmt = new Intl.DateTimeFormat("en-PH", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true });
  var longDateFmt = new Intl.DateTimeFormat("en-PH", {
    timeZone: TZ,
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  function toDate(value) {
    if (!value) return null;
    var date = value instanceof Date ? value : new Date(value);
    return isNaN(date.getTime()) ? null : date;
  }

  function fmtDate(value) {
    var date = toDate(value);
    return date ? dateFmt.format(date) : "—";
  }

  function fmtDateTime(value) {
    var date = toDate(value);
    return date ? dateTimeFmt.format(date) : "—";
  }

  function fmtTime(value) {
    var date = toDate(value);
    return date ? timeFmt.format(date) : "—";
  }

  function fmtLongDate(value) {
    var date = toDate(value);
    return date ? longDateFmt.format(date) : "—";
  }

  function dateInputValue(value) {
    var date = toDate(value);
    if (!date) return "";
    return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  }

  function dateTimeInputValue(value) {
    var date = toDate(value);
    if (!date) return "";
    var time = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(date);
    return dateInputValue(date) + "T" + time;
  }

  /** Read a datetime-local value as Asia/Manila (+08:00) and return ISO. */
  function fromInput(value) {
    if (!value) return "";
    var raw = String(value).trim();
    if (!raw) return "";
    var iso = raw.length <= 10 ? raw + "T00:00:00+08:00" : raw + ":00+08:00";
    var date = new Date(iso);
    return isNaN(date.getTime()) ? "" : date.toISOString();
  }

  function timeAgo(value) {
    var date = toDate(value);
    if (!date) return "—";
    var seconds = Math.round((Date.now() - date.getTime()) / 1000);
    if (seconds < 60) return "just now";
    var minutes = Math.round(seconds / 60);
    if (minutes < 60) return minutes + " min" + (minutes === 1 ? "" : "s") + " ago";
    var hours = Math.round(minutes / 60);
    if (hours < 24) return hours + " hour" + (hours === 1 ? "" : "s") + " ago";
    var days = Math.round(hours / 24);
    if (days < 7) return days + " day" + (days === 1 ? "" : "s") + " ago";
    return fmtDate(date);
  }

  function isOverdue(value) {
    var date = toDate(value);
    return Boolean(date && date.getTime() < Date.now());
  }

  function dueInDays(value) {
    var date = toDate(value);
    if (!date) return null;
    return Math.ceil((date.getTime() - Date.now()) / 86400000);
  }

  function pct(part, total) {
    if (!total) return 0;
    return Math.round((part / total) * 100);
  }

  function placeholder(value, fallback) {
    return value === null || value === undefined || value === "" ? fallback : value;
  }

  /* ---------------------------------------------------------------- helpers */

  function esc(value) {
    return String(value === null || value === undefined ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function nl2br(value) {
    return esc(value).replace(/\n/g, "<br />");
  }

  function initials(user) {
    if (!user) return "?";
    var first = String(user.firstname || "").trim().charAt(0);
    var last = String(user.lastname || "").trim().charAt(0);
    return (first + last).toUpperCase() || "?";
  }

  function fullName(user) {
    if (!user) return "Unknown user";
    return (String(user.firstname || "") + " " + String(user.lastname || "")).trim() || "Unknown user";
  }

  function parseJson(value, fallback) {
    if (value === null || value === undefined || value === "") return fallback;
    if (typeof value === "object") return value;
    try {
      return JSON.parse(value);
    } catch (error) {
      return fallback;
    }
  }

  function snippet(text, length) {
    var clean = String(text || "").replace(/\s+/g, " ").trim();
    var limit = length || 140;
    if (clean.length <= limit) return clean;
    return clean.slice(0, limit - 1) + "…";
  }

  function roleLabel(role) {
    return (
      {
        student: "Student",
        teacher: "Teacher",
        editingteacher: "Editing teacher",
        admin: "Site administrator",
        manager: "Manager",
      }[role] || role
    );
  }

  function activityTypeLabel(type) {
    return (
      {
        assign: "Assignment",
        quiz: "Quiz",
        forum: "Forum",
        page: "Page",
        url: "URL",
        label: "Label",
      }[type] || type
    );
  }

  function countLabel(count, singular, plural) {
    return count + " " + (count === 1 ? singular : plural || singular + "s");
  }

  window.VLE = {
    TABLES: TABLES,
    load: load,
    save: save,
    reset: reset,
    all: all,
    find: find,
    get: get,
    one: one,
    insert: insert,
    update: update,
    remove: remove,
    removeWhere: removeWhere,
    nextId: nextId,
    login: login,
    logout: logout,
    currentUser: currentUser,
    isAdmin: isAdmin,
    isTeacher: isTeacher,
    enrollmentFor: enrollmentFor,
    courseAccess: courseAccess,
    canManage: canManage,
    myCourses: myCourses,
    visibleCourses: visibleCourses,
    courseSections: courseSections,
    courseActivities: courseActivities,
    sectionActivities: sectionActivities,
    participants: participants,
    students: students,
    participantsOfUser: participantsOfUser,
    completedIds: completedIds,
    progress: progress,
    markComplete: markComplete,
    activitySubmission: activitySubmission,
    activityGrade: activityGrade,
    latestAttempt: latestAttempt,
    studentGradeItems: studentGradeItems,
    courseTotals: courseTotals,
    gradeEquivalent: gradeEquivalent,
    saveGrade: saveGrade,
    notify: notify,
    unreadNotifications: unreadNotifications,
    unreadMessages: unreadMessages,
    log: log,
    settings: settings,
    siteName: siteName,
    siteShortName: siteShortName,
    toDate: toDate,
    fmtDate: fmtDate,
    fmtDateTime: fmtDateTime,
    fmtTime: fmtTime,
    fmtLongDate: fmtLongDate,
    dateInputValue: dateInputValue,
    dateTimeInputValue: dateTimeInputValue,
    fromInput: fromInput,
    timeAgo: timeAgo,
    isOverdue: isOverdue,
    dueInDays: dueInDays,
    pct: pct,
    placeholder: placeholder,
    esc: esc,
    nl2br: nl2br,
    initials: initials,
    fullName: fullName,
    parseJson: parseJson,
    snippet: snippet,
    roleLabel: roleLabel,
    activityTypeLabel: activityTypeLabel,
    countLabel: countLabel,
  };
})();
