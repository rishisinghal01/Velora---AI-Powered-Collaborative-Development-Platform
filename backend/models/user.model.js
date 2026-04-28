import mongoose from "mongoose";
import bcrypt from "bcrypt"; // ✅ native bcrypt
import jwt from "jsonwebtoken";

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  password: { type: String, select: false },
  xp: { type: Number, default: 0 },
  solvedProblems: { type: [String], default: [] }
});

// Static method to hash password
userSchema.statics.hashPassword = async function(pass) {
  return await bcrypt.hash(pass, 10);
};

// Instance method to compare password
userSchema.methods.isValidPassword = async function(pass) {
  return await bcrypt.compare(pass, this.password);
};

// Instance method to generate JWT
userSchema.methods.generateJWT = function() {
  return jwt.sign({ email: this.email, id: this._id }, process.env.JWT_SECRET, { expiresIn: "24h" });
};

const User = mongoose.model("User", userSchema);
export default User;
