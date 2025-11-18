import 'package:inventory_management/models/product.dart';

abstract class ProductState {
  const ProductState();
}

class ProductInitial extends ProductState {
  const ProductInitial();
}

class ProductLoading extends ProductState {
  const ProductLoading();
}

class ProductsLoaded extends ProductState {
  final List<Product> products;
  final int currentPage;
  final int totalPages;
  final bool hasReachedMax;

  const ProductsLoaded({
    required this.products,
    required this.currentPage,
    required this.totalPages,
    required this.hasReachedMax,
  });

  ProductsLoaded copyWith({
    List<Product>? products,
    int? currentPage,
    int? totalPages,
    bool? hasReachedMax,
  }) {
    return ProductsLoaded(
      products: products ?? this.products,
      currentPage: currentPage ?? this.currentPage,
      totalPages: totalPages ?? this.totalPages,
      hasReachedMax: hasReachedMax ?? this.hasReachedMax,
    );
  }
}

class ProductLoaded extends ProductState {
  final Product product;

  const ProductLoaded(this.product);
}

class ProductCreated extends ProductState {
  final Product product;

  const ProductCreated(this.product);
}

class ProductUpdated extends ProductState {
  final Product product;

  const ProductUpdated(this.product);
}

class ProductDeleted extends ProductState {
  const ProductDeleted();
}

class StockUpdated extends ProductState {
  final Product product;

  const StockUpdated(this.product);
}

class ProductError extends ProductState {
  final String message;

  const ProductError(this.message);
}
