import mongoose,{Schema} from "mongoose"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"


const userSchema=new mongoose.Schema({

    username: String,
    fullName: String,
    email: String,
    password: String,
    profilePic: String,
    refreshToken: String,

    role: {
        type: String,
        enum: ["CIVILIAN", "MC_ADMIN", "SUPER_ADMIN"],
        default: "CIVILIAN"
    },

    municipalCorporationId: {
    type: Schema.Types.ObjectId,
    ref: "MunicipalCorporation",
    required: true
    },
},

    { timestamps: true }    
)


userSchema.pre("save", async function (next) {
    if(!this.isModified("password")) return null;                       //next();
    this.password = await bcrypt.hash(this.password, 10)
    //next()
})

userSchema.methods.isPasswordCorrect = async function(password){
    return await bcrypt.compare(password, this.password)
}

userSchema.methods.generateAccessToken = function(){
    return jwt.sign(
        {
            _id: this._id,
            email: this.email,
            username: this.username,
            fullName: this.fullName
        },
        process.env.ACCESS_TOKEN_SECRET,
        {
            expiresIn: process.env.ACCESS_TOKEN_EXPIRY
        }
    )
}
userSchema.methods.generateRefreshToken = function(){
    return jwt.sign(
        {
            _id: this._id,
            
        },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn: process.env.REFRESH_TOKEN_EXPIRY
        }
    )
}


export const User=mongoose.model("User",userSchema)