// 1) Paste your Firebase web config and your Auth UID here.
const firebaseConfig = {
  apiKey: "AIzaSyAoqHjjRXIFIfddCSalMs8QxqMy8jA-f94",
  authDomain: "portfolio-f05fb.firebaseapp.com",
  projectId: "portfolio-f05fb",
  storageBucket: "portfolio-f05fb.firebasestorage.app",
  messagingSenderId: "614998873309",
  appId: "1:614998873309:web:7fbf0dee21d24eb17bb734",
  measurementId: "G-FCXLS0ZYNQ"
};
const ADMIN_UID = "b4atAUuuf0ggmb3vDFayy6rl6Ip1";

// Shown until you save from the editor.
let data = {
  name: "Your Name",
  headline: "Electronics engineering student who builds for the web and for the desk",
  bio: "I’m a first-year B.Tech Electronics Engineering student at Samrat Ashok Rajkiya Engineering College (SAREC), Mirzapur, under AKTU. I make web apps and small IoT hardware.",
  skills: "Web: HTML, Tailwind CSS, JavaScript, Firebase, GitHub Pages\nHardware: Arduino, IoT electronics\nCloud: AWS basics (IAM, EC2)",
  roles: "Microsoft Learn Student Ambassador\nMyGov Campus Ambassador\nTeam Leader, Smart India Hackathon 2026",
  links: "GitHub | https://github.com/\nLinkedIn | https://linkedin.com/",
  projects: [
    { title: "Rome It", tag: "Web app", text: "Late-night hostel delivery from 9 PM to 2 AM, with UPI payment and orders sent over WhatsApp.", url: "" },
    { title: "Touch-reactive desk buddy", tag: "IoT hardware", text: "A DIY desk companion that responds to touch, with an animated screen and a live Wi-Fi clock.", url: "" },
    { title: "2D arcade fighter", tag: "Browser game", text: "A fighting game with special moves and cooldown timers.", url: "" },
    { title: "Medical store compliance demo", tag: "Demo web app", text: "A demonstration app themed on UP FSDA medical store compliance.", url: "" }
  ]
};

const $ = id => document.getElementById(id);
const el = (tag, text = "", cls = "") => Object.assign(document.createElement(tag), { textContent: text, className: cls });
const lines = s => (s || "").split("\n").map(x => x.trim()).filter(Boolean);
const safe = u => /^(https?:\/\/|mailto:)/i.test(u || "") ? u : "";
const link = (label, url) => Object.assign(el("a", label), { href: url, target: "_blank", rel: "noopener" });
const toast = msg => { $("toast").textContent = msg; setTimeout(() => $("toast").textContent = "", 8000); };

function render() {
  for (const k of ["name", "headline", "bio"]) $(k).textContent = data[k];
  $("brand").textContent = data.name;
  $("foot").textContent = `© ${new Date().getFullYear()} ${data.name}`;
  document.title = `${data.name}, portfolio`;
  $("projectList").replaceChildren(...data.projects.map(p => {
    const row = el("article", "", "project"), head = el("div"), body = el("div");
    head.append(el("h3", p.title, "display text-xl"), el("p", p.tag, "mt-1 text-sm text-muted"));
    body.append(el("p", p.text, "leading-relaxed text-muted"));
    if (safe(p.url)) body.append(link("Open project", p.url));
    row.append(head, body);
    return row;
  }));
  $("skillList").replaceChildren(...lines(data.skills).map(l => {
    const [group, ...rest] = l.split(":"), row = el("div");
    row.append(el("dt", group), el("dd", rest.join(":").trim()));
    return row;
  }));
  $("roleList").replaceChildren(...lines(data.roles).map(r => el("li", r)));
  $("linkList").replaceChildren(...lines(data.links).flatMap(l => {
    const [label, url] = l.split("|").map(x => x.trim());
    if (!safe(url)) return [];
    const li = el("li"); li.append(link(label, url)); return [li];
  }));
}

function projectField(p = {}) {
  const box = el("fieldset");
  for (const [key, label] of [["title", "Project title"], ["tag", "Type"], ["text", "Description"], ["url", "Link"]]) {
    const wrap = el("label", label), input = el(key === "text" ? "textarea" : "input");
    input.dataset.key = key; input.value = p[key] || ""; wrap.append(input); box.append(wrap);
  }
  const del = Object.assign(el("button", "Delete project", "btn"), { type: "button", onclick: () => box.remove() });
  box.append(del);
  $("projectFields").append(box);
}

render();

if (!firebaseConfig.apiKey) {
  $("authBtn").onclick = () => toast("Add your Firebase config in app.js to enable login.");
} else {
  const base = "https://www.gstatic.com/firebasejs/10.12.2/firebase-";
  const [{ initializeApp }, A, F] = await Promise.all(["app", "auth", "firestore"].map(n => import(`${base}${n}.js`)));
  const app = initializeApp(firebaseConfig), auth = A.getAuth(app);
  const ref = F.doc(F.getFirestore(app), "portfolio", "main");
  let loaded = false; // blocks saving defaults over real data after a failed read

  const load = async () => {
    try {
      const snap = await F.getDoc(ref);
      if (snap.exists()) { data = { ...data, ...snap.data() }; render(); }
      loaded = true;
    } catch { toast("Couldn’t load saved content. Reload to try again."); }
  };

  A.onAuthStateChanged(auth, user => {
    const admin = user?.uid === ADMIN_UID;
    $("editBtn").hidden = !admin;
    $("authBtn").textContent = user ? "Log out" : "Admin login";
    if (user && !admin) toast(`Not the admin account. Your UID: ${user.uid}`);
  });
  $("authBtn").onclick = () => (auth.currentUser ? A.signOut(auth) : A.signInWithPopup(auth, new A.GoogleAuthProvider()))
    .catch(e => toast(`Login failed: ${e.code}`));

  $("editBtn").onclick = async () => {
    if (!loaded) await load();
    if (!loaded) return;
    for (const k of ["name", "headline", "bio", "skills", "roles", "links"]) $("form").elements.namedItem(k).value = data[k];
    $("projectFields").replaceChildren();
    data.projects.forEach(projectField);
    $("editor").showModal();
  };
  $("addProject").onclick = () => projectField();
  $("cancel").onclick = () => $("editor").close();
  $("form").onsubmit = async e => {
    e.preventDefault();
    const next = Object.fromEntries(new FormData($("form")));
    next.projects = [...$("projectFields").children]
      .map(box => Object.fromEntries([...box.querySelectorAll("[data-key]")].map(i => [i.dataset.key, i.value.trim()])))
      .filter(p => p.title);
    try {
      await F.setDoc(ref, next);
      data = next; render(); $("editor").close(); toast("Changes saved.");
    } catch (err) { toast(`Not saved: ${err.code}`); }
  };
  await load();
}
