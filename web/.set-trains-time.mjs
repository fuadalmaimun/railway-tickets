import { MongoClient } from "mongodb"

const client = new MongoClient(process.env.MONGODB_URI)
await client.connect()
const db = client.db(process.env.MONGODB_DB)

// Default schedules for trains missing them or updating all
const defaultSchedules = {
  "DHK-10": {
    departureTime: "08:00",
    arrivalTime: "13:30",
    duration: "5 hours 30 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-BOG-366": {
    departureTime: "09:15",
    arrivalTime: "15:45",
    duration: "6 hours 30 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-BOG-393": {
    departureTime: "10:00",
    arrivalTime: "16:30",
    duration: "6 hours 30 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-BOG-499": {
    departureTime: "06:00",
    arrivalTime: "12:00",
    duration: "6 hours 0 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-CHA-750": {
    departureTime: "07:30",
    arrivalTime: "10:30",
    duration: "3 hours 0 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-COX-708": {
    departureTime: "22:00",
    arrivalTime: "06:30",
    duration: "8 hours 30 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-CTG-101": {
    departureTime: "07:00",
    arrivalTime: "12:30",
    duration: "5 hours 30 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-CTG-701": {
    departureTime: "15:00",
    arrivalTime: "20:30",
    duration: "5 hours 30 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-DIN-106": {
    departureTime: "08:30",
    arrivalTime: "17:00",
    duration: "8 hours 30 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-DIN-350": {
    departureTime: "11:00",
    arrivalTime: "19:30",
    duration: "8 hours 30 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-JAM-259": {
    departureTime: "12:00",
    arrivalTime: "18:00",
    duration: "6 hours 0 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-JAM-988": {
    departureTime: "13:30",
    arrivalTime: "19:30",
    duration: "6 hours 0 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-JAM-999": {
    departureTime: "14:00",
    arrivalTime: "20:00",
    duration: "6 hours 0 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-JSR-793": {
    departureTime: "15:30",
    arrivalTime: "21:00",
    duration: "5 hours 30 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-KHU-973": {
    departureTime: "16:00",
    arrivalTime: "21:30",
    duration: "5 hours 30 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-RJH-103": {
    departureTime: "14:40",
    arrivalTime: "20:10",
    duration: "5 hours 30 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-RJH-777": {
    departureTime: "06:30",
    arrivalTime: "12:00",
    duration: "5 hours 30 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-RNG-269": {
    departureTime: "07:15",
    arrivalTime: "16:15",
    duration: "9 hours 0 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-RNG-398": {
    departureTime: "20:00",
    arrivalTime: "05:00",
    duration: "9 hours 0 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-RNG-751": {
    departureTime: "21:00",
    arrivalTime: "06:00",
    duration: "9 hours 0 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-SAT-250": {
    departureTime: "08:00",
    arrivalTime: "14:00",
    duration: "6 hours 0 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-SAT-774": {
    departureTime: "12:30",
    arrivalTime: "18:30",
    duration: "6 hours 0 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-SYL-102": {
    departureTime: "06:30",
    arrivalTime: "13:00",
    duration: "6 hours 30 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  },
  "DHK-TAN-329": {
    departureTime: "16:30",
    arrivalTime: "18:30",
    duration: "2 hours 0 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  }
}

const trains = await db.collection("trains").find({}).toArray()

for (const train of trains) {
  const code = train.code
  const sched = defaultSchedules[code] || {
    departureTime: "08:00",
    arrivalTime: "14:00",
    duration: "6 hours 0 minutes",
    runningDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  }

  await db.collection("trains").updateOne(
    { _id: train._id },
    { $set: { schedule: sched } }
  )
  console.log(`Updated schedule for ${code} (${train.name})`)
}

console.log("All trains updated successfully!")
await client.close()
