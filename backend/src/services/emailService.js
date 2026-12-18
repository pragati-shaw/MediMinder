import nodemailer from "nodemailer";

// Sender account, read from .env. Created once and reused for every email.
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

// Sends a reminder email to the address the user registered with
export async function sendReminderEmail({ user, medicine, time }) {
    await transporter.sendMail({
        from: `"MediMinder" <${process.env.SMTP_USER}>`,
        to: user.email,
        subject: `Reminder: ${medicine.name}`,
        text: `Hi ${user.name},\n\nThis is a reminder to take ${medicine.name}${medicine.dose ? ` (${medicine.dose})` : ""
            } at ${time}.\n\nYou didn't respond to the reminder in the app. If you've already taken it, you can ignore this message.\n\nMediMinder supports medicine tracking and reminders. It does not replace medical advice.`,
    });
}