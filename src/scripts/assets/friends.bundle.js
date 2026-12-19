// 朋友圈脚本合并（构建产物：public/assets/friends.bundle.js，源码在 src/scripts/assets/，esbuild 编译，勿手改产物）
// 由 friend-authors / friends-group / friends-load-more 合并，
// 各 IIFE 守卫独立保留；空列表页由 friends.astro th:if 整体不加载

(function () {
  function init() {
    document.querySelectorAll(".friend-author").forEach(function (a) {
      if (a.dataset.friendBound) return;
      a.dataset.friendBound = "true";
      var postLink = a.getAttribute("data-site");
      if (!postLink) return;
      try {
        var u = new URL(postLink);
        a.href = u.origin + "/";
      } catch (e) {}
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

(function () {
  function init() {
    try {
      var timeline = document.getElementById("friends-timeline");
      if (!timeline) return;

      var rows = Array.from(timeline.querySelectorAll(".friends-timeline-row"));
      if (rows.length <= 1) return;

      var groups = new Map();
      rows.forEach(function (row) {
        var author = row.getAttribute("data-group-author") || "";
        var date = row.getAttribute("data-group-date") || "";
        var key = date + "|" + author;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(row);
      });

      groups.forEach(function (groupRows) {
        if (groupRows.length <= 1) return;

        var firstRow = groupRows[0];
        var firstBody = firstRow.querySelector(
          ".friends-card .friends-card-body",
        );
        if (!firstBody) return;

        var firstCard = firstRow.querySelector(".friends-card");
        if (firstCard) firstCard.classList.add("friends-card-grouped");

        for (var i = 1; i < groupRows.length; i++) {
          var row = groupRows[i];
          var body = row.querySelector(".friends-card .friends-card-body");
          if (!body) continue;

          var timeEl = row.querySelector(".friends-item-time time");

          var sep = document.createElement("div");
          sep.className = "friends-article-separator";

          var article = document.createElement("div");
          article.className = "friends-article-item";

          if (timeEl) {
            var timeDiv = document.createElement("div");
            timeDiv.className = "friends-article-time";
            timeDiv.appendChild(timeEl.cloneNode(true));
            article.appendChild(timeDiv);
          }

          var titleEl = body.querySelector(".friends-item-title");
          if (titleEl) article.appendChild(titleEl.cloneNode(true));

          var summaryEl = body.querySelector(".friends-item-summary");
          if (summaryEl) article.appendChild(summaryEl.cloneNode(true));

          firstBody.appendChild(sep);
          firstBody.appendChild(article);

          var srcGroup = row.closest(".friends-timeline-group");
          row.remove();
          if (srcGroup && !srcGroup.querySelector(".friends-timeline-row")) {
            srcGroup.remove();
          }
        }
      });
    } catch (e) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

(function () {
  function updateDisplay(timeline, groups, current) {
    var btn = document.getElementById("friends-load-more");
    var prev = parseInt(timeline.dataset.friendsLoaded) || 0;

    if (prev > 0 && current > prev) {
      groups.forEach(function (g, i) {
        if (i < prev || i >= current) return;
        var card = g.querySelector(".friends-card");
        if (card) card.style.animationDelay = "0ms";
      });
    }

    groups.forEach(function (g, i) {
      g.style.display = i < current ? "" : "none";
    });
    timeline.dataset.friendsLoaded = current;
    if (btn) {
      btn.style.display = current < groups.length ? "flex" : "none";
    }
  }

  function setup() {
    try {
      var timeline = document.getElementById("friends-timeline");
      var btn = document.getElementById("friends-load-more");
      if (!timeline || !btn) return;

      var batchSize = parseInt(timeline.getAttribute("data-batch-size")) || 30;

      var allGroups = Array.prototype.slice
        .call(timeline.querySelectorAll(".friends-timeline-group"))
        .filter(function (g) {
          return !!g.querySelector(".friends-timeline-row");
        });

      var current = parseInt(timeline.dataset.friendsLoaded) || batchSize;
      if (current > allGroups.length) current = allGroups.length;
      if (!timeline.dataset.friendsLoaded) {
        current = Math.min(batchSize, allGroups.length);
      }

      updateDisplay(timeline, allGroups, current);

      if (!btn.dataset.friendsBound) {
        btn.dataset.friendsBound = "true";
        btn.addEventListener("click", function () {
          var c = parseInt(timeline.dataset.friendsLoaded) || batchSize;
          c += batchSize;
          if (c > allGroups.length) c = allGroups.length;
          updateDisplay(timeline, allGroups, c);
        });
      }
    } catch (e) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setup);
  } else {
    setup();
  }
})();
