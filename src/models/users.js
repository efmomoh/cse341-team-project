// src/models/users.js

import bcrypt from 'bcrypt';
import Role from './schemas/roles.js';
import User from './schemas/users.js';

const ALLOWED_SORT_FIELDS = {
    username: 'username',
    email: 'email',
    name: 'name',
    createdAt: 'createdAt'
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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

// Get paginated users with optional role filter and keyword search
export async function getPaginatedUsers({
    page = 1,
    limit = 10,
    sort = 'username',
    order = 'asc',
    role,
    search,
    currentUserId,
    isAdmin = true
} = {}) {
    const filter = {};

    if (!isAdmin && currentUserId) {
        filter._id = currentUserId;
    }

    if (role && role !== 'all') {
        const roleDoc = await Role.findOne({
            name: role.trim().toLowerCase()
        }).lean();

        if (!roleDoc) {
            return {
                users: [],
                pagination: {
                    page,
                    limit,
                    totalItems: 0,
                    totalPages: 0
                }
            };
        }

        filter.role = roleDoc._id;
    }

    const trimmedSearch = typeof search === 'string' ? search.trim() : '';
    if (trimmedSearch) {
        const pattern = new RegExp(escapeRegex(trimmedSearch), 'i');
        filter.$or = [
            { name: pattern },
            { username: pattern },
            { email: pattern }
        ];
    }

    const sortField = ALLOWED_SORT_FIELDS[sort] || 'username';
    const sortDirection = order === 'desc' ? -1 : 1;
    const sortSpec = {
        [sortField]: sortDirection,
        _id: sortDirection
    };

    const skip = (page - 1) * limit;

    const [users, totalItems] = await Promise.all([
        User.find(filter)
            .populate('role')
            .select('-passwordHash')
            .sort(sortSpec)
            .skip(skip)
            .limit(limit)
            .lean(),
        User.countDocuments(filter)
    ]);

    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);

    return {
        users,
        pagination: {
            page,
            limit,
            totalItems,
            totalPages
        }
    };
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

const ALLOWED_SORT_FIELDS = new Set(['username', 'name', 'email', 'createdAt', 'updatedAt']);

// Get paginated users with sorting and uniform pagination metadata
export async function getPaginatedUsers({
    page = 1,
    limit = 10,
    sort = 'username',
    order = 'asc'
} = {}) {
    const safeSortField = ALLOWED_SORT_FIELDS.has(sort) ? sort : 'username';
    const sortDirection = order === 'desc' ? -1 : 1;

    // Tie-breaker by _id ensures deterministic ordering across pages
    const sortSpec = { [safeSortField]: sortDirection, _id: 1 };
    const skip = (page - 1) * limit;

    const [users, totalItems] = await Promise.all([
        User.find({})
            .populate('role')
            .select('-passwordHash')
            .sort(sortSpec)
            .skip(skip)
            .limit(limit)
            .lean(),
        User.countDocuments({})
    ]);

    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);

    return {
        users,
        pagination: {
            page,
            limit,
            totalItems,
            totalPages
        }
    };
}