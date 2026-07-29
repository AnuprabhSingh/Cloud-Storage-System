import OTP from "../models/otpModel.js";
import User from "../models/UserModel.js";
import sendOtp from "../services/sendOtpService.js";

const MAX_ATTEMPTS = 5;

export const sendOtpHandler = async (req, res, next) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }

  try {
    const existingUser = await User.findOne({ email }).lean();
    if (existingUser) {
      return res.status(409).json({ message: "User already exists" });
    }

    await sendOtp(email);

    return res.status(200).json({ message: "OTP sent successfully" });
  } catch (err) {
    next(err);
  }
};

export const verifyOtpHandler = async (req, res, next) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return res.status(400).json({ message: "Email and OTP are required" });
  }

  try {
    const otpDoc = await OTP.findOne({ email });

    // no doc means it was never sent, or the 10 min TTL already removed it
    if (!otpDoc) {
      return res.status(400).json({ message: "OTP expired. Please request a new one" });
    }

    if (otpDoc.attempts >= MAX_ATTEMPTS) {
      await otpDoc.deleteOne();
      return res.status(429).json({ message: "Too many attempts. Please request a new OTP" });
    }

    if (otpDoc.otp !== otp) {
      otpDoc.attempts += 1;
      await otpDoc.save();
      return res.status(400).json({ message: "Invalid OTP" });
    }

    otpDoc.verified = true;
    await otpDoc.save();

    return res.status(200).json({ message: "OTP verified successfully" });
  } catch (err) {
    next(err);
  }
};
