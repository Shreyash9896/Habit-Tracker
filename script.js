/* ================================================================
   script.js — Habit Tracker Logic
   
   Table of Contents:
   1.  Data & State           — Where all data lives
   2.  loadData()             — Load saved data from localStorage
   3.  saveData()             — Save data to localStorage
   4.  addHabit()             — Add a new habit
   5.  markDone()             — Mark a habit as completed today
   6.  markMissed()           — Mark a habit as missed today
   7.  deleteHabit()          — Remove a habit permanently
   8.  redeemReward()         — Spend points on a reward
   9.  updatePointsDisplay()  — Refresh the points number in UI
   10. renderHabits()         — Draw all habit cards to the screen
   11. checkDailyReset()      — Reset daily status at midnight
   12. Startup                — Runs when the page first loads
================================================================ */


/* ----------------------------------------------------------------
   1. DATA & STATE
   
   'habits' is an array. Each habit is an object like:
   {
     id:          "habit_1234567890",  // unique ID
     name:        "Drink Water",       // habit name
     streak:      3,                   // current streak in days
     doneToday:   false,               // completed today?
     missedToday: false                // missed today?
   }
   
   'totalPoints' is just a number that goes up/down.
   'lastResetDate' tracks the last date we cleared daily status.
---------------------------------------------------------------- */
let habits = [];           // Array of habit objects
let totalPoints = 0;       // Player's current points
let lastResetDate = "";    // "YYYY-MM-DD" string of last reset day


/* ----------------------------------------------------------------
   2. loadData()
   
   Reads habits, points, and lastResetDate from localStorage.
   localStorage stores everything as text (strings), so we use
   JSON.parse() to convert the text back into real JavaScript values.
   
   If nothing is saved yet (first visit), we keep the defaults.
---------------------------------------------------------------- */
function loadData() {
  // Try to get stored data; if null, use defaults
  const savedHabits = localStorage.getItem("habits");
  const savedPoints = localStorage.getItem("totalPoints");
  const savedDate   = localStorage.getItem("lastResetDate");

  // If data exists in storage, parse it back to JavaScript
  if (savedHabits) habits = JSON.parse(savedHabits);
  if (savedPoints) totalPoints = parseInt(savedPoints);
  if (savedDate)   lastResetDate = savedDate;
}


/* ----------------------------------------------------------------
   3. saveData()
   
   Writes the current state to localStorage so it survives
   a page reload. JSON.stringify() converts arrays/objects to text.
---------------------------------------------------------------- */
function saveData() {
  localStorage.setItem("habits",        JSON.stringify(habits));
  localStorage.setItem("totalPoints",   totalPoints.toString());
  localStorage.setItem("lastResetDate", lastResetDate);
}


/* ----------------------------------------------------------------
   4. addHabit()
   
   Called when the user clicks the "+ Add Habit" button.
   - Reads the input field value
   - Validates it (can't be empty)
   - Creates a new habit object
   - Pushes it into the habits array
   - Saves and re-renders
---------------------------------------------------------------- */
function addHabit() {
  // Get the input element and read its value
  const input = document.getElementById("habitInput");
  const name  = input.value.trim();   // .trim() removes extra spaces

  // Don't add empty or whitespace-only habits
  if (!name) {
    input.focus();                    // put the cursor back in the box
    input.style.borderColor = "var(--red)";
    setTimeout(() => {
      input.style.borderColor = "";  // reset border colour after 1 second
    }, 1000);
    return;                           // stop the function here
  }

  // Create a new habit object
  const newHabit = {
    id:          "habit_" + Date.now(),  // unique ID using current timestamp
    name:        name,
    streak:      0,
    doneToday:   false,
    missedToday: false
  };

  // Add to our habits array
  habits.push(newHabit);

  // Clear the input field so user can type the next habit
  input.value = "";
  input.focus();

  // Persist and update screen
  saveData();
  renderHabits();
}


/* ----------------------------------------------------------------
   5. markDone()
   
   Called when user clicks "✓ Done" on a habit card.
   - Finds the habit by its ID
   - Makes sure it wasn't already acted on today
   - Increases streak by 1
   - Adds +10 points
   - Saves and re-renders
---------------------------------------------------------------- */
function markDone(id) {
  // Find the habit object in our array using its unique ID
  const habit = habits.find(h => h.id === id);
  if (!habit) return;                 // safety check: stop if not found

  // Prevent acting twice in the same day
  if (habit.doneToday || habit.missedToday) return;

  // Mark as done and increase streak
  habit.doneToday = true;
  habit.streak    = habit.streak + 1; // reward for completing

  // Add points
  totalPoints = totalPoints + 10;

  // Show animated feedback on the points display
  animatePoints();

  // Save and refresh the screen
  saveData();
  renderHabits();
  updatePointsDisplay();
}


