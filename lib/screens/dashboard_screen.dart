import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:inventory_management/blocs/auth/auth_bloc.dart';
import 'package:inventory_management/blocs/auth/auth_event.dart';
import 'package:inventory_management/blocs/auth/auth_state.dart';
import 'package:inventory_management/blocs/product/product_bloc.dart';
import 'package:inventory_management/blocs/product/product_event.dart';
import 'package:inventory_management/blocs/product/product_state.dart';
import 'package:inventory_management/blocs/theme/theme_bloc.dart';
import 'package:inventory_management/screens/products_screen.dart';
import 'package:inventory_management/screens/profile_screen.dart';
import 'package:inventory_management/screens/reports_screen.dart';
import 'package:inventory_management/screens/sales_screen.dart';
import 'package:inventory_management/screens/users_screen.dart';
import 'package:inventory_management/widgets/dashboard_card.dart';
import 'package:inventory_management/widgets/responsive_layout.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  int _currentIndex = 0;

  final List<Widget> _screens = [
    const DashboardHome(),
    const ProductsScreen(),
    const SalesScreen(),
    const ReportsScreen(),
    const ProfileScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, authState) {
        if (authState is AuthAuthenticated) {
          final screens = List<Widget>.from(_screens);
          
          // Add Users screen for admin users
          if (authState.user.isAdmin) {
            screens.insert(3, const UsersScreen());
          }

          final isDark = Theme.of(context).brightness == Brightness.dark;
          
          return Scaffold(
            appBar: AppBar(
              title: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: const Color(0xFF0CC7E8).withOpacity(0.1),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: const Icon(
                      Icons.inventory_2,
                      color: Color(0xFF0CC7E8),
                      size: 24,
                    ),
                  ),
                  const SizedBox(width: 12),
                  const Text(
                    'Inventory Management',
                    style: TextStyle(
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
              actions: [
                BlocBuilder<ThemeBloc, ThemeState>(
                  builder: (context, themeState) {
                    return IconButton(
                      icon: Icon(
                        themeState.themeMode == ThemeMode.dark 
                          ? Icons.light_mode 
                          : Icons.dark_mode,
                        color: isDark ? Colors.grey[400] : Colors.grey[700],
                      ),
                      onPressed: () {
                        context.read<ThemeBloc>().add(ToggleTheme());
                      },
                    );
                  },
                ),
                IconButton(
                  icon: Icon(
                    Icons.logout,
                    color: isDark ? Colors.grey[400] : Colors.grey[700],
                  ),
                  onPressed: () {
                    showDialog(
                      context: context,
                      builder: (context) => AlertDialog(
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(16),
                        ),
                        title: const Text(
                          'Logout',
                          style: TextStyle(
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        content: const Text('Are you sure you want to logout?'),
                        actions: [
                          TextButton(
                            onPressed: () => Navigator.pop(context),
                            child: const Text('Cancel'),
                          ),
                          ElevatedButton(
                            onPressed: () {
                              Navigator.pop(context);
                              context.read<AuthBloc>().add(const LogoutRequested());
                            },
                            child: const Text('Logout'),
                          ),
                        ],
                      ),
                    );
                  },
                ),
              ],
            ),
            body: ResponsiveLayout(
              mobile: screens[_currentIndex],
              tablet: Row(
                children: [
                  NavigationRail(
                    selectedIndex: _currentIndex,
                    onDestinationSelected: (index) {
                      setState(() {
                        _currentIndex = index;
                      });
                    },
                    labelType: NavigationRailLabelType.all,
                    destinations: [
                      const NavigationRailDestination(
                        icon: Icon(Icons.dashboard),
                        label: Text('Dashboard'),
                      ),
                      const NavigationRailDestination(
                        icon: Icon(Icons.inventory_2),
                        label: Text('Products'),
                      ),
                      const NavigationRailDestination(
                        icon: Icon(Icons.shopping_cart),
                        label: Text('Sales'),
                      ),
                      if (authState.user.isAdmin)
                        const NavigationRailDestination(
                          icon: Icon(Icons.people),
                          label: Text('Users'),
                        ),
                      const NavigationRailDestination(
                        icon: Icon(Icons.analytics),
                        label: Text('Reports'),
                      ),
                      const NavigationRailDestination(
                        icon: Icon(Icons.person),
                        label: Text('Profile'),
                      ),
                    ],
                  ),
                  const VerticalDivider(thickness: 1, width: 1),
                  Expanded(child: screens[_currentIndex]),
                ],
              ),
              desktop: Row(
                children: [
                  NavigationRail(
                    selectedIndex: _currentIndex,
                    onDestinationSelected: (index) {
                      setState(() {
                        _currentIndex = index;
                      });
                    },
                    labelType: NavigationRailLabelType.all,
                    destinations: [
                      const NavigationRailDestination(
                        icon: Icon(Icons.dashboard),
                        label: Text('Dashboard'),
                      ),
                      const NavigationRailDestination(
                        icon: Icon(Icons.inventory_2),
                        label: Text('Products'),
                      ),
                      const NavigationRailDestination(
                        icon: Icon(Icons.shopping_cart),
                        label: Text('Sales'),
                      ),
                      if (authState.user.isAdmin)
                        const NavigationRailDestination(
                          icon: Icon(Icons.people),
                          label: Text('Users'),
                        ),
                      const NavigationRailDestination(
                        icon: Icon(Icons.analytics),
                        label: Text('Reports'),
                      ),
                      const NavigationRailDestination(
                        icon: Icon(Icons.person),
                        label: Text('Profile'),
                      ),
                    ],
                  ),
                  const VerticalDivider(thickness: 1, width: 1),
                  Expanded(child: screens[_currentIndex]),
                ],
              ),
            ),
            bottomNavigationBar: ResponsiveLayout.isMobile(context)
                ? Container(
                    decoration: BoxDecoration(
                      color: isDark ? const Color(0xFF1E1E1E) : Colors.white,
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withOpacity(0.1),
                          blurRadius: 8,
                          offset: const Offset(0, -2),
                        ),
                      ],
                    ),
                    child: BottomNavigationBar(
                      currentIndex: _currentIndex,
                      onTap: (index) {
                        setState(() {
                          _currentIndex = index;
                        });
                      },
                      type: BottomNavigationBarType.fixed,
                      backgroundColor: Colors.transparent,
                      elevation: 0,
                      selectedItemColor: const Color(0xFF0CC7E8),
                      unselectedItemColor: isDark ? Colors.grey[600] : Colors.grey[500],
                      selectedLabelStyle: const TextStyle(
                        fontWeight: FontWeight.w600,
                        fontSize: 12,
                      ),
                      unselectedLabelStyle: const TextStyle(
                        fontWeight: FontWeight.w500,
                        fontSize: 12,
                      ),
                      items: [
                        const BottomNavigationBarItem(
                          icon: Icon(Icons.dashboard),
                          label: 'Dashboard',
                        ),
                        const BottomNavigationBarItem(
                          icon: Icon(Icons.inventory_2),
                          label: 'Products',
                        ),
                        const BottomNavigationBarItem(
                          icon: Icon(Icons.shopping_cart),
                          label: 'Sales',
                        ),
                        if (authState.user.isAdmin)
                          const BottomNavigationBarItem(
                            icon: Icon(Icons.people),
                            label: 'Users',
                          ),
                        const BottomNavigationBarItem(
                          icon: Icon(Icons.analytics),
                          label: 'Reports',
                        ),
                        const BottomNavigationBarItem(
                          icon: Icon(Icons.person),
                          label: 'Profile',
                        ),
                      ],
                    ),
                  )
                : null,
          );
        }
        return const Scaffold(
          body: Center(
            child: CircularProgressIndicator(),
          ),
        );
      },
    );
  }
}

