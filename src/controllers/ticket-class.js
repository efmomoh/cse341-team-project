
import { getAllTicketClasses
    as findAllTicketClasses
 } from "../models/ticket-class.js";

const getAllTicketClasses = async(req,res) => {
    try {
       const ticketClasses = await findAllTicketClasses();
       return res.status(200).json({"ticketClass": ticketClasses})
    } catch (error) {
        console.log("error fetching ticketclass", error);
        return res.status(500).json({message: "Internal server error"})
    }
   

}

export {getAllTicketClasses}