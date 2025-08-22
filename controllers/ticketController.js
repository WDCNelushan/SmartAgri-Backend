import Ticket from "../models/tickets.js"

//Create Ticket
export async function createTicket(req, res){
    try {
        const ticket = new Ticket(req.body);
        await ticket.savw();
        res.json({
            message: "Ticket created successfully"
        });
    }catch(error) {
        res.status(400).json({ message: error.message});
    }
}


//Get all tickets
export async function getTickets(req, res){
    try{
        const tickets = await Ticket.find();
        res.json({list: tickets});

    }catch (error){
        res.status(400).json({
            message: error.message
        });
    }
}

//Get ticket by Id
export async function getTicketById(req, res){
    try {
        const ticket = await Ticket.findById(req.params.ticketId);
        if(!ticket) return res.json({message: "Ticket not found"});
        res.json({ticket});
    }catch(error){
        res.status(400).json({message: error.message});
    }
}

//Update ticket
export async function updateTicket(req, res) {
    try {
        await Ticket.updateOne({ _id: req.params.ticketId }, req.body);
        res.json({ message: "Ticket updated successfully" });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
}


// Delete ticket
export async function deleteTicket(req, res) {
    try {
        await Ticket.deleteOne({ _id: req.params.ticketId });
        res.json({ message: "Ticket deleted successfully" });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
}
