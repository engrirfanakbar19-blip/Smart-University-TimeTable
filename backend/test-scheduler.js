const {
    hasNotificationBeenSent,
    recordNotificationSent
} = require("./notification-scheduler");

// Test notification information
const testNotification = {
    lectureId: 3,
    notificationType: "test_notification",
    notificationDate: "2026-12-12",
    recipientEmail: "test@example.com"
};

console.log("Testing notification tracking...\n");

// Check before recording
const beforeRecording = hasNotificationBeenSent(
    testNotification.lectureId,
    testNotification.notificationType,
    testNotification.notificationDate,
    testNotification.recipientEmail
);

console.log(
    "Already sent before recording:",
    beforeRecording
);

// Record test notification
recordNotificationSent(
    testNotification.lectureId,
    testNotification.notificationType,
    testNotification.notificationDate,
    testNotification.recipientEmail
);

// Check after recording
const afterRecording = hasNotificationBeenSent(
    testNotification.lectureId,
    testNotification.notificationType,
    testNotification.notificationDate,
    testNotification.recipientEmail
);

console.log(
    "Already sent after recording:",
    afterRecording
);

// Attempt to record the same notification again
const duplicateResult = recordNotificationSent(
    testNotification.lectureId,
    testNotification.notificationType,
    testNotification.notificationDate,
    testNotification.recipientEmail
);

console.log(
    "Duplicate record inserted:",
    duplicateResult.changes
);

// Close database connection
require("./database").close();