const {
    startNotificationScheduler
} = require("./notification-scheduler");

console.log("Testing scheduler startup...\n");

startNotificationScheduler();

console.log("\nScheduler startup test completed.");

require("./database").close();