/* ----------------------------------------------------------------
   6. markMissed()
   
   Called when user clicks "✗ Missed" on a habit card.
   - Finds the habit by ID
   - Resets the streak to 0 (you broke your streak!)
   - Deducts 5 points (but never below 0)
   - Saves and re-renders
---------------------------------------------------------------- */
function markMissed(id) {
  const habit = habits.find(h => h.id === id);
  if (!habit) return;

  // Prevent acting twice
  if (habit.doneToday || habit.missedToday) return;

  // Reset streak and mark as missed
  habit.missedToday = true;
  habit.streak      = 0;             // streak broken

  // Deduct 5 points, but clamp at 0 so points never go negative
  totalPoints = Math.max(0, totalPoints - 5);

  // Save and refresh
  saveData();
  renderHabits();
  updatePointsDisplay();
}


/* ----------------------------------------------------------------
   7. deleteHabit()
   
   Permanently removes a habit from the list.
   Uses Array.filter() to create a new array WITHOUT that habit.
---------------------------------------------------------------- */
function deleteHabit(id) {
  // Ask for confirmation before deleting
  const confirmed = confirm("Delete this habit? Your streak data will be lost.");
  if (!confirmed) return;

  // Filter out the habit with the matching ID
  habits = habits.filter(h => h.id !== id);

  // Save and refresh
  saveData();
  renderHabits();
}


/* ----------------------------------------------------------------
   8. redeemReward()
   
   Called when user clicks "Redeem" on a reward card.
   - Checks if the user has enough points
   - Deducts the cost
   - Shows a success alert
   
   Parameters:
     rewardName  — e.g. "Watch a Movie"
     cost        — e.g. 50
---------------------------------------------------------------- */
function redeemReward(rewardName, cost) {
  // Check if user can afford it
  if (totalPoints < cost) {
    alert(`Not enough points! 😅\nYou need ${cost} pts but only have ${totalPoints} pts.\nKeep completing habits to earn more!`);
    return;
  }

  // Deduct the cost
  totalPoints = totalPoints - cost;

  // Celebrate!
  alert(`🎉 Reward redeemed: "${rewardName}"!\nEnjoy your reward. You earned it! 🙌\nRemaining points: ${totalPoints}`);

  // Animate and update
  animatePoints();
  saveData();
  updatePointsDisplay();
}


/* ----------------------------------------------------------------
   9. updatePointsDisplay()
   
   Updates the points number shown in the banner at the top.
   This is separated from renderHabits() so we can call it
   cheaply without redrawing all the cards.
---------------------------------------------------------------- */
function updatePointsDisplay() {
  const pointsEl = document.getElementById("totalPoints");
  if (pointsEl) {
    pointsEl.textContent = totalPoints;
  }
}


/* ----------------------------------------------------------------
   10. animatePoints()
   
   Adds a CSS class that triggers the bump animation on the
   points number, then removes it so it can fire again next time.
---------------------------------------------------------------- */
function animatePoints() {
  const pointsEl = document.getElementById("totalPoints");
  if (!pointsEl) return;

  // Remove the class first (in case it's already there)
  pointsEl.classList.remove("bump");

  // Use setTimeout 0 to force the browser to notice the removal
  // before adding the class back — this restarts the animation
  setTimeout(() => {
    pointsEl.classList.add("bump");
  }, 10);
}


