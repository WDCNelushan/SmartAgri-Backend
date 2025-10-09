# SmartAgri-Backend

## Available Postman Collections

### 1. Update Farmer & Officer Details
**File**: `postman-collection-update-farmer-officer.json`
**Documentation**: `UPDATE_FARMER_OFFICER_TESTING_GUIDE.md`

Comprehensive collection for testing profile update functionality for:
- Farmer profile updates (including farm pictures)
- Buyer profile updates (including shop details) 
- Driver profile updates (including vehicle details)
- Agricultural Officer profile updates
- File upload testing for profile and role-specific pictures
- Input validation and error handling tests

### 2. Other Collections
- `postman-collection-farmers-drivers.json` - Tests for getting farmers and drivers
- `postman-collection-officer-image-upload.json` - Officer image upload testing
- `postman-collection-user-image-upload.json` - User image upload testing
- `postman-collection-aboutus.json` - About us content management testing

### Environment Setup
Use `postman-environment.json` for environment variables including:
- `base_url` - API base URL (default: http://localhost:5000)
- `auth_token` - Authentication tokens (auto-set by login requests)

### Testing Guidelines
1. Import the collection and environment files into Postman
2. Set up your local environment variables
3. Run authentication requests first to set tokens
4. Follow the sequential testing approach outlined in each collection's documentation

For detailed testing instructions, refer to the individual documentation files for each collection.
