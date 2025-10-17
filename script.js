// === Import Firebase SDKs ===
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.3/firebase-app.js";
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  getDoc,
  setDoc,
  query,
  where,
} from "https://www.gstatic.com/firebasejs/10.12.3/firebase-firestore.js";

// === Firebase Config ===
const firebaseConfig = {
  apiKey: "AIzaSyACp0cKGyGfW7q1P3rhTeYNu9NLhJ66S0",
  authDomain: "nomercyops.firebaseapp.com",
  projectId: "nomercyops",
  storageBucket: "nomercyops.firebasestorage.app",
  messagingSenderId: "251232769981",
  appId: "1:251232769981:web:54fbe906a96e7cf01364d4",
  measurementId: "G-KDGW4D66S0",
};

// === Initialize Firebase ===
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// === Admin Password ===
const adminPassword = "NoMercyBoss123";
let isAdmin = false;

// === Load Next Scrim ===
async function loadNextScrim() {
  const scrimText = document.getElementById("nextScrim");
  try {
    const scrimDoc = await getDoc(doc(db, "scrimInfo", "nextScrim"));
    if (scrimDoc.exists()) {
      scrimText.textContent = scrimDoc.data().text;
    } else {
      scrimText.textContent = "No scrim scheduled yet ⚔️";
    }
  } catch (error) {
    console.error("Error loading scrim info:", error);
    scrimText.textContent = "Error loading scrim info ❌";
  }
}

// === Update Next Scrim ===
async function updateNextScrim() {
  const newScrim = prompt("Enter next scrim info (e.g. 🕹️ Next Scrim: 18 Oct 21:00):");
  if (newScrim && newScrim.trim() !== "") {
    try {
      await setDoc(doc(db, "scrimInfo", "nextScrim"), {
        text: newScrim.trim(),
      });
      alert("Next scrim updated successfully! ✅");
      loadNextScrim();
    } catch (error) {
      alert("Error updating scrim info: " + error.message);
    }
  }
}

// === Load Snapshot ===
async function loadSnapshot() {
  const winsEl = document.getElementById("winsCount");
  const tournamentsEl = document.getElementById("tournamentsCount");
  try {
    const snapDoc = await getDoc(doc(db, "clanData", "snapshot"));
    if (snapDoc.exists()) {
      const data = snapDoc.data();
      winsEl.textContent = data.wins || "0";
      tournamentsEl.textContent = data.tournaments || "0";
    }
  } catch (error) {
    console.error("Error loading snapshot:", error);
  }
}

// === Update Snapshot ===
async function updateSnapshot() {
  const newWins = prompt("Enter total wins:");
  const newTournaments = prompt("Enter total tournaments:");
  if (newWins && newTournaments) {
    try {
      await setDoc(doc(db, "clanData", "snapshot"), {
        wins: parseInt(newWins),
        tournaments: parseInt(newTournaments),
      });
      alert("Snapshot updated successfully ✅");
      loadSnapshot();
    } catch (error) {
      alert("Error updating snapshot: " + error.message);
    }
  }
}

// === Load Leaderboard ===
let isLoading = false;
async function loadLeaderboard() {
  if (isLoading) return;
  isLoading = true;

  const leaderboardContainer = document.getElementById("leaderboardContainer");
  const leaderboardList = document.getElementById("leaderboardList");
  leaderboardList.innerHTML = "";

  try {
    const querySnapshot = await getDocs(collection(db, "leaderboard"));
    let players = [];

    querySnapshot.forEach((d) => {
      players.push({ id: d.id, ...d.data() });
    });

    const seen = new Set();
    players = players
      .sort((a, b) => b.score - a.score)
      .filter((p) => {
        if (seen.has(p.name.toLowerCase())) return false;
        seen.add(p.name.toLowerCase());
        return true;
      });

    if (players.length === 0) {
      leaderboardList.innerHTML =
        "<li style='text-align:center; color:#ccc;'>No players on the leaderboard yet ⚔️</li>";
      isLoading = false;
      return;
    }

    players.forEach((player, index) => {
      const li = document.createElement("li");
      const medal =
        index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : "⚔️";
      li.innerHTML = `
        ${medal} ${player.name} — ${player.score}
        ${isAdmin ? `<button class="delete-btn" data-id="${player.id}">🗑️</button>` : ""}
      `;
      leaderboardList.appendChild(li);
    });

    leaderboardContainer.style.display = "block";

    if (isAdmin) {
      document.querySelectorAll(".delete-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.getAttribute("data-id");
          const confirmDelete = confirm("Delete this player?");
          if (confirmDelete) {
            await deleteDoc(doc(db, "leaderboard", id));
            alert("Player deleted successfully!");
            await loadLeaderboard();
          }
        });
      });
    }
  } catch (error) {
    console.error("Error loading leaderboard:", error);
    leaderboardList.innerHTML =
      "<li style='color:red;'>Error loading leaderboard data.</li>";
  }

  isLoading = false;
}

