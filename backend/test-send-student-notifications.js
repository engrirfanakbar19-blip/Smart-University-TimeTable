const {
    sendStudentNotifications
} = require("./notification-scheduler");

const db = require("./database");

async function testStudentNotifications() {

    console.log("Testing student notification sending...\n");

    // Monday, December 14, 2026, at 10 AM Pakistan time
    const testDate = new Date("2026-12-14T05:00:00Z");

    // Mock sender: does not send real emails
    async function mockEmailSender(email) {

        console.log("Mock email recipient:", email.to);
        console.log("Mock email subject:", email.subject);

        return {
            id: "mock-message-001"
        };

    }

    try {

        const results = await sendStudentNotifications(
            testDate,
            mockEmailSender
        );

        console.log("\nNotification results:");
        console.log(results);

    } catch (error) {

        console.error("Test failed:", error.message);

    } finally {

        db.close();

    }

}

testStudentNotifications();