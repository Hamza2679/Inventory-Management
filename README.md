# Flutter Inventory Management System

A comprehensive inventory management application built with Flutter and BLoC pattern, designed to work on both web and mobile platforms.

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
  - Total sales
  - Low stock alerts
- Recent activity feed
- Responsive design for all screen sizes

### 📦 Product Management
- Complete CRUD operations for products
- Product details: name, category, description, price, quantity, unit, SKU/barcode
- Image upload support
- Stock management with low-stock alerts
- Search and filter functionality
- Pagination support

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
- Export functionality

### 🔧 Additional Features
- Barcode scanning (mobile only)
- Image picking and upload
- Pull-to-refresh functionality
- Responsive UI for web and mobile
- Form validation
- Error handling

## Tech Stack

- **Frontend**: Flutter 3.0+
- **State Management**: flutter_bloc
- **HTTP Client**: Dio
- **Secure Storage**: flutter_secure_storage
- **UI Components**: Material 3 Design
- **Charts**: fl_chart
- **Image Handling**: image_picker, cached_network_image
- **Barcode Scanning**: flutter_barcode_scanner

## Project Structure

```
lib/
├── blocs/                 # BLoC state management
│   ├── auth/             # Authentication BLoC
│   ├── product/          # Product management BLoC
│   ├── sales/            # Sales management BLoC
│   └── dashboard/        # Dashboard BLoC
├── models/               # Data models
│   ├── user.dart
│   ├── product.dart
│   ├── sale.dart
│   ├── supplier.dart
│   └── dashboard_data.dart
├── repositories/         # Repository layer
│   ├── auth_repository.dart
│   ├── product_repository.dart
│   ├── sales_repository.dart
│   └── dashboard_repository.dart
├── services/            # API services
│   └── api_service.dart
├── screens/             # UI screens
│   ├── login_screen.dart
│   ├── dashboard_screen.dart
│   ├── products_screen.dart
│   ├── sales_screen.dart
│   ├── reports_screen.dart
│   ├── profile_screen.dart
│   └── users_screen.dart
├── widgets/             # Reusable widgets
│   ├── custom_text_field.dart
│   ├── dashboard_card.dart
│   └── responsive_layout.dart
└── main.dart           # Application entry point
```

## Getting Started

### Prerequisites

- Flutter SDK 3.0 or higher
- Dart SDK 3.0 or higher
- Android Studio / VS Code
- Node.js backend running at `https://inventory-management-backend-h29u.onrender.com`

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd inventory-management
```

2. Install dependencies:
```bash
flutter pub get
```

3. Run the application:
```bash
# For web
flutter run -d chrome

# For mobile
flutter run
```

### Backend API

The application connects to a Node.js backend with the following endpoints:

#### Authentication
- `POST /auth/login` - User login
- `POST /auth/logout` - User logout
- `GET /auth/profile` - Get user profile

#### Products
- `GET /products` - Get products with pagination
- `GET /products/:id` - Get single product
- `POST /products` - Create product
- `PUT /products/:id` - Update product
- `DELETE /products/:id` - Delete product
- `PATCH /products/:id/stock` - Update stock

#### Sales
- `GET /sales` - Get sales with pagination
- `POST /sales` - Create sale

#### Dashboard
- `GET /dashboard` - Get dashboard statistics

#### Users (Admin only)
- `GET /users` - Get users
- `POST /users` - Create user
- `PUT /users/:id` - Update user
- `DELETE /users/:id` - Delete user

## Usage

### Login
Use the following demo credentials:
- **Email**: admin@example.com
- **Password**: password123

### Navigation
- **Mobile**: Bottom navigation bar
- **Web/Tablet**: Navigation rail on the left
- **Admin users** see additional "Users" tab

### Key Features

1. **Product Management**
   - Add new products with images
   - Update stock levels
   - Search and filter products
   - Delete products with confirmation

2. **Sales Recording**
   - Select products from inventory
   - Enter customer details
   - Automatic stock deduction
   - Sales history tracking

3. **Reports**
   - View sales analytics
   - Monitor low stock items
   - Track top-performing products

4. **User Management** (Admin only)
   - Create new users
   - Assign roles
   - Manage user permissions

## Security Features

- JWT token authentication
- Secure token storage using flutter_secure_storage
- Role-based access control
- Input validation and sanitization
- HTTPS communication with backend

## Responsive Design

The application is fully responsive and works on:
- **Mobile**: Android and iOS devices
- **Tablet**: iPad and Android tablets
- **Web**: Desktop browsers (Chrome, Firefox, Safari, Edge)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions, please open an issue in the repository.