// === Add or Update Player ===
async function addOrUpdatePlayer(name, score) {
  const leaderboardRef = collection(db, "leaderboard");
  const q = query(leaderboardRef, where("name", "==", name));
  const querySnapshot = await getDocs(q);

  if (!querySnapshot.empty) {
    const playerDoc = querySnapshot.docs[0];
    await setDoc(doc(db, "leaderboard", playerDoc.id), { name, score }, { merge: true });
    alert(`Updated ${name}'s score to ${score}! ✅`);
  } else {
    await addDoc(collection(db, "leaderboard"), { name, score });
    alert(`Added new player ${name} ✅`);
  }

  await loadLeaderboard();
}

// === Admin Login ===
document.getElementById("adminLogin").addEventListener("click", async () => {
  const pass = prompt("Enter Admin Password:");
  if (pass === adminPassword) {
    isAdmin = true;
    alert("Welcome back, Clan Boss! 👑");

    const choice = prompt(
      "What do you want to do?\n1️⃣ Add or Update Player\n2️⃣ Update Next Scrim\n3️⃣ Update Snapshot"
    );

    if (choice === "1") {
      const playerName = prompt("Enter player name:").trim();
      const playerScore = parseInt(prompt("Enter player score:"), 10);
      if (playerName && !isNaN(playerScore)) {
        await addOrUpdatePlayer(playerName, playerScore);
      } else {
        alert("Invalid input!");
      }
    } else if (choice === "2") {
      updateNextScrim();
    } else if (choice === "3") {
      updateSnapshot();
    }

    await loadLeaderboard();
  } else if (pass !== null) {
    alert("Wrong password, try again ❌");
  }
});

// === Join Form → WhatsApp Message ===
document.getElementById("join-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  const name = form.name.value;
  const ign = form.ign.value;
  const rank = form.rank.value;
  const role = form.role.value;
  const whatsapp = form.whatsapp.value;
  const message = form.message.value;

  const text = `🔥 New Clan Application 🔥%0A
Name: ${name}%0A
IGN: ${ign}%0A
Rank: ${rank}%0A
Role: ${role}%0A
WhatsApp: ${whatsapp}%0A
Reason: ${message}`;

  const phone = "234704 183 7438"; // <-- Replace with Clan Master’s WhatsApp number
  const url = `https://wa.me/${phone}?text=${text}`;
  window.open(url, "_blank");

  const popup = document.createElement("div");
  popup.className = "popup-success";
  popup.textContent = "Application submitted successfully ✅";
  document.body.appendChild(popup);
  setTimeout(() => popup.remove(), 1800);
});

// === Clan Rules Dropdown ===
const rulesContainer = document.getElementById("news");
const rulesContent = document.createElement("div");
rulesContent.className = "rules-content";
rulesContent.innerHTML = `
<h3>⚔️ No Mercy Ops Clan Rules</h3>
<p>No mercy. No love. Just war</p>
<p><strong>📅 Training Schedule</strong><br>
Wednesday – 10 PM → All Guns Lobby<br>
Friday – 10 PM → Shotgun & Sniper Only<br>
Saturday – 10 PM → Full Scrim Practice</p>
<p><strong>1️⃣ Warning System</strong><br>
Miss once = friendly warning.<br>
Miss twice = benched for next match/scrim.</p>
<p><strong>2️⃣ Reward System</strong><br>
Active members only for CP giveaways, MVP shoutouts, etc.</p>
<p><strong>3️⃣ Clan Roles</strong><br>
Active = promotion chance<br>
Inactive = no rank up</p>
<p><strong>4️⃣ Strike System</strong><br>
3 strikes = removal from clan.<br>
Strikes reset monthly.</p>
`;

const arrow = document.createElement("i");
arrow.className = "fas fa-chevron-down rules-arrow";
rulesContainer.appendChild(arrow);
rulesContainer.appendChild(rulesContent);

arrow.addEventListener("click", () => {
  const isOpen = rulesContent.classList.toggle("open");
  arrow.classList.toggle("fa-chevron-up", isOpen);
  arrow.classList.toggle("fa-chevron-down", !isOpen);
});

// === Load Everything on Start ===
window.addEventListener("load", async () => {
  await loadLeaderboard();
  await loadNextScrim();
  await loadSnapshot();
});
