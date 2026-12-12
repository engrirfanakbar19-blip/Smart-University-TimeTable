
const { google } = require("googleapis");
const path = require("path");

// Load environment variables
require("dotenv").config({
    path: path.join(__dirname, ".env")
});

// Gmail sending permission
const SCOPES = [
    "https://www.googleapis.com/auth/gmail.send"
];

// Create OAuth2 client
const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
);

// Generate Google authorization URL
function getAuthorizationUrl(state) {

    return oauth2Client.generateAuthUrl({

        access_type: "offline",

        scope: SCOPES,

        prompt: "consent",

        state: state

    });

}

// Exchange authorization code for tokens
async function getTokensFromCode(code) {

    const { tokens } = await oauth2Client.getToken(code);

    return tokens;

}

// Export OAuth functions
module.exports = {
    oauth2Client,
    getAuthorizationUrl,
    getTokensFromCode
};