/* ----------------------------------------------------------------
   11. renderHabits()
   
   This is the main "draw" function. It reads the habits array
   and builds the HTML for each habit card, then inserts it
   into the page.
   
   We use innerHTML to replace all cards at once — simple and
   easy to understand for beginners.
---------------------------------------------------------------- */
function renderHabits() {
  const listEl       = document.getElementById("habitsList");
  const emptyStateEl = document.getElementById("emptyState");
  const pointsEl     = document.getElementById("totalPoints");

  // Update points display
  if (pointsEl) pointsEl.textContent = totalPoints;

  // If no habits exist, show the empty message
  if (habits.length === 0) {
    emptyStateEl.style.display = "block";
    listEl.innerHTML = "";
    return;
  }

  // Hide the empty state message
  emptyStateEl.style.display = "none";

  // Build the HTML for every habit card
  let html = "";

  habits.forEach(function(habit) {
    // Decide which CSS class to add to the card
    // "done" = green, "missed" = red, "" = default
    let cardClass = "";
    if (habit.doneToday)   cardClass = "done";
    if (habit.missedToday) cardClass = "missed";

    // Decide whether to disable the Done/Missed buttons
    // (once per day — you can't act twice on the same habit)
    const buttonsDisabled = (habit.doneToday || habit.missedToday) ? "disabled" : "";

    // Streak badge — show a fire emoji
    // If streak >= 7, add the "hot" class for extra glow ✨
    const hotClass    = habit.streak >= 7 ? "hot" : "";
    const streakEmoji = habit.streak >= 7 ? "🔥" : "⚡";
    const streakText  = habit.streak === 0
      ? "No streak yet"
      : `${habit.streak} day streak`;

    // Status label shown on the card when marked
    let statusLabel = "";
    if (habit.doneToday)   statusLabel = `<span style="color:var(--green);font-size:0.8rem;font-weight:600;">+10 pts ✓</span>`;
    if (habit.missedToday) statusLabel = `<span style="color:var(--red);font-size:0.8rem;font-weight:600;">-5 pts ✗</span>`;

    // Build the card HTML string
    // Note: onclick passes the habit's id so we know which one to act on
    html += `
      <div class="habit-card ${cardClass}">

        <!-- Left: habit name and streak -->
        <div class="habit-info">
          <div class="habit-name">${escapeHtml(habit.name)}</div>
          <div style="margin-top:6px;display:flex;align-items:center;gap:8px;">
            <span class="streak-badge ${hotClass}">${streakEmoji} ${streakText}</span>
            ${statusLabel}
          </div>
        </div>

        <!-- Right: action buttons -->
        <div class="habit-actions">
          <!-- Done button — adds streak and +10 pts -->
          <button
            class="btn btn-done"
            onclick="markDone('${habit.id}')"
            ${buttonsDisabled}
            title="Mark as completed today (+10 pts)"
          >✓ Done</button>

          <!-- Missed button — resets streak and -5 pts -->
          <button
            class="btn btn-missed"
            onclick="markMissed('${habit.id}')"
            ${buttonsDisabled}
            title="Mark as missed (-5 pts)"
          >✗ Missed</button>

          <!-- Delete button — permanently removes habit -->
          <button
            class="btn btn-delete"
            onclick="deleteHabit('${habit.id}')"
            title="Delete this habit"
          >🗑</button>
        </div>

      </div>
    `;
  });

  // Insert all the card HTML into the list container
  listEl.innerHTML = html;
}


/* ----------------------------------------------------------------
   HELPER: escapeHtml()
   
   Prevents XSS attacks by converting special characters like
   < > & into safe HTML entities before inserting user input
   into innerHTML. Always do this with user-provided text!
---------------------------------------------------------------- */
function escapeHtml(text) {
  const div = document.createElement("div");
  div.appendChild(document.createTextNode(text));
  return div.innerHTML;
}


/* ----------------------------------------------------------------
   12. checkDailyReset()
   
   Habits should only be marked once per day.
   This function checks if the date has changed since we last
   ran the app. If it has, we reset doneToday and missedToday
   for all habits so they can be marked again.
   
   We store the date as "YYYY-MM-DD" (e.g. "2025-04-05").
---------------------------------------------------------------- */
function checkDailyReset() {
  // Get today's date as a "YYYY-MM-DD" string
  const today = new Date().toISOString().split("T")[0];

  // If lastResetDate is different from today, a new day has begun
  if (lastResetDate !== today) {
    // Reset the daily status for every habit
    habits.forEach(function(habit) {
      habit.doneToday   = false;
      habit.missedToday = false;
    });

    // Update lastResetDate to today
    lastResetDate = today;

    // Save the reset
    saveData();
    console.log("Daily reset done for:", today);
  }
}


/* ----------------------------------------------------------------
   Allow pressing Enter key in the input field to add a habit
   (Instead of clicking the button every time)
---------------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", function() {
  const input = document.getElementById("habitInput");

  if (input) {
    input.addEventListener("keydown", function(event) {
      // event.key === "Enter" means the user pressed the Enter key
      if (event.key === "Enter") {
        addHabit();
      }
    });
  }
});


/* ----------------------------------------------------------------
   STARTUP — This runs when the page loads
   
   Order matters:
   1. Load saved data from localStorage
   2. Check if it's a new day (reset daily flags if needed)
   3. Render all habits on the screen
---------------------------------------------------------------- */
loadData();            // Step 1: get saved habits and points
checkDailyReset();     // Step 2: reset daily status if it's a new day
renderHabits();        // Step 3: draw everything on the screen

// Log a friendly message to the browser console (F12 → Console)
console.log("🌱 Habit Tracker loaded! Habits:", habits.length, "| Points:", totalPoints);
