import { getUserById,getAllUsers,getPaginatedUsers,updateUser,deleteUser } from "../models/users.js";
import { validationResult,body } from "express-validator";

const ALLOWED_USER_SORT_FIELDS = ['username', 'name', 'email', 'createdAt'];
const ALLOWED_SORT_ORDERS = ['asc', 'desc'];
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

function parsePaginationQuery(query) {
    const errors = [];

    let page = DEFAULT_PAGE;
    if (query.page !== undefined) {
        const parsedPage = Number(query.page);
        if (!Number.isInteger(parsedPage) || parsedPage < 1) {
            errors.push('Query parameter "page" must be a positive integer starting at 1.');
        } else {
            page = parsedPage;
        }
    }

    let limit = DEFAULT_LIMIT;
    if (query.limit !== undefined) {
        const parsedLimit = Number(query.limit);
        if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > MAX_LIMIT) {
            errors.push(`Query parameter "limit" must be an integer between 1 and ${MAX_LIMIT}.`);
        } else {
            limit = parsedLimit;
        }
    }

    let sort = 'username';
    if (query.sort !== undefined) {
        const candidateSort = String(query.sort).trim();
        if (!ALLOWED_USER_SORT_FIELDS.includes(candidateSort)) {
            errors.push(`Query parameter "sort" must be one of: ${ALLOWED_USER_SORT_FIELDS.join(', ')}.`);
        } else {
            sort = candidateSort;
        }
    }

    let order = 'asc';
    if (query.order !== undefined) {
        const candidateOrder = String(query.order).trim().toLowerCase();
        if (!ALLOWED_SORT_ORDERS.includes(candidateOrder)) {
            errors.push('Query parameter "order" must be either "asc" or "desc".');
        } else {
            order = candidateOrder;
        }
    }

    return { errors, params: { page, limit, sort, order } };
}

const updateUserValidationRule = [
    body("name").optional().trim().notEmpty().withMessage("Name cannot be empty"),
    body("username").optional().trim().notEmpty().withMessage("username cannot be empty"),
    body("email").optional().trim().notEmpty().isEmail().withMessage("Please provide a valid email ")
]

const userAdminPageHandler = (req,res) => {
 try {

    return res.render('auth/user-admin-page', {title: "Admin page"});
 } catch (error) {
    console.error("An error occured",error)
    return res.render("errors/500", {title: "Failed to load"})
 }
};

const updateUserHandler = async(req,res) => {

  try {
    const errors = validationResult(req);

    if(!errors.isEmpty()){
       return res.status(400).json({message: errors.array()})
    }

    const allowedUpdate = {};

    const userId = req.params.id;

    if(!userId){
        return res.status(400).json({message: "Invalid user id"});
    }
    
    if(userId !== req.session.user.id && req.session.user.role.toLowerCase() !== "admin"){
      return res.status(403).json({message: "User is unauthorized"});
    }

    if(req.body.name !== undefined){
      allowedUpdate.name = req.body.name;
    }

    if(req.body.username !== undefined){
      allowedUpdate.username = req.body.username;
    }

  if(req.body.email !== undefined){
    allowedUpdate.email = req.body.email;
  }

  const updatedUser = await updateUser(userId,allowedUpdate);

  if(!updatedUser) return res.status(404).json({message:"User not found"});
  return res.status(200).json(updatedUser);

  } catch (error) {
    console.error("An error occured",error);
    return res.status(500).json({message: "Internal server error"});
  }
}

const deleteUserHandler = async(req,res) => {
   try {
    const userId = req.params.id;

    if(!userId){
        return res.status(400).json({message: "userId not provided"});
    }
     if(userId !== req.session.user.id && req.session.user.role.toLowerCase() !== "admin"){
        return res.status(403).json({message: "User is unauthorized"});
     }

    const deletedUser = await deleteUser(userId)
    console.log("Deleted user:",deletedUser);
    if(!deletedUser){
       return res.status(404).json({message: "User not found"});
    }

    return res.status(203).json(deletedUser);

   } catch (error) {
     console.error("An error occured",error);
     return res.status(500).json({message: "Internal server error"});
   }
}

const getAllUsersHandler = async (req, res) => {
    try {
        const roleName = req.session?.user?.role?.toLowerCase();

        if (!roleName) {
            return res.status(403).json({ message: 'Unauthorized access' });
        }

        const { errors, params } = parsePaginationQuery(req.query);
        if (errors.length > 0) {
            return res.status(400).json({
                message: 'Invalid query parameters.',
                errors
            });
        }

        if (roleName === 'admin') {
            const result = await getPaginatedUsers(params);
            return res.status(200).json(result);
        }

        if (roleName === 'customer') {
            const user = await getUserById(req.session.user.id);
            if (!user) {
                return res.status(404).json({ message: 'User not found' });
            }

            return res.status(200).json({
                users: [user],
                pagination: {
                    page: 1,
                    limit: params.limit,
                    totalItems: 1,
                    totalPages: 1
                }
            });
        }

        return res.status(403).json({ message: 'Unauthorized access' });
    } catch (error) {
        console.error('An error occurred in getAllUsersHandler:', error);
        return res.status(500).json({ message: 'Internal Server error' });
    }
};

export {userAdminPageHandler,updateUserValidationRule,updateUserHandler, deleteUserHandler,getAllUsersHandler}