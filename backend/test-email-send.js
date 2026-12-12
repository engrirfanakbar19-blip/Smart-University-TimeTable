
const {
    sendEmail
} = require("./email-service");

require("dotenv").config();

async function testEmailSending() {

    try {

        console.log("Preparing test email...");

        const result = await sendEmail({

            // Send only to the authorized Gmail account
            to: process.env.GOOGLE_USER_EMAIL,

            subject: "Smart University Timetable - Test Email",

            text:
                "Congratulations! Your Smart University Timetable application successfully sent an email using the Gmail API."

        });

        console.log("Test email sent successfully!");

        console.log("Message ID:", result.id);

    } catch (error) {

        console.error(
            "Test email failed:",
            error.message
        );

    }

}

testEmailSending();
