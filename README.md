# TodoApp-DRF

A simple todo app with minimal frontend and Django REST Framework API with simple signup and login and home and profile pages with JWT authentication and have Swagger API doc and Redoc API.

## 🚀 Features

- Add new todos
- Mark todos as done
- Delete todos
- User authentication (signup/login)
- JWT token-based authentication
- User profile page
- RESTful API with Django REST Framework
- Interactive API documentation (Swagger & ReDoc)

## 🎥 Demo Video

https://github.com/user-attachments/assets/ca58552f-5311-4a20-978d-8817a3e42922

<!-- Alternative: If you prefer a clickable thumbnail -->
<!-- [![Watch Demo](https://img.shields.io/badge/▶-Watch%20Demo-red?style=for-the-badge)](https://github.com/MahdiLatifi/TodoApp-DRF/assets/YOUR_USER_ID/your-video-file.mp4) -->

## 🛠️ Tech Stack

**Frontend:**
- HTML
- CSS
- JavaScript

**Backend:**
- Django REST Framework (DRF)
- JWT Authentication

**Database:**
- SQLite

## 📋 Prerequisites

Before running this project, make sure you have:
- Docker
- Docker Compose

## 🏃 How to Run Locally

1. Clone the repository:
```bash
git clone https://github.com/MahdiLatifi/TodoApp-DRF.git
cd TodoApp-DRF
```

2. Run with Docker Compose:
```bash
docker-compose up --build
```

3. Access the application:
- Frontend: `http://localhost:8000`
- Swagger API Documentation: `http://localhost:8000/swagger/`
- ReDoc API Documentation: `http://localhost:8000/redoc/`

## 🔧 Environment Variables

Environment variables are configured in `docker-compose.yml`. No additional configuration needed for local development.

## 📚 API Documentation

Once the application is running, you can explore the API using:

- **Swagger UI**: Interactive API documentation at `/swagger/`
- **ReDoc**: Alternative API documentation at `/redoc/`

### Main API Endpoints

**Authentication**
- `POST /api/v1/auth/signup/` - User registration
  - Body: `{ "username": "string", "password": "string", "password2": "string" }`
- `POST /api/v1/auth/login/` - User login (obtain JWT tokens)
  - Body: `{ "username": "string", "password": "string" }`
  - Returns: `{ "access": "token", "refresh": "token" }`
- `POST /api/v1/auth/token/refresh/` - Refresh access token
  - Body: `{ "refresh": "string" }`
  - Returns: `{ "access": "token" }`
- `POST /api/v1/auth/verify/` - Verify token validity
  - Body: `{ "token": "string" }`

**User Profile**
- `GET /api/v1/auth/profile/` - Get user profile
- `PATCH /api/v1/auth/profile/` - Update user profile
  - Body: `{ "first_name": "string", "last_name": "string", "email": "string" }`

**Todos**
- `GET /api/v1/todos/` - List all todos for authenticated user
- `POST /api/v1/todos/` - Create a new todo
  - Body: `{ "title": "string" }`
- `GET /api/v1/todos/{id}/` - Get a specific todo
- `PUT /api/v1/todos/{id}/` - Update a todo
  - Body: `{ "title": "string", "is_complete": boolean }`
- `PATCH /api/v1/todos/{id}/` - Partially update a todo
- `PATCH /api/v1/todos/{id}/toggle/` - Toggle todo completion status
- `DELETE /api/v1/todos/{id}/` - Delete a todo

## 🎯 Target Audience

This project is designed for **beginners** and serves as a **training/learning resource** for:
- Learning Django REST Framework
- Understanding JWT authentication
- Building full-stack applications with minimal frontend
- Working with Docker containerization

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👤 Author

**GitHub**: [@MahdiLatifi](https://github.com/MahdiLatifi)

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! Feel free to check the issues page.

## ⭐ Show your support

Give a ⭐️ if this project helped you learn something new!

---

**Note**: This is a learning project and is not intended for production use.