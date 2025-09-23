import User from '../models/users.js';
import Order from '../models/order.js';

// Get available drivers with filtered information
export async function getAvailableDrivers(req, res) {
    try {
        // Get query parameters with defaults
        const limit = parseInt(req.query.limit) || 10;
        const available = req.query.available === 'true';
        const district = req.query.district;

        // Base query to find drivers
        let query = {
            role: 'driver',
            isBlocked: false
        };

        // Add district filter if specified
        if (district) {
            query.district = district;
        }

        // Find drivers matching criteria
        let drivers = await User.find(query)
            .select('name district phone profilePic driverDetails')
            .limit(limit);

        // If available=true, filter for available drivers and exclude busy ones
        if (available) {
            // Filter by driver availability status
            drivers = drivers.filter(driver => driver.driverDetails?.isAvailable);

            // Get busy drivers from orders
            const busyDriverIds = await Order.distinct('driverId', {
                deliveryStatus: { $in: ['pending_pickup', 'picked_up', 'in_transit'] }
            });

            // Remove busy drivers
            drivers = drivers.filter(driver => !busyDriverIds.includes(driver._id.toString()));
        }

        res.status(200).json({
            success: true,
            count: drivers.length,
            drivers: drivers.map(driver => ({
                id: driver._id,
                name: driver.name,
                district: driver.district,
                phone: driver.phone,
                profilePic: driver.profilePic,
                isAvailable: driver.driverDetails?.isAvailable ?? false,
                vehicles: driver.driverDetails?.vehicles?.map(vehicle => ({
                    vehicleType: vehicle.vehicleType,
                    numberPlate: vehicle.numberPlate
                })) || []
            }))
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching available drivers",
            error: error.message
        });
    }
}