window.WAYFARE_DATA = {
  label: "All information in this prototype is simulated.",
  currentTime: "07:38",
  class: {
    name: "Foundations of Design",
    time: "09:00",
    room: "Block B · Room 204"
  },
  classChanges: [
    { title: "Room change", detail: "Foundations of Design · Block B, Room 204.", kind: "class" },
    { title: "Class cancelled", detail: "10:30 Studio Lab · sample timetable update.", kind: "class" },
    { title: "Route delay", detail: "Bus 14 is delayed by 8 min. Check the scheduled departure before leaving.", kind: "route" }
  ],
  stops: [
    { name: "Home stop", waiting: 3 },
    { name: "Main road", waiting: 1 },
    { name: "Metro", waiting: 2 },
    { name: "Campus Gate 2", waiting: 0 }
  ],
  departures: [
    {
      id: "shuttle-2",
      name: "University Shuttle 2",
      type: "Shuttle",
      mode: "shuttle",
      departure: "07:55",
      eta: 3,
      status: "On time",
      walkToStop: 8,
      buffer: 5,
      rideMinutes: 50,
      stop: "Home stop",
      destination: "Campus Gate 2",
      routeColor: "teal"
    },
    {
      id: "metro",
      name: "Metro to campus line",
      type: "Metro",
      mode: "metro",
      departure: "07:52",
      eta: 6,
      status: "Timetabled",
      walkToStop: 5,
      buffer: 5,
      rideMinutes: 48,
      stop: "Metro",
      destination: "Campus Gate 2",
      routeColor: "blue"
    },
    {
      id: "bus-14",
      name: "Bus 14",
      type: "Bus",
      mode: "bus",
      departure: "08:02",
      eta: 14,
      status: "Delayed +8 min",
      walkToStop: 4,
      buffer: 5,
      rideMinutes: 47,
      stop: "Main road",
      destination: "Campus Gate 2",
      routeColor: "amber"
    },
    {
      id: "shuttle-5",
      name: "University Shuttle 5",
      type: "Shuttle",
      mode: "shuttle",
      departure: "08:10",
      eta: 18,
      status: "On time",
      walkToStop: 8,
      buffer: 5,
      rideMinutes: 53,
      stop: "Home stop",
      destination: "Campus Gate 2",
      routeColor: "teal"
    }
  ],
  routes: [
    {
      id: "covered",
      name: "Covered walkway",
      minutes: 8,
      tag: "Sheltered",
      description: "Gate 2 → Block B, mostly indoors",
      note: "Best in the heat: about 3 min longer, with shade and indoor sections."
    },
    {
      id: "direct",
      name: "Direct route",
      minutes: 5,
      tag: "Open sun",
      description: "Gate 2 → Block B across the car park",
      note: "Fastest option, but fully exposed to the sun."
    }
  ],
  parking: [
    { name: "North Campus", status: "Filling", available: 12, total: 80 },
    { name: "Library Garage", status: "Available", available: 46, total: 120 },
    { name: "East Lot", status: "Available", available: 31, total: 60 },
    { name: "South Annex", status: "Full", available: 0, total: 45 }
  ],
  announcements: [
    {
      message: "Heat advisory: consider the covered walkway at Gate 2.",
      time: "07:20 AM",
      kind: "route"
    }
  ],
  alerts: [
    {
      title: "Bus 14 delayed +8 min",
      detail: "7:31 AM · Affects your route to campus.",
      kind: "route"
    },
    {
      title: "Room change",
      detail: "Foundations of Design · Block B, Room 204.",
      kind: "class"
    }
  ]
};
