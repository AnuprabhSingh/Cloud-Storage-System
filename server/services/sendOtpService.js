import { Resend } from "resend";
import OTP from "../models/otpModel.js";

const resend = new Resend(process.env.RESEND_API_KEY);

function generateOtp() {
    return Math.floor(1000 + Math.random() * 9000).toString();
}

export default async function sendOtp(email) {
    const otp = generateOtp();

    // upsert so a resend overwrites the previous code and resets the 10 min TTL
    await OTP.findOneAndUpdate(
        { email },
        { email, otp, verified: false, attempts: 0, createdAt: new Date() },
        { upsert: true }
    );

    const { data, error } = await resend.emails.send({
        from: "Storage App <contact@crateforge.dev>",
        to: email,
        subject: "Your OTP code",
        html: `<strong>Your OTP is ${otp}</strong>`,
    });

    if (error) {
        throw new Error(error.message || "Failed to send OTP email");
    }

    return { success: true, message: "OTP sent successfully", data };
}
