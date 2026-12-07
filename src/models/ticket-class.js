import { getDb } from "../db/connect.js";0

const getAllTicketClasses = async() => {
    const db = getDb()
   return await db.collection('ticketClasses').find({}).toArray();
}

export {getAllTicketClasses}