
const fs = require("fs");
const path = require("path");
const { google } = require("googleapis");

const {
    oauth2Client
} = require("./gmail-oauth");

// Load environment variables
require("dotenv").config({
    path: path.join(__dirname, ".env")
});

// OAuth token file location
const tokenPath = path.join(
    __dirname,
    ".tokens.json"
);

// Get authenticated Gmail client
function getGmailClient() {

    if (!fs.existsSync(tokenPath)) {
        throw new Error(
            "Gmail is not authorized. Visit /auth/google first."
        );
    }

    const tokens = JSON.parse(
        fs.readFileSync(tokenPath, "utf8")
    );

    if (!tokens.refresh_token) {
        throw new Error(
            "Refresh token missing. Authorize Gmail again."
        );
    }

    oauth2Client.setCredentials(tokens);

    return google.gmail({
        version: "v1",
        auth: oauth2Client
    });
}

// Verify Gmail OAuth2 authentication
async function verifyEmailConnection() {

    try {

        // Load saved OAuth credentials
        getGmailClient();

        // Obtain a valid access token
        const accessToken = await oauth2Client.getAccessToken();

        if (!accessToken.token) {
            throw new Error(
                "Unable to obtain Gmail access token."
            );
        }

        console.log(
            "Gmail OAuth2 authentication successful!"
        );

        return true;

    } catch (error) {

        console.error(
            "Gmail authentication failed:",
            error.message
        );

        return false;

    }

}

// Send email using Gmail API
async function sendEmail({ to, subject, text, html }) {

    const gmail = getGmailClient();

    const safeSubject = (subject || "")
        .replace(/[\r\n]/g, " ");

    const safeTo = (to || "")
        .replace(/[\r\n]/g, "");

    const sender = process.env.GOOGLE_USER_EMAIL;

    const boundary = "timetable_email_boundary";

    let message = [
        `From: ${sender}`,
        `To: ${safeTo}`,
        `Subject: =?UTF-8?B?${Buffer.from(safeSubject).toString("base64")}?=`,
        "MIME-Version: 1.0"
    ];

    if (text && html) {

        message.push(
            `Content-Type: multipart/alternative; boundary="${boundary}"`,
            "",
            `--${boundary}`,
            'Content-Type: text/plain; charset="UTF-8"',
            "",
            text,
            `--${boundary}`,
            'Content-Type: text/html; charset="UTF-8"',
            "",
            html,
            `--${boundary}--`
        );

    } else if (html) {

        message.push(
            'Content-Type: text/html; charset="UTF-8"',
            "",
            html
        );

    } else {

        message.push(
            'Content-Type: text/plain; charset="UTF-8"',
            "",
            text || ""
        );

    }

    const rawMessage = Buffer
        .from(message.join("\r\n"))
        .toString("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");

    try {

        const response = await gmail.users.messages.send({

            userId: "me",

            requestBody: {
                raw: rawMessage
            }

        });

        console.log(
            "Email sent successfully:",
            response.data.id
        );

        return response.data;

    } catch (error) {

        console.error(
            "Gmail API email sending failed:",
            error.message
        );

        throw error;

    }

}

// Export email functions
module.exports = {
    verifyEmailConnection,
    sendEmail
};
