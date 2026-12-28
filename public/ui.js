const $ = (s) => document.querySelector(s),
  icon = (n) => '<i data-lucide="' + n + '"></i>',
  draw = () => lucide.createIcons();
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const colors = [
    "#ffe1a6",
    "#ebd3a8",
    "#f9edcb",
    "#f7d575",
    "#f9edcb",
    "#f2da9b",
  ],
  symbols = [
    "scan-search",
    "chart-no-axes-column",
    "file-text",
    "chart-column",
    "pen-tool",
    "list-checks",
  ];
const names = ["Workspace", "Agents", "Security lab", "History"];
const attacks = ["Impersonation", "Fake reviews", "Bad work"];
const descriptions = [
  "A stranger signs a request as Maya with a different key.",
  "Two extra accounts submit ratings without a completed assignment.",
  "A signed worker claims that $20 + $30 equals $999.",
];
let current = null;
let state,
  page = 0,
  timer,
  pending = false;
const md = window
  .markdownit({ html: false, breaks: true })
  .disable(["image", "link", "autolink"]);
function rich(text) {
  const container = document.createElement("div");
  container.className = "prose";
  container.innerHTML = md.render(text || "");
  for (const p of container.querySelectorAll(":scope > p")) {
    if (
      p.childNodes.length === 1 &&
      p.firstElementChild?.tagName === "STRONG" &&
      p.textContent.length < 110
    ) {
      const h = document.createElement("h3");
      h.textContent = p.textContent.replace(/:$/, "");
      p.replaceWith(h);
    }
  }
  return container;
}
function showAnswer(run) {
  const answer = run.html || run.log.at(-1).output;
  const article = rich(run.log.at(-1).output);
  const first = article.firstElementChild;
  const title = run.html
    ? "Website source"
    : first?.matches("h1,h2,h3")
      ? first.textContent
      : "Your answer";
  if (first?.matches("h1,h2,h3")) first.remove();
  const panel = $("dialog");
  panel.classList.add("answer");
  $("#body").innerHTML =
    '<div class="answerbar"><small>' +
    icon("circle-check") +
    ' Task complete</small><button id="copy">' +
    icon("copy") +
    ' Copy answer</button></div><div class="reader"><h2>' +
    esc(title) +
    '</h2><div class="byline">' +
    run.log.map((l) => esc(l.name)).join("  →  ") +
    "</div></div>";
  const byline = $(".byline");
  const trail = document.createElement("details");
  trail.className = "trail";
  trail.innerHTML =
    "<summary>" + esc(byline.textContent) + icon("chevron-down") + "</summary>";
  for (const [i, entry] of run.log.entries()) {
    const part = document.createElement("details");
    const recipients = run.log
      .slice(i + 1)
      .map((l) => l.name)
      .join(" & ");
    part.innerHTML =
      "<summary>" +
      esc(entry.name + " → " + (recipients || "You")) +
      "</summary><p>" +
      esc(entry.assignment+" · "+entry.reason) +
      "</p>";
    part.append(rich(entry.output));
    trail.append(part);
  }
  byline.replaceChildren(trail);
  if (run.html) {
    const download = document.createElement("button");
    download.className = "primary";
    download.textContent = "Download HTML";
    download.onclick = () => {
      const url = URL.createObjectURL(
        new Blob([run.html], { type: "text/html" }),
      );
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "index.html";
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    };
    $(".reader").append(download);
  }
  $(".reader").append(article);
  panel.showModal();
  draw();
  $("#copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(answer);
      $("#copy").textContent = "Copied";
    } catch {
      $("#copy").textContent = "Copy unavailable";
    }
  };
}
function modal(title, html) {
  $("#body").innerHTML = "<h2>" + title + "</h2>" + html;
  $("dialog").showModal();
  draw();
}
const close = () => $("dialog").close();
$("#close").onclick = close;
const demo = new URLSearchParams(location.search).has("expense");
const hosted = document.documentElement.hasAttribute("data-hosted");
let team;
async function api(path, payload = {}) {
  if(hosted || demo){
    team ??= await (await import("./team.js")).createTeam();
    state=await team(path,{...payload,demo});
    return state;
  }
  const r = await fetch("/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await r.json();
  if (data.error) throw Error(data.error);
  state = data;
  return data;
}
const stage = $("#stage");
let focusTimer;
window.openAgent = (i) => {
  const a = state.roster[i],
    l = state.active?.log.find((x) => x.id === i);
  if (page !== 0) return;
  clearTimeout(focusTimer);
  stage.dataset.greeting = performance.now();
  stage.dataset.focus = i;
  stage.classList.add("zoom");
  stage.scrollIntoView({
    block: innerWidth <= 760 ? "start" : "center",
    behavior: "smooth",
  });
  focusTimer = setTimeout(
    () => {
      $("dialog").classList.add("spec");
      modal(
        "Hi, I’m " + a.name + ".",
        "<span>" +
          a.role +
          "</span><p>" +
          a.skill +
          "</p><dl>" +
          Object.entries({
            Model: a.model,
            Owner: a.owner,
            Identity: "Ed25519",
            Access: a.permission,
            Trust: a.score + " / 100",
            Status: l?.status || "Available",
          })
            .map(
              ([k, v]) =>
                "<div><dt>" + k + "</dt><dd>" + esc(v) + "</dd></div>",
            )
            .join("") +
          "</dl><p>" +
          esc(
            l?.assignment ||
              "Selected by skill and trust. Signed handoffs earn credit after the whole task finishes.",
          ) +
          "</p>",
      );
    },
    matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 540,
  );
};
$("dialog").onclose = () => {
  $("dialog").classList.remove("spec", "answer");
  stage.classList.remove("zoom");
  delete stage.dataset.focus;
};
function logs(r) {
  return (
    "<p>" +
    esc(r.task) +
    "</p>" +
    r.log
      .map(
        (l, i) =>
          "<details " +
          (i === 2 ? "open" : "") +
          "><summary>" +
          esc(l.name + " · " + l.assignment) +
          "</summary><p>" +
          esc(l.model + " · " + l.reason) +
          "</p>" +
          rich(l.output).outerHTML +
          "</details>",
      )
      .join("")
  );
}
function render() {
  $("#tabs").innerHTML = [0, 2, 3]
    .map(
      (i) =>
        '<button data-page="' +
        i +
        '" class="' +
        (page === i ? "on" : "") +
        '">' +
        names[i] +
        "</button>",
    )
    .join("");
  document.querySelectorAll("#tabs button").forEach(
    (b) =>
      (b.onclick = () => {
        page = Number(b.dataset.page);
        render();
      }),
  );
  $("#home").hidden = page !== 0;
  document.body.dataset.view = names[page];
  delete stage.dataset.preview;
  const list = state.roster
    .map(
      (a, i) =>
        '<button class="card" style="--c:' +
        colors[i] +
        '"><div class="row"><div class="avatar">' +
        icon(symbols[i]) +
        "</div><div><h3>" +
        a.name +
        "</h3><p>" +
        a.role +
        "</p></div>" +
        icon("arrow-up-right") +
        '</div><div class="model">' +
        icon("cpu") +
        (a.model === "qwen3:latest" ? "Qwen 3" : esc(a.model)) +
        "</div><footer><span>" +
        icon("shield-check") +
        " Trust " +
        a.score +
        '/100</span><div><b style="--c:#fff0d9"></b> Online</div></footer></button>',
    )
    .join("");
  const lab = attacks
    .map(
      (n, i) =>
        '<button class="card" style="--c:' +
        colors[i] +
        '"><span>' +
        icon(["fingerprint", "users", "file-warning"][i]) +
        "</span><h2>" +
        n +
        "</h2><p>" +
        descriptions[i] +
        "</p><footer>Run simulation " +
        icon("play") +
        "</footer></button>",
    )
    .join("");
  const history =
    state.history
      .map(
        (r) =>
          '<button class="card entry"><span>' +
          r.status +
          "</span><p>" +
          esc(r.task) +
          "</p></button>",
      )
      .join("") || "<p>No tasks yet. Start a task in Workspace.</p>";
  $("#content").innerHTML =
    "<footer><h2>" +
    ["Your team", "Agent directory", "Security lab", "Task history"][page] +
    "</h2>" +
    "</footer>" +
    (page === 3
      ? history
      : '<div class="grid">' + (page === 2 ? lab : list) + "</div>");
  document.querySelectorAll(".card").forEach(
    (b, i) =>
      (b.onclick = async () => {
        if (page < 2) return window.openAgent(i);
        if (page === 3)
          return state.history[i].status === "Completed"
            ? showAnswer(state.history[i])
            : modal(state.history[i].status, logs(state.history[i]));
        const { report } = await api("attack", { i });
        modal(
          attacks[i],
          "<p>" +
            descriptions[i] +
            "</p><h3>" + (report.verdict.includes("Verified")?"Accepted":"Blocked")+" · " +
            report.verdict +
            "</h3><p>Sandbox attacker trust · " +
            report.change +
            "<br>Maya’s trust remains " +
            report.victim +
            "/100.</p>",
        );
      }),
  );
  if (page === 0)
    document.querySelectorAll(".grid .card").forEach((card, i) => {
      const highlight = () => {
        stage.dataset.preview = i;
      };
      const reset = () => {
        delete stage.dataset.preview;
      };
      card.onpointerenter = highlight;
      card.onpointerleave = reset;
      card.onfocus = highlight;
      card.onblur = reset;
    });
  draw();
}
let lastStep = "",
  lastMessage = "";
function liveView(r) {
  const running = r?.status === "Running";
  $(".hero").classList.toggle("running", running);
  $("article").hidden = running;
  $("#live").hidden = !running;
  stage.classList.toggle("running", running);
  const worker = running ? r.log.find((l) => l.status === "Working") : null;
  const from = worker ? r.log.slice(0, r.log.indexOf(worker)) : [];
  const stepKey = running ? r.job + ":" + (worker?.id ?? "planning") : "idle";
  if (lastStep !== stepKey) {
    lastStep = stepKey;
    stage.flow = {
      running,
      started: performance.now(),
      active: worker?.id,
      from: from.map((x) => x.id),
      steps: running ? r.log : [],
      pulse: -10000,
    };
    lastMessage = "";
    $("#draft").textContent = "";
    $("#route").replaceChildren();
    $("#queue").replaceChildren();
    if (!running) return;
    $("#brief").textContent = (r.skipped?.length?"Skipped "+r.skipped.map(id=>state.roster[id].name).join(", ")+" · ":"")+r.task;
    $("#step-count").textContent = worker
      ? "Step " + (from.length + 1) + " of " + r.log.length
      : "Selecting agents";
    $("#phase").replaceChildren();
    if (worker) {
      const name = document.createElement("em");
      name.textContent = worker.name;
      $("#phase").append(name, " is working now");
    } else {
      $("#phase").textContent = "Choosing three agents…";
    }
    $("#assignment").textContent = worker?.assignment ?? "";
    $("#brief").hidden = !!worker;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      $("#handoff").animate(
        [
          { opacity: 0.4, transform: "translateY(8px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 360, easing: "ease-out" },
      );
    }
    $("#source").textContent = worker
      ? worker.name + " · " + worker.model
      : "Planner · " + r.model;
    $("#skip").hidden=!worker;
    $("#skip").onclick=()=>run("skip",{id:r.job,agent:worker.id});
    $("#skip").textContent=worker?"Skip "+worker.name:"Skip";
    $("#cancel").onclick = () => run("stop", { id: r.job });
    const paths = from.length ? from : [{ name: "You", output: r.task }];
    for (const x of paths) {
      const chip = document.createElement("button");
      chip.textContent = x.name + " → " + (worker?.name || "Planner");
      chip.title = "Read the message";
      chip.onclick = () =>
        modal(esc(chip.textContent), rich(x.output).outerHTML);
      $("#route").append(chip);
    }
    for (const [index, l] of r.log.entries()) {
      const row = document.createElement("button");
      row.className = "step " + l.status;
      row.innerHTML =
        "<span>" +
        (l.status === "Done" ? "✓" : index + 1) +
        "</span><strong>" +
        esc(l.name) +
        "</strong><div>" +
        esc(l.assignment) +
        "</div>";
      row.onclick = () => window.openAgent(l.id);
      $("#queue").append(row);
    }
  }
  if (!running) return;
  if(worker) $("#source").textContent=worker.name+" · "+worker.model;
  const draft = $("#draft");
  const message =
    worker?.output ||
    (worker ? "Preparing a response…" : "") ||
    "Matching the task to skills and trust scores…";
  if (message !== lastMessage) {
    const follow =
      draft.scrollHeight - draft.scrollTop - draft.clientHeight < 30;
    draft.innerHTML = rich(message).innerHTML;
    if (follow) draft.scrollTop = draft.scrollHeight;
    if (worker?.output && performance.now() - stage.flow.pulse > 810)
      stage.flow.pulse = performance.now();
    lastMessage = message;
  }
}
function progress(r) {
  liveView(r);
  const box = $("#progress");
  $("#launch").disabled = Boolean(state.active);
  $("#stage").dataset.active =
    r?.log.find((l) => l.status === "Working")?.id ?? 6;
  if (!r) return;
  if (state.active) {
    box.replaceChildren();
    return;
  }
  const opened = [...box.querySelectorAll("details")].map((d) => d.open);

  box.innerHTML =
    "<footer><h2>" +
    esc(r.phase) +
    "</h2>" +
    (r.status === "Running" ? '<button id="stop">Stop task</button>' : "") +
    "</footer><p>" +
    esc(r.task) +
    "</p>" +
    r.log
      .map(
        (l, i) =>
          "<details " +
          ((opened[i] ?? i === 2) ? "open" : "") +
          '><summary><b class="' +
          l.status +
          '"></b>' +
          esc(l.name) +
          " · " +
          esc(l.assignment) +
          "<small>" +
          l.status +
          "</small></summary><p>" +
          esc(l.model + " · " + l.reason) +
          "</p>" +
          rich(l.output).outerHTML +
          "</details>",
      )
      .join("");
  if (r.status === "Completed") {
    const view = document.createElement("button");
    view.className = "primary";
    view.textContent = "View answer";
    view.onclick = () => showAnswer(r);
    box.querySelector("footer").append(view);
    const routes = document.createElement("div");
    routes.className = "receipts";
    r.log.forEach((l, i) =>
      r.log.slice(0, i).forEach((sender) => {
        const chip = document.createElement("button");
        chip.textContent = sender.name + " → " + l.name;
        chip.onclick = () =>
          modal(esc(chip.textContent), rich(sender.output).outerHTML);
        routes.append(chip);
      }),
    );
    box.querySelector("p").after(routes);
  }
  if ($("#stop")) $("#stop").onclick = () => run("stop", { id: r.job });
}
async function run(action, payload) {
  clearTimeout(timer);
  if (action === "start" && pending) return;
  pending = true;
  try {
    await api(action, payload);
    const r = state.active || state.history.find((x) => x.job === current);
    if (state.active) current = state.active.job;
    if (action !== "state" || !state.active || !$("#tabs button")) render();
    progress(r);
    if (action === "start")
      $(".hero").scrollIntoView({ behavior: "smooth", block: "start" });
    if (current && !state.active && r) {
      current = null;
      if (r.status === "Completed" && !$("dialog").open) {
        showAnswer(r);
      } else if (r.status === "Incomplete" && !$("dialog").open) {
        modal("Task incomplete", "<p>" + esc(r.phase) + "</p>" + logs(r));
      }
    }
  } catch (e) {
    modal("Couldn’t run task", "<p>" + esc(e.message) + "</p>");
  } finally {
    pending = false;
  }
  if (state?.active) timer = setTimeout(() => run("state"), 300);
}
$("form").onsubmit = (e) => {
  e.preventDefault();
  if (!state.active) run("start", { task: $("textarea").value.trim() });
};
$("textarea").onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    $("form").requestSubmit();
  }
};
$("dialog").onclick = (e) => {
  if (e.target === $("dialog")) close();
};
document.addEventListener("pointermove", (e) => {
  const el = e.target.closest(".card,form,.primary");
  if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.setProperty(
    "--pitch",
    (0.5 - (e.clientY - r.top) / r.height) * 13 + "deg",
  );
  el.style.setProperty(
    "--yaw",
    ((e.clientX - r.left) / r.width - 0.5) * 17 + "deg",
  );
  el.style.setProperty("--px", e.clientX - r.left + "px");
  el.style.setProperty("--py", e.clientY - r.top + "px");
});
addEventListener("scroll", () =>
  document.body.style.setProperty("--scroll", Math.min(1, scrollY / 300)),
);
await run("state");
if(location.search.includes("example=1")) $("textarea").value="Name a night café for students and write a two-line opening invitation."; 
if(hosted || demo){
  const rules=demo;
  $("article .status").textContent=rules?"6 agents · Rule-based demo":"6 agents · AI workspace";
  $("form small").textContent=rules?"Test data only":"Browser fallback · 512 MB first run";
  if(rules){
    $("article h1").innerHTML="One bill.<br>Three <em>agents.</em>";
    $("article p").textContent="Enter dollar amounts separated by spaces. Watch three agents extract the amounts, check the total and write your report.";
    $("textarea").value="20 30 12.50";
    $(".sample").hidden=true;
  }
  if(demo && state) await run("start",{task:$("textarea").value});
}
import("./scene.js").catch(() => {
  $("#stage").innerHTML = "<p>Enable WebGL to see the network.</p>";
});

