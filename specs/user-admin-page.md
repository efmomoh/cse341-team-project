** # user admin functionality **

** ## Goal **

Create a user admin page that is authenticated, displays data based on user roles, backed by api routes, updates and delete user information by authorized personnel.

** ## Data Model **
MongoDB database: Existing Kizuna Rail team database
collections: `users`, `roles`

** ## Routes **

** ### EJS Route: GET /user-admin-page.ejs **
Purpose: Display the user admin page.

** ### API Routes **

** GET /api/users **
purpose: returns a list of all users if the requester is an `admin` and returns a single user if requester is a `customer`
- requires authentication

success:
- Status code: `200`
- Response body: an array of users for the requester if `admin` or a single user

- Status code: `500`
- Response body: an error message

- Status code: `404`
- Response body: an error message if no users are found

** PUT /api/users/{id} **
Purpose: Update a user's information.
- requires authentication and authorization 

success:
- Status code: `200`
- Response body: a success message

- Status code: `400`
- Response body: an error message if the request is invalid

-Status code : `404`
-Response body: an error message if the user is not found

- Status code: `500`
- Response body: an error message

- Status code: `403`
- Response body: an error message if user is unauthorized

** DELETE /api/users/{id} **
Purpose: Delete a user.
- requires authentication

success:
- Status code: `203`
- Response body: a success message

- Status code: `400`
- Response body: an error message if the request is invalid

-Status code : `404`
-Response body: an error message if the user is not found

- Status code: `500`
- Response body: an error message

- Status code: `403`
- Response body: an error message if user is unauthorized

** ## MVC Structure **
- Model: `src/models/schemas/users.js` existing model schema
- View: `src/views/auth/user-admin-page.ejs` contains template and a js file `public/js/user-admin-page.js` for client-side logic
- Controller: `src/controllers/user-admin.js` contains the logic for the api routes and ejs route:
- `UserAdminPageHandler`: Display the user admin page.
- `getAllUsersHandler`: Get all users from the database.
- `updateUserHandler`: Update a user's information.
- `deleteUserHandler`: Delete a user.

** ### Data validation **
- package: `express-validator`
Manual validation is performed in the controller for the update and delete routes to ensure that the userId is provided and that the user is authorized to perform the action.

** ### signed in user **
`Admins` and `customers` can access the pages. User-only  information are displayed using `req.session.user` and `res.locals.user` to determine the role of the signed-in user. The admin can view all users and perform update and delete actions, while a customer can only view their own information.

** ## Files Affected **
- `src/views/auth/user-admin-page.ejs`
- `src/controllers/user-admin.js`
- `public/js/user-admin-page.js`
- `src/routes/api-routes.js`
- `src/routes/ejs-routes.js`
- `src/specs/user-admin-page.md`
- `public/css/admin-page.css` (new file for styling the user admin page)

** ## Note **
install `express-validator` package if not already installed. This package is used for data validation in the controller.

** ## Test plan **
- `GET /user-admin-page.ejs` returns the user admin page for authenticated users
- `GET /api/users` returns a list of all users for admin users
- `GET /api/users` returns a single user for customer users
- `PUT /api/users/{id}` updates a user's information for authorized users
- `DELETE /api/users/{id}` deletes a user for authorized users
- `Admins` can view all users and perform update and delete actions
- `Customers` can only view their own information and can perform update or delete actions on their own account
- `Admin dashboard` page contains a link to the user admin page
- unauthenticated users are redirected to the login page when trying to access the user admin page or api routes

