const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,

  auth: {
    user: process.env.NODEMAILER_EMAIL_ADDRESS,
    pass: process.env.APP_PASSWORD,
  },

  connectionTimeout: 20000,
  greetingTimeout: 15000,
  socketTimeout: 30000,
});

transporter
  .verify()
  .then(() => {
    console.log("SMTP server is ready to send emails.");
  })
  .catch((error) => {
    console.error("SMTP verification failed:", {
      code: error.code,
      command: error.command,
      message: error.message,
    });
  });

module.exports = transporter;