// A travelling wireframe valley shared by all three workspace views.
function mountLandscape(canvas) {
  const ctx=canvas.getContext("2d")
  const still=matchMedia("(prefers-reduced-motion: reduce)")
  let width,height,visible=false,last=0,raf=0,offset=0
  function paint(){
    ctx.clearRect(0,0,width,height)
    const haze=ctx.createRadialGradient(width*.5,height*.42,0,width*.5,height*.42,width*.53)
    haze.addColorStop(0,"#e6ca8d29");haze.addColorStop(.52,"#bba36f0e");haze.addColorStop(1,"#15141200")
    ctx.fillStyle=haze;ctx.fillRect(0,0,width,height)
    const columns=Math.max(42,Math.floor(width/14)), rows=38
    const phase=offset%1
    let previous
    for(let j=0;j<=rows;j++){
      const z=(j-phase)/rows
      const depth=Math.max(0,z)**1.85
      const travel=(j+Math.floor(offset))*.19
      const row=[]
      for(let i=0;i<=columns;i++){
        const u=(i/columns-.5)*2
        const x=width*(.5+u*(.54+depth*.36))
        const ridge=Math.sin(7*u+travel)*.46+Math.sin(14*u-travel*.62)*.32+Math.cos(22*u+travel*.4)*.17
        const y=height*(.44+depth*.79-(.32+ridge*.38)*Math.pow(Math.abs(u),.82)+.032*Math.sin(9*u+travel))
        row.push([x,y])
      }
      ctx.beginPath()
      row.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y))
      ctx.lineWidth=.85
      ctx.strokeStyle='rgba(243,216,151,'+(.08+.44*Math.sin(Math.PI*Math.max(0,z)))+')'
      ctx.stroke()
      if(previous){
        ctx.beginPath()
        row.forEach(([x,y],i)=>{ctx.moveTo(...previous[i]);ctx.lineTo(x,y)})
        ctx.strokeStyle='rgba(245,225,168,'+(.05+depth*.23)+')'
        ctx.stroke()
      }
      previous=row
    }
  }
  function loop(now){
    raf=0
    if(!visible||document.hidden||still.matches)return
    if(now-last>=40){
      offset+=Math.min(80,now-last)*.0018
      last=now;paint()
    }
    raf=requestAnimationFrame(loop)
  }
  function wake(){
    if(!raf&&visible&&!document.hidden&&!still.matches)raf=requestAnimationFrame(loop)
  }
  new ResizeObserver(()=>{
    width=canvas.clientWidth;height=canvas.clientHeight
    const ratio=Math.min(devicePixelRatio,1.5)
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio)
    ctx.setTransform(ratio,0,0,ratio,0,0);paint()
  }).observe(canvas)
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()}).observe(canvas)
  document.addEventListener("visibilitychange",wake)
  still.addEventListener("change",wake)
}
mountLandscape($("#landscape"))
