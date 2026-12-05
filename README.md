# FoundIt – Campus Lost & Found Portal

A web-based Campus Lost and Found Portal that helps students report, search for, and recover misplaced belongings within their campus.

FoundIt makes the process easier through item reporting, smart matching, claim management, and an administrative dashboard.

## Features

### 1. User Authentication
- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Protected routes for authenticated users.

### 2. Lost & Found Reporting
- Report lost and found belongings.
- Add item name, category, description, location, date, and optional image URL.
- Store reports in MongoDB.

### 3. Search and Filtering
- Search items using keywords.
- Filter by category and item type.
- Browse recently reported items.

### 4. Smart Match Finder
- Compares lost and found reports.
- Evaluates category, item name, description, location, and date.
- Calculates a match score.
- Displays possible matches to help users identify their belongings.

### 5. Claim Management
- Submit claims for found items.
- View personal claim history.
- Admins can approve or reject claims.

### 6. User Dashboard
- View personal reports and claims.
- Edit existing reports.
- Delete personal reports.

### 7. Admin Dashboard
- View all reported items.
- Update item statuses.
- Review and manage claims.
- View portal statistics:
  - Total items
  - Lost items
  - Found items
  - Pending claims
  - Registered users
  - Claimed items

## Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Website structure |
| CSS3 | Styling and responsive design |
| JavaScript | Frontend functionality |
| Node.js | Backend runtime |
| Express.js | REST API development |
| MongoDB | Database |
| MongoDB Node.js Driver | Database connectivity |
| bcryptjs | Password hashing |
| JSON Web Token | Authentication |
| Postman | API testing |
| Git & GitHub | Version control |

## Project Structure

```text
FoundIt/
│
├── config/
│   └── database.js
│
├── middleware/
│   └── auth.js
│
├── routes/
│   ├── auth.js
│   ├── items.js
│   └── claims.js
│
├── public/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── server.js
├── seed.js
├── package.json
├── package-lock.json
└── .gitignore
```

## Installation and Setup

### Prerequisites
- Node.js and npm
- MongoDB Community Server
- Git

### 1. Clone the repository

```bash
git clone https://github.com/narbaveev-29-hue/FoundIt-Campus-Lost-and-Found.git
```

### 2. Open the project folder

```bash
cd FoundIt-Campus-Lost-and-Found
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure the database connection

Create a `.env` file in the project root (or copy `.env.example`) and set your MongoDB connection string:

```env
MONGODB_URI=mongodb://127.0.0.1:27017
```

For a MongoDB Atlas deployment, use its connection string in `MONGODB_URI` instead. Keep credentials private and do not commit `.env`. If using the local URI above, ensure your local MongoDB server is running.

The application uses the `foundit_db` database.

### 5. Insert sample data

```bash
node seed.js
```

The seed script inserts 10 sample lost and found reports if the items collection is empty.

### 6. Start the application

```bash
npm run dev
```

Alternatively:

```bash
npm start
```

### 7. Open FoundIt

Visit:

http://localhost:3000

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get logged-in user |

### Items

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/items` | Retrieve and search items |
| GET | `/api/items/mine` | Retrieve personal reports |
| GET | `/api/items/:id` | Retrieve one item |
| GET | `/api/items/:id/matches` | Find possible matches |
| POST | `/api/items` | Create a report |
| PATCH | `/api/items/:id` | Edit own report |
| DELETE | `/api/items/:id` | Delete own report |
| GET | `/api/items/admin/all` | Admin: view all reports |
| GET | `/api/items/admin/stats` | Admin: view statistics |
| PATCH | `/api/items/admin/:id/status` | Admin: update item status |

### Claims

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/claims` | Submit a claim |
| GET | `/api/claims/mine` | View personal claims |
| GET | `/api/claims` | Admin: view all claims |
| PATCH | `/api/claims/:id/status` | Admin: approve or reject a claim |

Protected endpoints require a valid JWT in the Authorization header:

```text
Bearer YOUR_TOKEN
```

## Database

FoundIt uses MongoDB with three main collections:

- **users:** Stores registered user information and roles.
- **items:** Stores lost and found reports.
- **claims:** Stores submitted claims and their review statuses.

## Smart Match Finder – Custom Feature

The Smart Match Finder is an additional feature developed for FoundIt.

It compares reports using multiple attributes and calculates a percentage-based similarity score.

The matching criteria include:
- Category similarity
- Item name similarity
- Description similarity
- Location match
- Date proximity

Potential matches are ranked by their scores to help users identify corresponding lost and found reports.

## Future Improvements

- Email notifications for claim updates.
- Image uploads instead of image URLs.
- Advanced matching algorithms.
- Campus building and location maps.
- Deployment for wider campus access.

## Conclusion

FoundIt provides a centralized platform for managing lost and found belongings within a campus. By combining authentication, database management, search, smart matching, and claim workflows, it aims to make recovering misplaced belongings simpler and more efficient.

## Repository

GitHub: https://github.com/narbaveev-29-hue/FoundIt-Campus-Lost-and-Found

##  Deployed application link

https://github.com/narbaveev-29-hue/FoundIt-Campus-Lost-and-Found
