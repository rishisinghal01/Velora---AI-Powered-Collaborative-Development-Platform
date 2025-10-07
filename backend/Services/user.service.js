import userModel from "../models/user.model.js";

const createUser = async ({ email, password }) => {
  if (!email || !password) {
    throw new Error("Email and Password are required");
  }

  // Use the static hashPassword method from user model
  const hashedPassword = await userModel.hashPassword(password);

  // Create and save user
  const user = await userModel.create({
    email,
    password: hashedPassword
  });

  return user;
};
const getAllUsers=async({userid})=>{
  const users=await userModel.find({
    _id:{$ne:userid}
  });
  return users;
}
export default { createUser,getAllUsers }; // ✅ default export
