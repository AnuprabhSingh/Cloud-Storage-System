import {Schema, model} from 'mongoose';
import bcrypt from 'bcrypt';

const userSchema = new Schema({

    name:{
        type: String,
        required: true,
        minlength: [3,'name field should a string with at least three characters']
    },
    email:{
        type: String,
        required: true,
        match: [/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,'Please enter a valid email address'],
        unique: true
    },
    password:{
        type: String,
        required: true,
        minlength: [2,'password field should a string with at least two characters']
    },
    rootDirId:{
        type: Schema.Types.ObjectId,
        ref: "Directory",
    }
},
{
    strict: "throw",
    // versionKey: false
}
)

userSchema.pre("save", async function (next) {
    if (!this.isModified("password")) {
        return next();
    }
    this.password = await bcrypt.hash(this.password, 12);
    
});

userSchema.methods.comparePassword = function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

const User = model("User", userSchema);

export default User;