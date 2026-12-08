// src/models/users.js

import bcrypt from 'bcrypt';
import Role from './schemas/roles.js';
import User from './schemas/users.js';

// Create a new user account
export async function createUser(name, username, email, password) {

    const customerRole = await Role.findOne({
        name: 'customer'
    });

    if (!customerRole) {
        throw new Error('Default customer role not found.');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
        name,
        username: username.trim().toLowerCase(),
        email: email.trim().toLowerCase(),
        passwordHash,
        role: customerRole._id
    });

    return user._id.toString();
}

// Find a user by their email address.
// Include the password hash for password verification.
export async function findUserByEmail(email) {

    return User.findOne({
        email: email.trim().toLowerCase()
    })
        .select('+passwordHash') // This is essential because the schema excludes password hashes by default. Without it, login password verification will not work
        .populate('role');
}

// Find a user by username
export async function findUserByUsername(username) {

    return User.findOne({
        username: username.trim().toLowerCase()
    });
}

// Verify a submitted password
export async function verifyPassword(password, passwordHash) {

    return bcrypt.compare(password, passwordHash);
}

// get all users
export async function getAllUsers(){
    return User.find({}).populate('role').select('-passwordHash').lean();
}

// get user by id
export async function getUserById(userId){
    return User.findOne({_id: userId}).populate('role').select('-passwordHash').lean();
}

// update user info
export async function updateUser(userId, userData){
  return User.findByIdAndUpdate(userId,userData,{new: true,runValidators: true}).populate('role').select('-passwordHash').lean();
}

// delete user info
export async function deleteUser(userId){
    return User.findByIdAndDelete(userId);
}