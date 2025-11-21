# React Inventory Management System

A comprehensive inventory management application built with React, Redux Toolkit, and Material-UI.

> **Note**: This project was migrated from Flutter to React. All Flutter/Dart files have been removed.

## Features

### 🔐 Authentication
- Secure login with email and password
- JWT token-based authentication
- Role-based access control (Admin/Staff)
- Auto-logout on token expiration

### 📊 Dashboard
- Real-time summary cards showing:
  - Total products count
  - Total stock value
  - Categories count
  - Average price
- Recent activity feed
- Responsive design for all screen sizes

### 📦 Product Management
- Complete CRUD operations for products
- Product details: name, category, description, price, quantity, unit, SKU/barcode
- Stock management with low-stock alerts
- Search and filter functionality

### 🛒 Sales Management
- Record new sales with product selection
- Customer information tracking
- Sales history with filtering
- Real-time stock updates

### 👥 User Management (Admin Only)
- Create, edit, and delete users
- Role assignment (Admin/Staff)
- User profile management

### 📈 Reports & Analytics
- Sales reports with charts
- Low stock reports
- Top-performing products
- Visual analytics with Recharts

### 🔧 Additional Features
- Responsive UI for web
- Form validation with React Hook Form + Yup
- Error handling
- Dark/Light theme switching

## Tech Stack

- **Frontend**: React 18.2+
- **State Management**: Redux Toolkit + RTK Query
- **HTTP Client**: Axios
- **Storage**: localStorage
- **UI Components**: Material-UI (MUI) v5
- **Charts**: Recharts
- **Routing**: React Router v6
- **Form Handling**: React Hook Form + Yup
- **Build Tool**: Vite

## Project Structure

```
src/
├── components/          # Reusable components
│   ├── AuthWrapper.jsx
│   ├── CustomTextField.jsx
│   ├── DashboardCard.jsx
│   ├── DashboardLayout.jsx
│   └── ResponsiveLayout.jsx
├── models/             # Data models
│   ├── User.js
│   ├── Product.js
│   ├── Sale.js
│   ├── Supplier.js
│   └── DashboardData.js
├── pages/              # Page components
│   ├── Dashboard.jsx
│   ├── Login.jsx
│   ├── Products.jsx
│   ├── Sales.jsx
│   ├── Reports.jsx
│   ├── Users.jsx
│   ├── Profile.jsx
│   └── Splash.jsx
├── services/           # API services
│   └── api.js
├── store/              # Redux store
│   ├── api/            # RTK Query API slices
│   │   ├── apiSlice.js
│   │   ├── productsApi.js
│   │   ├── salesApi.js
│   │   ├── dashboardApi.js
│   │   ├── usersApi.js
│   │   └── reportsApi.js
│   ├── slices/         # Redux slices
│   │   ├── authSlice.js
│   │   └── themeSlice.js
│   └── store.js
├── theme/              # MUI theme configuration
│   └── theme.js
├── utils/              # Utilities
│   ├── constants.js
│   └── validators.js
├── App.jsx             # Main app component
└── main.jsx            # Application entry point
```

## Getting Started

### Prerequisites

- Node.js 16+ and npm/yarn
- Backend API running at `https://inventory-management-backend-h29u.onrender.com/api`

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd inventory-management
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:3000`

### Build for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

### Preview Production Build

```bash
npm run preview
```

## Usage

### Login
Use the following demo credentials:
- **Email**: admin@example.com
- **Password**: Admin@123

### Navigation
- **Mobile**: Bottom navigation bar
- **Desktop/Tablet**: Navigation drawer on the left
- **Admin users** see additional "Users" tab

### Key Features

1. **Product Management**
   - Add new products
   - Update stock levels
   - Search and filter products
   - Delete products with confirmation

2. **Sales Recording**
   - Select products from inventory
   - Enter customer details
   - Automatic stock deduction
   - Sales history tracking

3. **Reports**
   - View sales analytics with charts
   - Monitor low stock items
   - Track top-performing products

4. **User Management** (Admin only)
   - Create new users
   - Assign roles
   - Manage user permissions

## Backend API

The application connects to a REST API with the following endpoints:

### Authentication
- `POST /auth/login` - User login
- `GET /auth/me` - Get user profile

### Products
- `GET /products` - Get products
- `GET /products/:id` - Get single product
- `POST /products` - Create product
- `PUT /products/:id` - Update product
- `DELETE /products/:id` - Delete product
- `PUT /products/:id/stock` - Update stock

### Sales
- `GET /sales` - Get sales with pagination
- `POST /sales` - Create sale

### Dashboard
- `GET /dashboard` - Get dashboard statistics

### Users (Admin only)
- `GET /users` - Get users
- `POST /users` - Create user
- `PUT /users/:id` - Update user
- `DELETE /users/:id` - Delete user

### Reports
- `GET /reports/low-stock` - Get low stock report
- `GET /reports/stock` - Get stock report
- `GET /reports/sales` - Get sales report
- `GET /reports/profit-loss` - Get profit/loss report

## Security Features

- JWT token authentication
- Token storage in localStorage
- Role-based access control
- Input validation and sanitization
- HTTPS communication with backend

## Responsive Design

The application is fully responsive and works on:
- **Mobile**: Small screens with bottom navigation
- **Tablet**: Medium screens with drawer navigation
- **Desktop**: Large screens with permanent drawer

## Development

### Code Style
- ESLint for linting
- Prettier for code formatting

### State Management
- Redux Toolkit for global state
- RTK Query for API calls and caching
- Local component state for UI-only state

## Migration Notes

This project was migrated from Flutter to React. See `MIGRATION_SUMMARY.md` for details about the migration process.

## License

This project is licensed under the MIT License.

## Support

For support and questions, please open an issue in the repository.
