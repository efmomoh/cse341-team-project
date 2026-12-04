import { getUserById,getAllUsers,updateUser,deleteUser } from "../models/users.js";
import { validationResult,body } from "express-validator";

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

const getAllUsersHandler = async(req,res)=> {
   try {
     if(req.session?.user?.role?.toLowerCase() === "admin"){
        const users = await getAllUsers();
        return res.status(200).json(users);
     }
     else if(req.session?.user?.role?.toLowerCase() === "customer"){
        const user = await getUserById(req.session.user.id);
        if(!user) return res.status(404).json({message: "User not found"});
        return res.status(200).json(user);
     }
     else{
      return res.status(403).json({message: "Unauthorized access"});
     }
   } catch (error) {
    console.log("An error occured",error);
    return res.status(500).json({message: "Internal Server error"});
   }
}

export {userAdminPageHandler,updateUserValidationRule,updateUserHandler, deleteUserHandler,getAllUsersHandler}