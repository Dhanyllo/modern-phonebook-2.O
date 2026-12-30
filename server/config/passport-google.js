const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const db = require("../config/config.js");

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_REDIRECT_URI,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value?.toLowerCase() || null;
        const googleId = profile.id;
        const firstName = profile.name?.givenName || null;
        const otherNames = profile.name?.familyName || null;

        if (!email) {
          return done(new Error("Google account has no email"), null);
        }

        // 1. Look up an existing Google account by Google ID.
        const [googleUsers] = await db.query(
          `SELECT id, email, first_name, other_names, provider, provider_id
           FROM users
           WHERE provider = 'google' AND provider_id = ?
           LIMIT 1`,
          [googleId],
        );

        if (googleUsers.length > 0) {
          return done(null, googleUsers[0]);
        }

        // 2. Check whether the email already belongs to another account.
        const [emailUsers] = await db.query(
          `SELECT id, email, first_name, other_names, provider, provider_id
           FROM users
           WHERE email = ?
           LIMIT 1`,
          [email],
        );

        if (emailUsers.length > 0) {
          const existingUser = emailUsers[0];

          // Do not silently link a local account to Google.
          if (existingUser.provider !== "google") {
            return done(null, false);
          }

          // A Google account with a different provider ID needs investigation.
          if (existingUser.provider_id !== googleId) {
            return done(null, false);
          }

          return done(null, existingUser);
        }

        // 3. Create a new Google account.
        const [result] = await db.query(
          `INSERT INTO users (
            email,
            first_name,
            other_names,
            provider,
            provider_id,
            is_verified
          )
          VALUES (?, ?, ?, 'google', ?, true)`,
          [email, firstName, otherNames, googleId],
        );

        const user = {
          id: result.insertId,
          email,
          first_name: firstName,
          other_names: otherNames,
          provider: "google",
          provider_id: googleId,
          is_verified: true,
        };

        return done(null, user);
      } catch (err) {
        console.error("GoogleStrategy error:", err);
        return done(err, null);
      }
    },
  ),
);

module.exports = passport;
