// import { client } from "../config/db.js";
import Directory from "../models/directoryModels.js";
import User from "../models/UserModel.js";
import mongoose, { Schema } from "mongoose";
import crypto, { pbkdf2, pbkdf2Sync, sign } from "crypto"
import { buffer } from "stream/consumers";
import Session from "../models/SessionModel.js";
import OTP from "../models/otpModel.js";

// export const secretKey = "anuprabh"

export const registerUser = async (req, res, next) => {
  const { name, email, password } = req.body;
  // const db = req.db;

  // const hashedPassword = crypto.createHash("sha256").update(password).digest("hex") // basic hashing using hmac
  // const salt = crypto.randomBytes(16)
  // const hashedPassword = pbkdf2Sync(password,salt,100000,32,"sha256")
  // const salt = await bcrypt.genSalt(12)

  const existingUser = await User.findOne({ email }).lean();
  if (existingUser) {
    return res.status(409).json({ message: "User already exists" });
  }

  // the email must have been confirmed through /auth/send-otp + /auth/verify-otp
  const verifiedOtp = await OTP.findOne({ email, verified: true }).lean();
  if (!verifiedOtp) {
    return res.status(403).json({ message: "Email not verified. Please verify the OTP first" });
  }

  const session = await mongoose.startSession();

  try {
    const rootDirId = new mongoose.Types.ObjectId();
    const userId = new mongoose.Types.ObjectId();

    session.startTransaction();
    // const dirCollection = db.collection("directories");
    await Directory.insertOne(
      {
        _id: rootDirId,
        name: `root-${email}`,
        parentDirId: null,
        userId: userId,
      },
      { session }
    );

    await User.insertOne(
      {
        _id: userId,
        name,
        email,
        password,
        rootDirId: rootDirId,
      },
      { session }
    );

    // consume the OTP so the same verification can't be replayed
    await OTP.deleteOne({ email }, { session });

    await session.commitTransaction();

    return res.status(201).json({
      message: "User Created",
      user: {
        id: userId,
        name,
        email,
        rootDirId,
      },
    });
  } catch (err) {
    if (session.inTransaction()) {
    //  console.dir(err.errorResponse.errInfo.details, { depth: null });
      await session.abortTransaction();
    }
    if (err.code === 121) {
      return res.status(400).json({ error: "Data validation failed. Please check your input." });
    }
    else if(err.code === 11000){
      if(err.keyValue.email){
        return res.status(409).json({ message: "User already exists" });
      }
    }
    else{
    next(err);
    }
  } finally {
    await session.endSession();
  }
};

export const loginUser = async (req, res) => {
  const { email, password } = req.body;
  // const db = req.db;
  const user = await User.findOne({ email});
  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  // const enteredPasswordhash = crypto.createHash("sha256").update(password).digest("hex")
  // const [salt , savedHashedPassword] = user.password.split('.')
  // const enteredPasswordhash = pbkdf2Sync(password,Buffer.from(salt,"base64url"),100000,32,"sha256").toString("base64url")
  // console.log(enteredPasswordhash);
  // console.log(savedHashedPassword);

  const isPasswordValid = await user.comparePassword(password)

  if(!isPasswordValid){
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const existingSessions = await Session.find({userId: user._id})
  // console.log(existingSessions.length);
  if(existingSessions.length >= 2){
    await existingSessions[0].deleteOne()
  }

  const session = await Session.create({userId: user._id})

  // const cookiePayload = JSON.stringify({
  //   id: user._id.toString(),
  //   expiry: Math.round(Date.now()/1000 + 60 * 60 * 24 * 7).toString()
  // })
  // console.log(cookiePayload);

  // const signature = crypto.createHash("sha256").update(secretKey).update(cookiePayload).update(secretKey).digest("base64url")
  //basically this is not signature but a hmac. there is btter method to generate hmac as crypto.createHmac("sha256",secretKey).update(path).digest("hex")

  // const signedCookiePayload = `${Buffer.from(cookiePayload).toString("base64url")}.${signature}`
  res.cookie("sid", session.id,  {
    httpOnly: true,
    signed : true,
    sameSite: "Lax",
    maxAge: 24 * 60 * 60 * 1000 * 7, // 7 day
  });
  res.json({ message: "Login successful" });
};

export const getCurrentUser = (req, res) => {
  res.status(200).json({
    name: req.user.name,
    email: req.user.email,
  });
};

export const logoutUser = async(req, res) => {
  const {sid} = req.signedCookies
  await Session.findByIdAndDelete(sid)
  res.clearCookie("sid");
  res.status(201).end();
};
export const logoutAllUser = async(req, res) => {
  const {sid} = req.signedCookies
  const session = await Session.findById(sid)
  await Session.deleteMany({userId:session.userId})
  res.clearCookie("sid");
  res.status(201).end();
};
