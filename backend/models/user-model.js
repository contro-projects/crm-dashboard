import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const COMMON_WEAK_PASSWORDS = [
    "password", "password1", "password123", "12345678", "123456789",
    "1234567890", "qwerty123", "qwertyuiop", "iloveyou", "admin1234",
    "letmein1", "welcome1", "monkey123", "dragon12", "master12",
];

const validatePassword = (password) => {
    if (password.length < 8) return "Password must be at least 8 characters long";
    if (password.length > 64) return "Password must be no more than 64 characters long";
    if (COMMON_WEAK_PASSWORDS.includes(password.toLowerCase())) return "Password is too common";
    return null;
};

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: [true, "Name is required"] },
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
        },
        password: {
            type: String,
            required: [true, "Password is required"],
            minLength: [8, "Password must be at least 8 characters"],
            maxLength: [64, "Password must be no more than 64 characters"],
            validate: {
                validator: function (value) {
                    if (value.startsWith("$2")) return true;
                    return validatePassword(value) === null;
                },
                message: (props) => validatePassword(props.value) || "Invalid password",
            },
        },
        role: {
            type: String,
            enum: ["user", "admin"],
            default: "user",
        },
        company: { type: String, default: "" },
        avatar: { type: String, default: "" },
        isActive: { type: Boolean, default: true },
        lastLogin: { type: Date, default: null },
    },
    { timestamps: true }
);

userSchema.pre("save", async function (next) {
    if (!this.isModified("password")) return next();
    const error = validatePassword(this.password);
    if (error) return next(new Error(error));
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (err) {
        next(err);
    }
});

userSchema.methods.comparePassword = async function (password) {
    return bcrypt.compare(password, this.password);
};

const User = mongoose.model("User", userSchema);
export default User;