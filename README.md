# The Third Wheel Backend

A real-time chat application backend built with Express.js, Socket.IO, and MongoDB for connecting stressed individuals with dedicated support staff.

## Features

- **Real-time messaging** using Socket.IO
- **User authentication** with JWT tokens
- **Role-based access control** (End User, Employee, Admin)
- **Chat management** with status tracking
- **Admin dashboard** with statistics and user management
- **Rating system** for chat sessions
- **Online/offline status** tracking

## User Types

1. **End Users** - Stressed individuals seeking support
2. **Employees** - Support staff who chat with end users
3. **Admin** - Super admin to manage users and view statistics

## Tech Stack

- **Node.js** & **Express.js** - Server framework
- **Socket.IO** - Real-time communication
- **MongoDB** & **Mongoose** - Database
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **Helmet** - Security middleware

## Setup Instructions

### Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or cloud)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd the_third_wheel_backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment setup**
   ```bash
   cp env.example .env
   ```
   
   Edit `.env` file with your configuration:
   ```
   PORT=3000
   MONGODB_URI=mongodb://localhost:27017/third_wheel_chat
   JWT_SECRET=your_jwt_secret_key_here
   NODE_ENV=development
   ```

4. **Start the server**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/verify` - Verify token
- `POST /api/auth/logout` - User logout

### Users
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `GET /api/users/employees` - Get all employees
- `GET /api/users/all` - Get all users (admin only)
- `PUT /api/users/:userId/status` - Update user status (admin only)
- `DELETE /api/users/:userId` - Delete user (admin only)

### Chats
- `POST /api/chats/create` - Create new chat (end user only)
- `GET /api/chats/my-chats` - Get user's chats
- `GET /api/chats/:chatId` - Get specific chat
- `POST /api/chats/:chatId/messages` - Add message to chat
- `PUT /api/chats/:chatId/read` - Mark messages as read
- `PUT /api/chats/:chatId/status` - Update chat status (employee only)
- `POST /api/chats/:chatId/rate` - Rate chat (end user only)

### Admin
- `GET /api/admin/dashboard` - Get dashboard statistics
- `GET /api/admin/chats` - Get all chats
- `GET /api/admin/chat-stats` - Get chat statistics
- `GET /api/admin/employee-performance` - Get employee performance
- `POST /api/admin/create-employee` - Create new employee
- `PUT /api/admin/employees/:employeeId` - Update employee

## Socket.IO Events

### Client to Server
- `join_room` - Join a chat room
- `send_message` - Send a message
- `typing` - User is typing
- `stop_typing` - User stopped typing

### Server to Client
- `receive_message` - Receive a new message
- `user_typing` - Another user is typing
- `user_stop_typing` - Another user stopped typing

## Database Models

### User
- Basic info (name, email, username)
- User type (end_user, employee, admin)
- Online status and last seen
- Employee-specific: department
- End user-specific: stress level, preferred topics

### Chat
- Room ID and participants
- Messages array with sender info
- Status (active, paused, closed)
- Topic and stress level
- Rating and feedback
- Typing indicators

## Security Features

- **JWT authentication** for all protected routes
- **Password hashing** with bcrypt
- **Rate limiting** to prevent abuse
- **Helmet** for security headers
- **CORS** configuration
- **Input validation** and sanitization

## Development

### Scripts
- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm test` - Run tests (to be implemented)

### Environment Variables
- `PORT` - Server port (default: 3000)
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secret key for JWT tokens
- `NODE_ENV` - Environment (development/production)

## Deployment

1. Set up MongoDB (local or cloud)
2. Configure environment variables
3. Install dependencies: `npm install`
4. Start the server: `npm start`

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

ISC License