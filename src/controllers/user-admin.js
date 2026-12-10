import {
  getUserById,
  getPaginatedUsers,
  updateUser,
  deleteUser
} from "../models/users.js";
import { validationResult, body, query } from "express-validator";

const ALLOWED_ROLES = ["all", "admin", "customer"];
const ALLOWED_SORTS = ["username", "email", "name", "createdAt"];
const ALLOWED_ORDERS = ["asc", "desc"];

const getUsersValidationRule = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("page must be a positive integer")
    .toInt(),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("limit must be an integer between 1 and 100")
    .toInt(),
  query("sort")
    .optional()
    .isIn(ALLOWED_SORTS)
    .withMessage(`sort must be one of: ${ALLOWED_SORTS.join(", ")}`),
  query("order")
    .optional()
    .isIn(ALLOWED_ORDERS)
    .withMessage("order must be either 'asc' or 'desc'"),
  query("role")
    .optional()
    .trim()
    .toLowerCase()
    .isIn(ALLOWED_ROLES)
    .withMessage(`role must be one of: ${ALLOWED_ROLES.join(", ")}`),
  query("search")
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage("search must be 100 characters or fewer")
];

const updateUserValidationRule = [
  body("name").optional().trim().notEmpty().withMessage("Name cannot be empty"),
  body("username").optional().trim().notEmpty().withMessage("username cannot be empty"),
  body("email").optional().trim().notEmpty().isEmail().withMessage("Please provide a valid email ")
];

const userAdminPageHandler = (req, res) => {
  try {
    return res.render("auth/user-admin-page", { title: "Admin page" });
  } catch (error) {
    console.error("An error occured", error);
    return res.render("errors/500", { title: "Failed to load" });
  }
};

const updateUserHandler = async (req, res) => {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array() });
    }

    const allowedUpdate = {};
    const userId = req.params.id;

    if (!userId) {
      return res.status(400).json({ message: "Invalid user id" });
    }

    if (userId !== req.session.user.id && req.session.user.role.toLowerCase() !== "admin") {
      return res.status(403).json({ message: "User is unauthorized" });
    }

    if (req.body.name !== undefined) {
      allowedUpdate.name = req.body.name;
    }

    if (req.body.username !== undefined) {
      allowedUpdate.username = req.body.username;
    }

    if (req.body.email !== undefined) {
      allowedUpdate.email = req.body.email;
    }

    const updatedUser = await updateUser(userId, allowedUpdate);

    if (!updatedUser) return res.status(404).json({ message: "User not found" });
    return res.status(200).json(updatedUser);
  } catch (error) {
    console.error("An error occured", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const deleteUserHandler = async (req, res) => {
  try {
    const userId = req.params.id;

    if (!userId) {
      return res.status(400).json({ message: "userId not provided" });
    }

    if (userId !== req.session.user.id && req.session.user.role.toLowerCase() !== "admin") {
      return res.status(403).json({ message: "User is unauthorized" });
    }

    const deletedUser = await deleteUser(userId);
    console.log("Deleted user:", deletedUser);
    if (!deletedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(203).json(deletedUser);
  } catch (error) {
    console.error("An error occured", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const getAllUsersHandler = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array() });
    }

    const roleSession = req.session?.user?.role?.toLowerCase();
    const parsedPage = Number(req.query.page);
    const parsedLimit = Number(req.query.limit);
    const page = Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
    const limit =
      Number.isInteger(parsedLimit) && parsedLimit >= 1 && parsedLimit <= 100
        ? parsedLimit
        : 10;
    const sort = req.query.sort ?? "username";
    const order = req.query.order ?? "asc";
    const roleFilter = req.query.role;
    const search = req.query.search;

    if (roleSession === "admin") {
      const result = await getPaginatedUsers({
        page,
        limit,
        sort,
        order,
        role: roleFilter,
        search,
        isAdmin: true
      });
      return res.status(200).json(result);
    }

    if (roleSession === "customer") {
      const user = await getUserById(req.session.user.id);
      if (!user) return res.status(404).json({ message: "User not found" });

      const matchesRole = !roleFilter || roleFilter === "all" || user.role?.name?.toLowerCase() === roleFilter;
      const trimmedSearch = typeof search === "string" ? search.trim().toLowerCase() : "";
      const matchesSearch =
        !trimmedSearch ||
        [user.name, user.username, user.email].some(
          (val) => typeof val === "string" && val.toLowerCase().includes(trimmedSearch)
        );

      const users = matchesRole && matchesSearch ? [user] : [];
      const totalItems = users.length;
      const totalPages = totalItems === 0 ? 0 : 1;

      return res.status(200).json({
        users,
        pagination: {
          page: 1,
          limit,
          totalItems,
          totalPages
        }
      });
    }

    return res.status(403).json({ message: "Unauthorized access" });
  } catch (error) {
    console.log("An error occured", error);
    return res.status(500).json({ message: "Internal Server error" });
  }
};

export {
  userAdminPageHandler,
  getUsersValidationRule,
  updateUserValidationRule,
  updateUserHandler,
  deleteUserHandler,
  getAllUsersHandler
};