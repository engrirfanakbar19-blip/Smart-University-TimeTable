
process.env.NOTIFICATIONS_ENABLED = "true";

const {
    sendTeacherReminders,
    hasNotificationBeenSent
} = require("./notification-scheduler");

const db = require("./database");

async function testNotificationFailure() {

    console.log("Testing notification failure handling...\n");

    // Thursday, December 31, 2099, at 7 AM Pakistan time
    const testDate = new Date("2099-12-31T02:00:00Z");

    const notificationDate = "2099-12-31";
    const teacherEmail = "noman@gmail.com";

    // Mock sender that simulates an email failure
    async function failingEmailSender() {
        throw new Error("Simulated email sending failure");
    }

    // Mock sender that simulates a successful email
    async function successfulEmailSender(email) {

        console.log("Retrying reminder:");
        console.log("Subject:", email.subject);

        return {
            id: "mock-retry-message-001"
        };

    }

    try {

        // First attempt: simulate failure
        await sendTeacherReminders(
            "today",
            testDate,
            failingEmailSender
        );

        const recordedAfterFailure = hasNotificationBeenSent(
            9,
            "teacher_today_reminder",
            notificationDate,
            teacherEmail
        );

        console.log(
            "\nRecorded after failure:",
            recordedAfterFailure
        );

        // Second attempt: simulate successful retry
        await sendTeacherReminders(
            "today",
            testDate,
            successfulEmailSender
        );

        const recordedAfterRetry = hasNotificationBeenSent(
            9,
            "teacher_today_reminder",
            notificationDate,
            teacherEmail
        );

        console.log(
            "\nRecorded after successful retry:",
            recordedAfterRetry
        );

    } catch (error) {

        console.error("Test failed:", error.message);

    } finally {

        db.close();

    }

}

testNotificationFailure();
