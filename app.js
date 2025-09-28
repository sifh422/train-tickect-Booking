const express = require("express");
const app = express();
const PORT = 3000;

app.use(express.json());

// In-memory seat storage
const NUM_SEATS = 10;
let seats = Array.from({ length: NUM_SEATS }, (_, i) => ({
  id: i + 1,
  status: "available", // "available", "locked", "booked"
  lockedBy: null,
  lockExpiry: null,
}));

// Utility: clear expired locks
function clearExpiredLocks() {
  const now = Date.now();
  seats.forEach((seat) => {
    if (seat.status === "locked" && seat.lockExpiry <= now) {
      seat.status = "available";
      seat.lockedBy = null;
      seat.lockExpiry = null;
    }
  });
}

// 1. View available seats
app.get("/seats", (req, res) => {
  clearExpiredLocks();
  res.json(seats);
});

// 2. Lock a seat (expires after 1 min)
app.post("/lock/:id", (req, res) => {
  clearExpiredLocks();
  const seatId = parseInt(req.params.id);
  const user = req.body.user || "anonymous";

  const seat = seats.find((s) => s.id === seatId);
  if (!seat) return res.status(404).json({ error: "Seat not found" });

  if (seat.status === "booked") {
    return res.status(400).json({ error: "Seat already booked" });
  }
  if (seat.status === "locked") {
    return res.status(400).json({ error: "Seat already locked" });
  }

  seat.status = "locked";
  seat.lockedBy = user;
  seat.lockExpiry = Date.now() + 60 * 1000; // 1 min expiry

  res.json({ message: "Seat locked successfully", seat });
});

// 3. Confirm booking
app.post("/book/:id", (req, res) => {
  clearExpiredLocks();
  const seatId = parseInt(req.params.id);
  const user = req.body.user || "anonymous";

  const seat = seats.find((s) => s.id === seatId);
  if (!seat) return res.status(404).json({ error: "Seat not found" });

  if (seat.status === "booked") {
    return res.status(400).json({ error: "Seat already booked" });
  }
  if (seat.status !== "locked" || seat.lockedBy !== user) {
    return res
      .status(400)
      .json({ error: "Seat must be locked by you before booking" });
  }

  seat.status = "booked";
  seat.lockedBy = user;
  seat.lockExpiry = null;

  res.json({ message: "Booking confirmed", seat });
});

// Start server
app.listen(PORT, () => {
  console.log(`🎟 Ticket Booking API running at http://localhost:${PORT}`);
});