class DashboardHome extends StatefulWidget {
  const DashboardHome({super.key});

  @override
  State<DashboardHome> createState() => _DashboardHomeState();
}

class _DashboardHomeState extends State<DashboardHome> {
  @override
  void initState() {
    super.initState();
    context.read<ProductBloc>().add(const LoadProducts());
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    
    return Scaffold(
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Dashboard',
              style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                fontWeight: FontWeight.bold,
                color: isDark ? Colors.white : Colors.black87,
              ),
            ),
            const SizedBox(height: 24),
            BlocBuilder<ProductBloc, ProductState>(
              builder: (context, state) {
                int totalProducts = 0;
                double totalValue = 0;
                
                if (state is ProductsLoaded) {
                  totalProducts = state.products.length;
                  totalValue = state.products.fold(0, (sum, product) => sum + product.price);
                }
                
                return GridView.count(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  crossAxisCount: ResponsiveLayout.isMobile(context) ? 2 : 4,
                  crossAxisSpacing: 16,
                  mainAxisSpacing: 16,
                  childAspectRatio: 1.5,
                  children: [
                    DashboardCard(
                      title: 'Total Products',
                      value: totalProducts.toString(),
                      icon: Icons.inventory_2,
                      color: const Color(0xFF0CC7E8),
                    ),
                    DashboardCard(
                      title: 'Total Value',
                      value: '\$${totalValue.toStringAsFixed(2)}',
                      icon: Icons.attach_money,
                      color: Colors.green,
                    ),
                    DashboardCard(
                      title: 'Categories',
                      value: state is ProductsLoaded 
                        ? state.products.map((p) => p.category).toSet().length.toString()
                        : '0',
                      icon: Icons.category,
                      color: Colors.orange,
                    ),
                    DashboardCard(
                      title: 'Average Price',
                      value: state is ProductsLoaded && state.products.isNotEmpty
                        ? '\$${(totalValue / totalProducts).toStringAsFixed(2)}'
                        : '\$0.00',
                      icon: Icons.analytics,
                      color: Colors.purple,
                    ),
                  ],
                );
              },
            ),
            const SizedBox(height: 32),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Recent Activity',
                      style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 16),
                    const ListTile(
                      leading: Icon(Icons.shopping_cart, color: Colors.green),
                      title: Text('New sale recorded'),
                      subtitle: Text('Product: Laptop - Quantity: 2'),
                      trailing: Text('2 min ago'),
                    ),
                    const ListTile(
                      leading: Icon(Icons.inventory_2, color: Colors.blue),
                      title: Text('Stock updated'),
                      subtitle: Text('Product: Mouse - New quantity: 50'),
                      trailing: Text('15 min ago'),
                    ),
                    const ListTile(
                      leading: Icon(Icons.warning, color: Colors.orange),
                      title: Text('Low stock alert'),
                      subtitle: Text('Product: Keyboard - Quantity: 5'),
                      trailing: Text('1 hour ago'),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
