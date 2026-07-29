import {Schema, model} from 'mongoose';

const otpSchema = new Schema({

    email:{
        type: String,
        required:true,
        unique:true
    },
    otp:{
        type: String,
        required:true
    },
    verified:{
        type: Boolean,
        default: false
    },
    attempts:{
        type: Number,
        default: 0
    },
    createdAt:{
        type: Date,
        default: Date.now,
        expires: 600
    }
},
{
    strict: "throw",
    // versionKey: false
}
)

const OTP = model("OTP", otpSchema);

export default OTP;