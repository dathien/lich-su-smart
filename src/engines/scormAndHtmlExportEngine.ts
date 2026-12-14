import JSZip from 'jszip';
import type { HistoricalMapStory, LessonData, Scene3DConfig, TimelineEvent } from '../types/history';
import { normalizeVietnameseText } from '../utils/vietnameseText';

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function escapeHtml(text: string): string {
  return normalizeVietnameseText(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugifyFilename(input: string): string {
  return normalizeVietnameseText(input)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 64) || 'ban-do-lich-su';
}

function buildScormRuntimeJs(version: '1.2' | '2004'): string {
  return `// HISTORY SMART 3D – SCORM ${version} Runtime Bridge
(function () {
  var VERSION = '${version}';
  var api = null;
  var initialized = false;
  var startTime = Date.now();

  function findAPI(win) {
    var tries = 0;
    while (win && tries < 12) {
      if (VERSION === '2004' && win.API_1484_11) return win.API_1484_11;
      if (VERSION === '1.2' && win.API) return win.API;
      if (win.parent && win.parent !== win) win = win.parent;
      else break;
      tries++;
    }
    return null;
  }

  function formatDuration(ms) {
    var totalSec = Math.max(1, Math.floor(ms / 1000));
    var h = Math.floor(totalSec / 3600);
    var m = Math.floor((totalSec % 3600) / 60);
    var s = totalSec % 60;
    if (VERSION === '2004') {
      return 'PT' + h + 'H' + m + 'M' + s + 'S';
    }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    return pad(h) + ':' + pad(m) + ':' + pad(s);
  }

  window.HS3DScorm = {
    init: function () {
      try {
        api = findAPI(window) || (window.opener ? findAPI(window.opener) : null);
        if (!api) return false;
        var res = VERSION === '2004' ? api.Initialize('') : api.LMSInitialize('');
        initialized = res === 'true' || res === true;
        return initialized;
      } catch (e) {
        return false;
      }
    },
    getSuspendData: function () {
      if (!api || !initialized) return null;
      try {
        var raw = VERSION === '2004' ? api.GetValue('cmi.suspend_data') : api.LMSGetValue('cmi.suspend_data');
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },
    reportProgress: function (payload) {
      if (!api || !initialized) return;
      try {
        var scoreRaw = Math.round(payload.scorePercent || 0);
        var progress = Math.min(1, Math.max(0, (payload.progressPercent || 0) / 100));
        var completed = !!payload.completed;
        var suspendStr = JSON.stringify({
          stageIndex: payload.stageIndex || 0,
          explored: payload.explored || [],
          tasks: payload.tasks || [],
          scorePercent: scoreRaw
        }).slice(0, 3800);

        if (VERSION === '2004') {
          api.SetValue('cmi.score.min', '0');
          api.SetValue('cmi.score.max', '100');
          api.SetValue('cmi.score.raw', String(scoreRaw));
          api.SetValue('cmi.score.scaled', (scoreRaw / 100).toFixed(2));
          api.SetValue('cmi.progress_measure', progress.toFixed(2));
          api.SetValue('cmi.completion_status', completed ? 'completed' : 'incomplete');
          api.SetValue('cmi.success_status', completed && scoreRaw >= 50 ? 'passed' : 'unknown');
          api.SetValue('cmi.session_time', formatDuration(Date.now() - startTime));
          api.SetValue('cmi.suspend_data', suspendStr);
          api.Commit('');
        } else {
          api.LMSSetValue('cmi.core.score.min', '0');
          api.LMSSetValue('cmi.core.score.max', '100');
          api.LMSSetValue('cmi.core.score.raw', String(scoreRaw));
          api.LMSSetValue('cmi.core.lesson_status', completed ? 'completed' : 'incomplete');
          api.LMSSetValue('cmi.core.session_time', formatDuration(Date.now() - startTime));
          api.LMSSetValue('cmi.suspend_data', suspendStr);
          api.LMSCommit('');
        }
      } catch (e) {}
    },
    finish: function () {
      if (!api || !initialized) return;
      try {
        if (VERSION === '2004') {
          api.SetValue('cmi.session_time', formatDuration(Date.now() - startTime));
          api.Commit('');
          api.Terminate('');
        } else {
          api.LMSSetValue('cmi.core.session_time', formatDuration(Date.now() - startTime));
          api.LMSCommit('');
          api.LMSFinish('');
        }
        initialized = false;
      } catch (e) {}
    }
  };
})();
`;
}

function buildScormManifestXml(story: HistoricalMapStory, version: '1.2' | '2004'): string {
  const safeId = slugifyFilename(story.id);
  const safeTitle = escapeHtml(story.title);
  if (version === '2004') {
    return `<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="HS3D-${safeId}-2004" version="1.0"
  xmlns="http://www.imsglobal.org/xsd/imscp_v1p1"
  xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_v1p3"
  xmlns:adlseq="http://www.adlnet.org/xsd/adlseq_v1p3"
  xmlns:imsss="http://www.imsglobal.org/xsd/imsss">
  <metadata>
    <schema>ADL SCORM</schema>
    <schemaversion>2004 4th Edition</schemaversion>
  </metadata>
  <organizations default="ORG-${safeId}">
    <organization identifier="ORG-${safeId}">
      <title>${safeTitle}</title>
      <item identifier="ITEM-${safeId}" identifierref="RES-${safeId}">
        <title>${safeTitle}</title>
        <imsss:sequencing>
          <imsss:deliveryControls completionSetByContent="true" objectiveSetByContent="true"/>
        </imsss:sequencing>
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="RES-${safeId}" type="webcontent" adlcp:scormType="sco" href="index.html">
      <file href="index.html"/>
      <file href="scorm-runtime.js"/>
    </resource>
  </resources>
</manifest>
`;
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="HS3D-${safeId}-12" version="1.0"
  xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2"
  xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2">
  <metadata>
    <schema>ADL SCORM</schema>
    <schemaversion>1.2</schemaversion>
  </metadata>
  <organizations default="ORG-${safeId}">
    <organization identifier="ORG-${safeId}">
      <title>${safeTitle}</title>
      <item identifier="ITEM-${safeId}" identifierref="RES-${safeId}">
        <title>${safeTitle}</title>
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="RES-${safeId}" type="webcontent" adlcp:scormtype="sco" href="index.html">
      <file href="index.html"/>
      <file href="scorm-runtime.js"/>
    </resource>
  </resources>
</manifest>
`;
}

/**
 * Generates a fully self-contained, offline interactive HTML learning package
 * with working map projection, clickable landmarks, animated timeline playback,
 * speed control, legend, historical details, primary source quote, and interactive tasks.
 */
export function buildInteractiveMapHtmlDocument(
  story: HistoricalMapStory,
  options?: { includeScormRuntimeScript?: boolean },
): string {
  const payloadJson = JSON.stringify(story).replace(/<\/script>/gi, '<\\/script>');
  const scormScriptTag = options?.includeScormRuntimeScript
    ? '<script src="scorm-runtime.js"></script>'
    : '';

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(story.title)} – HISTORY SMART 3D</title>
  <style>
    :root {
      --navy: #15294B;
      --gold: #A67C37;
      --paper: #FAF8F4;
      --ink: #1E293B;
      --crimson: #B83227;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Be Vietnam Pro", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      background: var(--paper);
      color: var(--ink);
      font-size: 16px;
      line-height: 1.6;
    }
    .app { max-width: 1320px; margin: 0 auto; padding: 16px; display: flex; flex-direction: column; gap: 14px; }
    .topbar {
      background: #fff; border: 1px solid #e7e5e4; border-radius: 16px; padding: 14px 18px;
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px;
    }
    .eyebrow { font-size: 12px; font-weight: 700; text-transform: uppercase; color: var(--gold); margin: 0; }
    h1 { font-size: 22px; color: var(--navy); margin: 2px 0 0; }
    .stage-badge { background: var(--navy); color: #fff; padding: 8px 14px; border-radius: 10px; font-weight: 700; font-size: 15px; }
    .workspace { display: grid; grid-template-columns: minmax(0, 1.75fr) minmax(300px, 1fr); gap: 14px; }
    @media (max-width: 960px) { .workspace { grid-template-columns: 1fr; } }
    .card { background: #fff; border: 1px solid #e7e5e4; border-radius: 16px; padding: 16px; }
    .map-wrap {
      position: relative; aspect-ratio: 16/9; background: #d5e8f4;
      border-radius: 14px; overflow: hidden; border: 1px solid #cbd5e1;
    }
    svg#mapSvg { width: 100%; height: 100%; display: block; }
    .legend-box {
      position: absolute; left: 12px; top: 12px; background: rgba(255,255,255,0.95);
      border: 1px solid #d6d3d1; border-radius: 12px; padding: 10px 12px; max-width: 250px; font-size: 13.5px;
    }
    .controls {
      background: #fff; border: 1px solid #e7e5e4; border-radius: 16px; padding: 14px 18px;
      display: flex; flex-direction: column; gap: 12px;
    }
    .btn-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    button {
      font-family: inherit; font-size: 15px; font-weight: 600; min-height: 44px; padding: 8px 14px;
      border-radius: 10px; border: 1px solid #cbd5e1; background: #faf8f4; color: var(--navy); cursor: pointer;
    }
    button.primary { background: var(--navy); color: #fff; border-color: var(--navy); }
    button.active { background: var(--gold); color: #fff; border-color: var(--gold); }
    button:hover { opacity: 0.92; }
    .stage-chips { display: flex; flex-wrap: wrap; gap: 8px; }
    .tabs { display: flex; gap: 8px; margin-bottom: 12px; }
    .tabs button { flex: 1; font-size: 14.5px; }
    .quote { background: #faf8f4; border-left: 4px solid var(--gold); padding: 10px 12px; border-radius: 8px; font-style: italic; font-size: 15px; }
    .task-item { border: 1px solid #e7e5e4; border-radius: 12px; padding: 10px 12px; margin-bottom: 10px; }
    .task-item.done { border-color: #16a34a; background: #f0fdf4; }
    .progress-bar { height: 10px; background: #e2e8f0; border-radius: 99px; overflow: hidden; }
    .progress-fill { height: 100%; background: var(--navy); transition: width 0.25s ease; }
    footer { text-align: center; font-size: 14px; color: #64748b; padding: 8px 0 18px; }
  </style>
  ${scormScriptTag}
</head>
<body>
  <div class="app">
    <header class="topbar">
      <div>
        <p class="eyebrow">HISTORY SMART 3D · Lớp ${story.grade} · ${escapeHtml(story.lessonTitle)}</p>
        <h1>${escapeHtml(story.title)}</h1>
      </div>
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <span id="stageBadge" class="stage-badge"></span>
        <span id="progressBadge" style="font-weight:700;color:#15294B;font-size:15px;">Tiến độ: 0%</span>
      </div>
    </header>

    <div class="workspace">
      <div class="card" style="padding:12px;">
        <div class="map-wrap">
          <svg id="mapSvg" viewBox="0 0 960 540" aria-label="Bản đồ lịch sử tương tác"></svg>
          <div id="legendBox" class="legend-box"></div>
        </div>
        <div id="captionBar" style="margin-top:10px;padding:10px 14px;border-radius:12px;background:#15294B;color:#fff;font-size:15px;"></div>
      </div>

      <aside class="card" style="max-height:660px;overflow:auto;">
        <div class="tabs">
          <button id="tabInfo" class="primary" type="button">Diễn biến & Địa danh</button>
          <button id="tabTasks" type="button">Nhiệm vụ học tập</button>
        </div>
        <div id="panelInfo"></div>
        <div id="panelTasks" style="display:none;"></div>
      </aside>
    </div>

    <section class="controls">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <strong style="color:#15294B;">Dòng thời gian diễn biến sự kiện</strong>
        <div class="progress-bar" style="width:220px;"><div id="progressFill" class="progress-fill" style="width:0%"></div></div>
      </div>
      <input id="stageSlider" type="range" min="0" value="0" style="width:100%;accent-color:#15294B;" />
      <div id="stageChips" class="stage-chips"></div>
      <div class="btn-row">
        <button id="btnPrev" type="button">← Giai đoạn trước</button>
        <button id="btnPlay" class="primary" type="button">▶ Phát diễn biến</button>
        <button id="btnReplay" type="button">↺ Phát lại</button>
        <button id="btnNext" type="button">Giai đoạn tiếp theo →</button>
        <button id="btnSpeed" type="button">Tốc độ: 1×</button>
        <button id="btnLabels" type="button">Ẩn nhãn</button>
        <button id="btnVoice" type="button">🔊 Thuyết minh</button>
      </div>
    </section>

    <footer>Copyright © 2026 – Phát triển bởi Thầy Hồ Nguyễn Đa Thiện · Học liệu tương tác HISTORY SMART 3D</footer>
  </div>

  <script>
    (function () {
      var STORY = ${payloadJson};
      var SPEEDS = [0.5, 1, 1.5, 2];
      var speedIdx = 1;
      var stageIdx = 0;
      var selectedLandmarkId = STORY.landmarks[0] ? STORY.landmarks[0].id : null;
      var showLabels = true;
      var playing = false;
      var timer = null;
      var explored = new Set();
      var completedStages = new Set();
      var completedTasks = new Set();

      if (window.HS3DScorm) {
        window.HS3DScorm.init();
        var saved = window.HS3DScorm.getSuspendData();
        if (saved) {
          stageIdx = Math.min(STORY.stages.length - 1, saved.stageIndex || 0);
          (saved.explored || []).forEach(function (id) { explored.add(id); });
          (saved.tasks || []).forEach(function (id) { completedTasks.add(id); });
        }
      }

      // Compute clean bounding projection for offline standalone SVG
      var allCoords = STORY.landmarks.map(function (l) { return l.coordinates; });
      if (STORY.showVietnamIslands) {
        allCoords.push([102, 8.5], [115.5, 23.2]);
      }
      var lngs = allCoords.map(function (c) { return c[0]; });
      var lats = allCoords.map(function (c) { return c[1]; });
      var minLng = Math.min.apply(null, lngs) - 6;
      var maxLng = Math.max.apply(null, lngs) + 6;
      var minLat = Math.min.apply(null, lats) - 4;
      var maxLat = Math.max.apply(null, lats) + 4;
      var spanLng = Math.max(8, maxLng - minLng);
      var spanLat = Math.max(6, maxLat - minLat);

      function project(coord) {
        var x = 80 + ((coord[0] - minLng) / spanLng) * 800;
        var y = 480 - ((coord[1] - minLat) / spanLat) * 420;
        return [x, y];
      }

      function computeProgress() {
        var lr = STORY.landmarks.length ? explored.size / STORY.landmarks.length : 1;
        var sr = STORY.stages.length ? completedStages.size / STORY.stages.length : 1;
        var tr = STORY.tasks.length ? completedTasks.size / STORY.tasks.length : 1;
        var pct = Math.min(100, Math.round(lr * 35 + sr * 35 + tr * 30));
        var done = sr >= 0.75 && lr >= 0.6 && pct >= 75;
        document.getElementById('progressBadge').textContent = 'Tiến độ: ' + pct + '%';
        document.getElementById('progressFill').style.width = pct + '%';
        if (window.HS3DScorm) {
          window.HS3DScorm.reportProgress({
            stageIndex: stageIdx,
            explored: Array.from(explored),
            tasks: Array.from(completedTasks),
            progressPercent: pct,
            scorePercent: pct,
            completed: done
          });
        }
      }

      function speakText(txt) {
        if (!('speechSynthesis' in window)) return;
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(txt);
        u.lang = 'vi-VN';
        u.rate = SPEEDS[speedIdx];
        window.speechSynthesis.speak(u);
      }

      function renderMap() {
        var stage = STORY.stages[stageIdx] || STORY.stages[0];
        completedStages.add(stage.id);
        var svg = document.getElementById('mapSvg');
        var visibleSet = new Set(stage.visibleLandmarkIds || []);
        var routeSet = new Set(stage.activeRouteIds || []);
        var zoneSet = new Set(stage.activeZoneIds || []);

        var html = '<rect width="960" height="540" fill="#d4e7f4"/>';
        for (var i = 1; i <= 4; i++) {
          html += '<line x1="0" y1="' + (i * 108) + '" x2="960" y2="' + (i * 108) + '" stroke="#a5c4d8" stroke-dasharray="4 5" stroke-width="0.9"/>';
          html += '<line x1="' + (i * 192) + '" y1="0" x2="' + (i * 192) + '" y2="540" stroke="#a5c4d8" stroke-dasharray="4 5" stroke-width="0.9"/>';
        }
        if (STORY.customBackgroundImage) {
          html += '<image href="' + STORY.customBackgroundImage + '" x="0" y="0" width="960" height="540" preserveAspectRatio="xMidYMid slice" opacity="0.88"/>';
        }

        // Zones
        (STORY.zones || []).forEach(function (z) {
          if (!zoneSet.has(z.id)) return;
          var p = project(z.center);
          html += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="88" fill="' + z.color + '" fill-opacity="0.16" stroke="' + z.color + '" stroke-dasharray="6 4" stroke-width="1.8"/>';
        });

        // Routes
        (STORY.routes || []).forEach(function (r) {
          if (!routeSet.has(r.id)) return;
          var p1 = project(r.from);
          var p2 = project(r.to);
          var pv = r.via ? project(r.via) : [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2 - 36];
          var d = 'M ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' Q ' + pv[0].toFixed(1) + ' ' + pv[1].toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
          html += '<path d="' + d + '" fill="none" stroke="' + r.color + '" stroke-width="3.5" ' + (r.dashed ? 'stroke-dasharray="8 5"' : '') + ' stroke-linecap="round"/>';
        });

        // Hoàng Sa & Trường Sa
        if (STORY.showVietnamIslands) {
          var hs = project([112.0, 16.5]);
          var ts = project([114.2, 9.8]);
          html += '<g transform="translate(' + hs[0].toFixed(1) + ',' + hs[1].toFixed(1) + ')"><circle r="6" fill="#C0392B" stroke="#fff" stroke-width="2"/><text x="12" y="5" font-size="14" font-weight="700" fill="#8e2318">Quần đảo Hoàng Sa (VN)</text></g>';
          html += '<g transform="translate(' + ts[0].toFixed(1) + ',' + ts[1].toFixed(1) + ')"><circle r="6" fill="#C0392B" stroke="#fff" stroke-width="2"/><text x="12" y="5" font-size="14" font-weight="700" fill="#8e2318">Quần đảo Trường Sa (VN)</text></g>';
        }

        // Landmarks
        STORY.landmarks.forEach(function (lm) {
          if (visibleSet.size && !visibleSet.has(lm.id)) return;
          var p = project(lm.coordinates);
          var isSel = lm.id === selectedLandmarkId;
          var fill = isSel ? '#15294B' : '#B83227';
          html += '<g data-lm="' + lm.id + '" style="cursor:pointer" transform="translate(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ')">';
          if (isSel) html += '<circle r="21" fill="' + fill + '" fill-opacity="0.22" stroke="' + fill + '" stroke-width="1.6"/>';
          html += '<circle r="13" fill="' + fill + '" stroke="#fff" stroke-width="2.5"/>';
          html += '<text text-anchor="middle" y="5" font-size="13" font-weight="800" fill="#fff">' + lm.codeNumber + '</text>';
          if (showLabels) {
            var lbl = lm.codeNumber + '. ' + lm.name;
            if (lbl.length > 32) lbl = lbl.slice(0, 30) + '…';
            var w = Math.max(150, lbl.length * 8.2 + 20);
            html += '<rect x="' + (-w / 2) + '" y="-46" width="' + w + '" height="28" rx="7" fill="' + (isSel ? '#15294B' : 'rgba(255,255,255,0.96)') + '" stroke="' + (isSel ? '#A67C37' : '#cbd5e1') + '"/>';
            html += '<text text-anchor="middle" y="-27" font-size="14.5" font-weight="700" fill="' + (isSel ? '#fff' : '#15294B') + '">' + lbl + '</text>';
          }
          html += '</g>';
        });

        svg.innerHTML = html;
        Array.prototype.forEach.call(svg.querySelectorAll('[data-lm]'), function (el) {
          el.addEventListener('click', function () {
            var id = el.getAttribute('data-lm');
            selectedLandmarkId = id;
            explored.add(id);
            (STORY.tasks || []).forEach(function (t) {
              if (t.targetLandmarkId === id) completedTasks.add(t.id);
            });
            renderAll();
          });
        });

        // Legend
        var lHtml = '<strong style="color:#15294B;font-size:12.5px;text-transform:uppercase;">Chú giải</strong>';
        (STORY.legend || []).forEach(function (it) {
          lHtml += '<div style="display:flex;align-items:center;gap:8px;margin-top:4px;"><span style="width:12px;height:12px;border-radius:99px;background:' + it.color + ';display:inline-block;flex-shrink:0;"></span><span>' + it.label + '</span></div>';
        });
        document.getElementById('legendBox').innerHTML = lHtml;
        document.getElementById('stageBadge').textContent = stage.yearLabel;
        document.getElementById('captionBar').innerHTML = '<strong>' + stage.title + ':</strong> ' + stage.narrationText;
      }

      function renderPanels() {
        var stage = STORY.stages[stageIdx] || STORY.stages[0];
        var lm = STORY.landmarks.find(function (l) { return l.id === selectedLandmarkId; }) || STORY.landmarks[0];
        var info = '<p style="font-size:13px;font-weight:700;color:#A67C37;margin:0;">GIAI ĐOẠN HIỆN TẠI</p>'
          + '<h2 style="font-size:18px;color:#15294B;margin:4px 0 8px;">' + stage.title + '</h2>'
          + '<p style="margin:0 0 10px;">' + stage.summary + '</p>'
          + '<div style="background:#FAF8F4;border:1px solid #e7e5e4;border-radius:10px;padding:10px;margin-bottom:12px;"><strong>Điểm nhấn kiến thức:</strong> ' + stage.keyTakeaway + '</div>';

        if (lm) {
          info += '<div style="border-top:1px solid #e7e5e4;padding-top:12px;margin-top:12px;">'
            + '<p style="font-size:13px;font-weight:700;color:#B83227;margin:0;">ĐỊA DANH ĐANG CHỌN · ' + lm.yearLabel + '</p>'
            + '<h3 style="font-size:17px;color:#15294B;margin:4px 0 6px;">' + lm.codeNumber + '. ' + lm.name + '</h3>'
            + '<p style="margin:0 0 8px;">' + lm.detail + '</p>'
            + (lm.significanceNote ? '<p style="margin:0 0 8px;"><strong>Ý nghĩa:</strong> ' + lm.significanceNote + '</p>' : '')
            + '</div>';
        }

        info += '<div style="border-top:1px solid #e7e5e4;padding-top:12px;margin-top:12px;">'
          + '<p style="margin:0 0 6px;"><strong>Bối cảnh:</strong> ' + STORY.context + '</p>'
          + '<p style="margin:0 0 6px;"><strong>Kết quả:</strong> ' + STORY.result + '</p>'
          + '<p style="margin:0 0 10px;"><strong>Ý nghĩa lịch sử:</strong> ' + STORY.significance + '</p>'
          + '<div class="quote">“' + STORY.historicalSourceQuote.quote + '”<div style="font-style:normal;font-size:13.5px;margin-top:4px;color:#64748b;">— ' + STORY.historicalSourceQuote.author + ' (' + STORY.historicalSourceQuote.origin + ')</div></div>'
          + '</div>';
        document.getElementById('panelInfo').innerHTML = info;

        var tasksHtml = '<p style="margin-top:0;">Hoàn thành các nhiệm vụ khám phá trên bản đồ để ghi nhận tiến độ học tập:</p>';
        (STORY.tasks || []).forEach(function (t) {
          var isDone = completedTasks.has(t.id);
          tasksHtml += '<div class="task-item ' + (isDone ? 'done' : '') + '">'
            + '<div style="font-weight:700;color:#15294B;">' + (isDone ? '✓ ' : '○ ') + t.title + '</div>'
            + '<div style="font-size:14.5px;margin-top:4px;">' + t.instruction + '</div>'
            + '<div style="font-size:13.5px;color:#64748b;margin-top:4px;">Gợi ý: ' + t.hint + '</div>'
            + '</div>';
        });
        document.getElementById('panelTasks').innerHTML = tasksHtml;
      }

      function renderTimeline() {
        var slider = document.getElementById('stageSlider');
        slider.max = Math.max(0, STORY.stages.length - 1);
        slider.value = stageIdx;
        var chips = document.getElementById('stageChips');
        chips.innerHTML = '';
        STORY.stages.forEach(function (st, idx) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = idx === stageIdx ? 'primary' : '';
          btn.textContent = (idx + 1) + '. ' + st.yearLabel;
          btn.onclick = function () {
            stageIdx = idx;
            if (st.highlightLandmarkId) {
              selectedLandmarkId = st.highlightLandmarkId;
              explored.add(st.highlightLandmarkId);
            }
            renderAll();
          };
          chips.appendChild(btn);
        });
      }

      function renderAll() {
        renderMap();
        renderPanels();
        renderTimeline();
        computeProgress();
      }

      function stopPlay() {
        playing = false;
        if (timer) clearInterval(timer);
        timer = null;
        document.getElementById('btnPlay').textContent = '▶ Phát diễn biến';
      }

      function startPlay() {
        stopPlay();
        playing = true;
        document.getElementById('btnPlay').textContent = '⏸ Tạm dừng';
        timer = setInterval(function () {
          if (stageIdx < STORY.stages.length - 1) {
            stageIdx++;
            var st = STORY.stages[stageIdx];
            if (st.highlightLandmarkId) selectedLandmarkId = st.highlightLandmarkId;
            renderAll();
          } else {
            stopPlay();
          }
        }, Math.round(4500 / SPEEDS[speedIdx]));
      }

      document.getElementById('stageSlider').addEventListener('input', function (e) {
        stageIdx = Number(e.target.value);
        renderAll();
      });
      document.getElementById('btnPrev').onclick = function () {
        stageIdx = Math.max(0, stageIdx - 1);
        renderAll();
      };
      document.getElementById('btnNext').onclick = function () {
        stageIdx = Math.min(STORY.stages.length - 1, stageIdx + 1);
        renderAll();
      };
      document.getElementById('btnPlay').onclick = function () {
        if (playing) stopPlay(); else startPlay();
      };
      document.getElementById('btnReplay').onclick = function () {
        stageIdx = 0;
        renderAll();
        startPlay();
      };
      document.getElementById('btnSpeed').onclick = function () {
        speedIdx = (speedIdx + 1) % SPEEDS.length;
        document.getElementById('btnSpeed').textContent = 'Tốc độ: ' + String(SPEEDS[speedIdx]).replace('.', ',') + '×';
        if (playing) startPlay();
      };
      document.getElementById('btnLabels').onclick = function () {
        showLabels = !showLabels;
        document.getElementById('btnLabels').textContent = showLabels ? 'Ẩn nhãn' : 'Hiện nhãn';
        renderMap();
      };
      document.getElementById('btnVoice').onclick = function () {
        var st = STORY.stages[stageIdx];
        speakText(st.title + '. ' + st.narrationText);
      };
      document.getElementById('tabInfo').onclick = function () {
        document.getElementById('panelInfo').style.display = 'block';
        document.getElementById('panelTasks').style.display = 'none';
        document.getElementById('tabInfo').className = 'primary';
        document.getElementById('tabTasks').className = '';
      };
      document.getElementById('tabTasks').onclick = function () {
        document.getElementById('panelInfo').style.display = 'none';
        document.getElementById('panelTasks').style.display = 'block';
        document.getElementById('tabTasks').className = 'primary';
        document.getElementById('tabInfo').className = '';
      };

      window.addEventListener('beforeunload', function () {
        if (window.HS3DScorm) window.HS3DScorm.finish();
      });

      renderAll();
    })();
  </script>
</body>
</html>`;
}

export function exportInteractiveHtmlFile(story: HistoricalMapStory): void {
  const html = buildInteractiveMapHtmlDocument(story, { includeScormRuntimeScript: false });
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  downloadBlob(blob, `${slugifyFilename(story.title)}-hoc-lieu-tuong-tac.html`);
}

export async function exportScormZipPackage(
  story: HistoricalMapStory,
  version: '1.2' | '2004',
): Promise<void> {
  const zip = new JSZip();
  zip.file('imsmanifest.xml', buildScormManifestXml(story, version));
  zip.file('scorm-runtime.js', buildScormRuntimeJs(version));
  zip.file('index.html', buildInteractiveMapHtmlDocument(story, { includeScormRuntimeScript: true }));
  const blob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(blob, `${slugifyFilename(story.title)}-SCORM-${version}.zip`);
}

/**
 * Exports a structured offline ZIP bundle (index.html, styles.css, app.js, data.json, README-HUONG-DAN.txt)
 * that opens directly in any browser without internet or local server setup.
 */
export async function exportInteractiveHtmlZipBundle(story: HistoricalMapStory): Promise<void> {
  const zip = new JSZip();
  const fullHtml = buildInteractiveMapHtmlDocument(story, { includeScormRuntimeScript: false });
  const styleMatch = fullHtml.match(/<style>([\s\S]*?)<\/style>/i);
  const scriptMatch = fullHtml.match(/<script>([\s\S]*?)<\/script>/i);

  const cssContent = styleMatch ? styleMatch[1].trim() : '';
  const jsContent = scriptMatch ? scriptMatch[1].trim() : '';

  const splitIndexHtml = fullHtml
    .replace(/<style>[\s\S]*?<\/style>/i, '<link rel="stylesheet" href="styles.css" />')
    .replace(/<script>[\s\S]*?<\/script>/i, '<script src="app.js"></script>');

  const readme = [
    'HƯỚNG DẪN SỬ DỤNG GÓI HỌC LIỆU TƯƠNG TÁC – HISTORY SMART 3D',
    '============================================================',
    `Chuyên đề: ${normalizeVietnameseText(story.title)}`,
    `Khối lớp: Lớp ${story.grade} | Bài học: ${normalizeVietnameseText(story.lessonTitle)}`,
    `Khoảng thời gian: ${normalizeVietnameseText(story.timeRange)}`,
    '',
    'CÁCH MỞ VÀ TRÌNH CHIẾU NGOẠI TUYẾN:',
    '1. Giải nén toàn bộ tệp ZIP này vào một thư mục trên máy tính.',
    '2. Nhấp đúp chuột vào tệp index.html để mở bằng Chrome, Edge, Cốc Cốc hoặc Firefox.',
    '3. Không cần kết nối Internet, không cần cài đặt phần mềm bổ trợ.',
    '4. Sử dụng thanh dòng thời gian bên dưới để phát diễn biến, thay đổi tốc độ (0,5x – 2x) và nhấn vào từng địa danh.',
    '',
    'THÀNH PHẦN GÓI HỌC LIỆU:',
    '- index.html: Giao diện chính của bản đồ diễn biến lịch sử.',
    '- styles.css: Bảng định dạng giao diện.',
    '- app.js: Mã điều khiển tương tác bản đồ, dòng thời gian và thuyết minh.',
    '- data.json: Dữ liệu sự kiện, địa danh và tư liệu tham khảo (UTF-8).',
    '',
    'Copyright © 2026 – Phát triển bởi Thầy Hồ Nguyễn Đa Thiện',
  ].join('\n');

  zip.file('index.html', splitIndexHtml);
  zip.file('styles.css', cssContent);
  zip.file('app.js', jsContent);
  zip.file('data.json', JSON.stringify(story, null, 2));
  zip.file('README-HUONG-DAN.txt', readme);

  const blob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(blob, `${slugifyFilename(story.title)}-goi-HTML-tuong-tac.zip`);
}

/**
 * Converts any 3D lesson simulation Scene3DConfig into a HistoricalMapStory adapter
 * so teachers can export ANY lesson simulation to Interactive HTML or SCORM 1.2 / 2004.
 */
export function convertScene3DToExportStory(scene: Scene3DConfig): HistoricalMapStory {
  const landmarks = scene.hotspots.map((hs, idx) => ({
    id: hs.id,
    codeNumber: idx + 1,
    name: hs.title,
    coordinates: [105 + idx * 1.4, 14 + (idx % 3) * 2.2] as [number, number],
    layerType: 'events' as const,
    yearLabel: scene.stages[idx % Math.max(1, scene.stages.length)]?.yearLabel ?? scene.subtitle,
    summary: hs.description,
    detail: `${hs.description} ${hs.historicalContext}`,
    narrationText: hs.narrationText,
  }));

  const stages =
    scene.stages.length > 0
      ? scene.stages.map((st, idx) => ({
          id: `st-sc-${st.id}`,
          order: idx + 1,
          yearLabel: st.yearLabel,
          title: st.title,
          summary: st.description,
          narrationText: st.narrationText ?? st.description,
          focusCenter: landmarks[idx % Math.max(1, landmarks.length)]?.coordinates ?? ([106, 16] as [number, number]),
          visibleLandmarkIds: landmarks.slice(0, Math.min(landmarks.length, idx + 2)).map((l) => l.id),
          highlightLandmarkId: landmarks[idx % Math.max(1, landmarks.length)]?.id,
          activeRouteIds: [],
          activeZoneIds: [],
          keyTakeaway: st.description,
        }))
      : [
          {
            id: 'st-default',
            order: 1,
            yearLabel: scene.subtitle,
            title: scene.title,
            summary: scene.objective,
            narrationText: scene.objective,
            focusCenter: [106, 16] as [number, number],
            visibleLandmarkIds: landmarks.map((l) => l.id),
            activeRouteIds: [],
            activeZoneIds: [],
            keyTakeaway: scene.objective,
          },
        ];

  return {
    id: `scene-export-${scene.id}`,
    grade: scene.grade,
    themeTitle: scene.subtitle,
    lessonId: scene.lessonIds[0] ?? 'l10-b1',
    lessonTitle: scene.title,
    mapCategory: 'event_progression',
    mapCategoryLabel: 'Học liệu tương tác lịch sử',
    title: scene.title,
    subtitle: scene.subtitle,
    scope: 'vietnam',
    recommendedView: '2d',
    showVietnamIslands: false,
    timeRange: scene.stages[0]?.yearLabel ?? scene.subtitle,
    context: scene.objective,
    figures: [],
    result: scene.stages[scene.stages.length - 1]?.description ?? scene.objective,
    significance: scene.hotspots[0]?.historicalContext ?? scene.objective,
    sourceRef: scene.sourceRef,
    historicalSourceQuote: {
      quote: scene.objective,
      author: 'Tư liệu học tập HISTORY SMART 3D',
      origin: scene.sourceRef,
    },
    historicalBoundaryNote: scene.verificationNote,
    landmarks,
    routes: [],
    zones: [],
    stages,
    legend: [{ id: 'lg-scene-1', symbol: 'dot', color: '#B83227', label: 'Điểm khám phá tư liệu' }],
    tasks: landmarks.slice(0, 3).map((lm, i) => ({
      id: `tk-sc-${i}`,
      title: `Khám phá: ${lm.name}`,
      instruction: `Nhấn điểm số ${lm.codeNumber} để tìm hiểu nội dung lịch sử.`,
      targetLandmarkId: lm.id,
      hint: `Tìm số ${lm.codeNumber} trên không gian tương tác.`,
    })),
    challenges: [],
  };
}

/**
 * Converts any LessonData (Lớp 10–11–12 & Chuyên đề) into a rich exportable HistoricalMapStory
 * for standalone Interactive HTML, HTML ZIP Bundle, SCORM 1.2, and SCORM 2004 packages.
 */
export function convertLessonToExportStory(
  lesson: LessonData,
  scene?: Scene3DConfig,
): HistoricalMapStory {
  if (scene) {
    const base = convertScene3DToExportStory(scene);
    return {
      ...base,
      id: `lesson-export-${lesson.id}`,
      eventCode: `LES-L${lesson.grade}-${lesson.lessonNumber}`,
      grade: lesson.grade,
      themeTitle: lesson.themeTitle,
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      title: `${lesson.isTopicSpecial ? 'Chuyên đề' : 'Bài'} ${lesson.lessonNumber}: ${lesson.title}`,
      subtitle: lesson.textbookRef,
      scope: lesson.mapFocus.region,
      showVietnamIslands: lesson.mapFocus.region === 'vietnam' || lesson.mapFocus.region === 'sea',
      context: lesson.objectives.join(' '),
      figures: lesson.keyFiguresAndEvents.map((f) => f.name).slice(0, 6),
      result: lesson.keyKnowledge.map((k) => k.heading).join('; '),
      significance: lesson.learningOutcomes.join(' '),
      sourceRef: lesson.textbookRef,
      historicalSourceQuote: lesson.historicalSources[0]
        ? {
            quote: lesson.historicalSources[0].quote,
            author: lesson.historicalSources[0].title,
            origin: lesson.historicalSources[0].origin,
          }
        : base.historicalSourceQuote,
    };
  }

  const baseCenter = lesson.mapFocus.center;
  const landmarks = lesson.keyKnowledge.map((k, idx) => ({
    id: `lm-les-${idx + 1}`,
    codeNumber: idx + 1,
    name: k.heading,
    coordinates: [baseCenter[0] + idx * 1.1 - 1.1, baseCenter[1] + (idx % 2 === 0 ? 0.8 : -0.8)] as [number, number],
    layerType: 'events' as const,
    yearLabel: lesson.keyFiguresAndEvents[idx]?.time ?? `Mục ${idx + 1}`,
    summary: k.points[0] ?? k.heading,
    detail: k.points.join(' '),
    narrationText: `${k.heading}. ${k.points.join(' ')}`,
  }));

  const stages = landmarks.map((lm, idx) => ({
    id: `st-les-${idx + 1}`,
    order: idx + 1,
    yearLabel: lm.yearLabel,
    title: `Phần ${idx + 1}: ${lm.name}`,
    summary: lm.summary,
    narrationText: lm.narrationText ?? lm.detail,
    focusCenter: lm.coordinates,
    visibleLandmarkIds: landmarks.slice(0, idx + 1).map((x) => x.id),
    highlightLandmarkId: lm.id,
    activeRouteIds: [],
    activeZoneIds: [],
    keyTakeaway: lm.summary,
  }));

  return {
    id: `lesson-export-${lesson.id}`,
    eventCode: `LES-L${lesson.grade}-${lesson.lessonNumber}`,
    grade: lesson.grade,
    themeTitle: lesson.themeTitle,
    lessonId: lesson.id,
    lessonTitle: lesson.title,
    mapCategory: 'event_progression',
    mapCategoryLabel: 'Học liệu bài học tương tác',
    title: `${lesson.isTopicSpecial ? 'Chuyên đề' : 'Bài'} ${lesson.lessonNumber}: ${lesson.title}`,
    subtitle: lesson.textbookRef,
    scope: lesson.mapFocus.region,
    recommendedView: '2d',
    showVietnamIslands: lesson.mapFocus.region === 'vietnam' || lesson.mapFocus.region === 'sea',
    timeRange: lesson.keyFiguresAndEvents[0]?.time ?? `Lớp ${lesson.grade}`,
    context: lesson.objectives.join(' '),
    figures: lesson.keyFiguresAndEvents.map((f) => f.name),
    result: lesson.keyKnowledge.map((k) => k.heading).join('; '),
    significance: lesson.learningOutcomes.join(' '),
    sourceRef: lesson.textbookRef,
    historicalSourceQuote: lesson.historicalSources[0]
      ? {
          quote: lesson.historicalSources[0].quote,
          author: lesson.historicalSources[0].title,
          origin: lesson.historicalSources[0].origin,
        }
      : {
          quote: lesson.objectives[0] ?? lesson.title,
          author: 'Tư liệu bài học',
          origin: lesson.textbookRef,
        },
    historicalBoundaryNote: lesson.mapFocus.description,
    landmarks,
    routes: [],
    zones: [],
    stages,
    legend: [{ id: 'lg-les-1', symbol: 'dot', color: '#15294B', label: 'Mạch kiến thức trọng tâm bài học' }],
    tasks: landmarks.slice(0, 3).map((lm, i) => ({
      id: `tk-les-${i}`,
      title: `Khám phá: ${lm.name}`,
      instruction: `Nhấn điểm số ${lm.codeNumber} để đọc trọng tâm kiến thức.`,
      targetLandmarkId: lm.id,
      hint: `Tìm điểm số ${lm.codeNumber} trên không gian bài học.`,
    })),
    challenges: [],
  };
}

/**
 * Exports a filtered interactive Timeline (TCN – SCN) as a self-contained offline HTML learning file.
 */
export function exportTimelineHtml(events: TimelineEvent[], title = 'Dòng thời gian Lịch sử THPT 10–11–12'): void {
  const payload = JSON.stringify(events).replace(/<\/script>/gi, '<\\/script>');
  const html = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} – HISTORY SMART 3D</title>
  <style>
    body { margin:0; font-family:"Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",sans-serif; background:#FAF8F4; color:#1E293B; font-size:16px; line-height:1.6; }
    .wrap { max-width:1180px; margin:0 auto; padding:20px; }
    .hdr { background:#fff; border:1px solid #e7e5e4; border-radius:16px; padding:18px 22px; margin-bottom:16px; }
    h1 { margin:4px 0 0; font-size:24px; color:#15294B; }
    .eyebrow { margin:0; font-size:12px; font-weight:700; text-transform:uppercase; color:#A67C37; }
    .toolbar { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:16px; }
    input, button { font-family:inherit; font-size:15px; min-height:42px; padding:8px 14px; border-radius:10px; border:1px solid #cbd5e1; background:#fff; color:#15294B; }
    button { font-weight:600; cursor:pointer; }
    button.active { background:#15294B; color:#fff; border-color:#15294B; }
    .grid { display:grid; grid-template-columns:1.1fr 1fr; gap:16px; }
    @media(max-width:860px){ .grid { grid-template-columns:1fr; } }
    .list { background:#fff; border:1px solid #e7e5e4; border-radius:16px; padding:12px; max-height:600px; overflow:auto; }
    .item { width:100%; text-align:left; border:1px solid #e7e5e4; background:#FAF8F4; border-radius:12px; padding:12px; margin-bottom:8px; cursor:pointer; display:block; }
    .item.sel { background:#15294B; color:#fff; border-color:#15294B; }
    .detail { background:#fff; border:1px solid #e7e5e4; border-radius:16px; padding:20px; }
    footer { text-align:center; color:#64748b; font-size:14px; margin-top:20px; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="hdr">
      <p class="eyebrow">HISTORY SMART 3D · Học liệu dòng thời gian ngoại tuyến</p>
      <h1>${escapeHtml(title)}</h1>
    </div>
    <div class="toolbar">
      <button id="fAll" class="active" type="button">Tất cả (${events.length})</button>
      <button id="fVn" type="button">Việt Nam</button>
      <button id="fWorld" type="button">Thế giới</button>
      <input id="searchBox" type="text" placeholder="Tìm sự kiện hoặc năm..." style="flex:1;min-width:220px;" />
    </div>
    <div class="grid">
      <div id="evList" class="list"></div>
      <div id="evDetail" class="detail"></div>
    </div>
    <footer>Copyright © 2026 – Phát triển bởi Thầy Hồ Nguyễn Đa Thiện</footer>
  </div>
  <script>
    (function(){
      var EVENTS = ${payload};
      var scope = 'all';
      var q = '';
      var selId = EVENTS[0] ? EVENTS[0].id : null;
      function render(){
        var filtered = EVENTS.filter(function(e){
          if (scope !== 'all' && e.scope !== scope) return false;
          if (!q) return true;
          var s = q.toLowerCase();
          return (e.title + ' ' + e.yearDisplay + ' ' + e.summary).toLowerCase().indexOf(s) >= 0;
        });
        var list = document.getElementById('evList');
        list.innerHTML = '';
        filtered.forEach(function(e){
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'item' + (e.id === selId ? ' sel' : '');
          btn.innerHTML = '<div style="font-size:13px;font-weight:700;opacity:0.85;">' + e.yearDisplay + ' · Lớp ' + e.grade + '</div><div style="font-weight:700;margin-top:2px;">' + e.title + '</div>';
          btn.onclick = function(){ selId = e.id; render(); };
          list.appendChild(btn);
        });
        var cur = filtered.find(function(e){ return e.id === selId; }) || filtered[0];
        var det = document.getElementById('evDetail');
        if (!cur) { det.innerHTML = '<p>Không tìm thấy sự kiện phù hợp.</p>'; return; }
        det.innerHTML = '<p class="eyebrow">' + cur.yearDisplay + ' · ' + (cur.scope === 'vietnam' ? 'Lịch sử Việt Nam' : 'Lịch sử Thế giới') + ' · Lớp ' + cur.grade + '</p>'
          + '<h2 style="color:#15294B;margin:6px 0 10px;">' + cur.title + '</h2>'
          + '<p><strong>Tóm tắt diễn biến:</strong> ' + cur.summary + '</p>'
          + '<p><strong>Ý nghĩa lịch sử:</strong> ' + cur.significance + '</p>'
          + (cur.locationName ? '<p><strong>Địa danh gắn liền:</strong> ' + cur.locationName + '</p>' : '')
          + '<p style="font-size:14px;color:#64748b;margin-top:14px;">Nguồn đối chiếu: ' + cur.sourceRef + '</p>';
      }
      function setScope(sc, btnId){
        scope = sc;
        ['fAll','fVn','fWorld'].forEach(function(id){ document.getElementById(id).className = id === btnId ? 'active' : ''; });
        render();
      }
      document.getElementById('fAll').onclick = function(){ setScope('all','fAll'); };
      document.getElementById('fVn').onclick = function(){ setScope('vietnam','fVn'); };
      document.getElementById('fWorld').onclick = function(){ setScope('world','fWorld'); };
      document.getElementById('searchBox').oninput = function(e){ q = e.target.value; render(); };
      render();
    })();
  </script>
</body>
</html>`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  downloadBlob(blob, `${slugifyFilename(title)}.html`);
}
