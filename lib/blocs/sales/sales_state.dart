import 'package:inventory_management/models/sale.dart';

abstract class SalesState {
  const SalesState();
}

class SalesInitial extends SalesState {
  const SalesInitial();
}

class SalesLoading extends SalesState {
  const SalesLoading();
}

class SalesLoaded extends SalesState {
  final List<Sale> sales;
  final int currentPage;
  final int totalPages;
  final bool hasReachedMax;

  const SalesLoaded({
    required this.sales,
    required this.currentPage,
    required this.totalPages,
    required this.hasReachedMax,
  });

  SalesLoaded copyWith({
    List<Sale>? sales,
    int? currentPage,
    int? totalPages,
    bool? hasReachedMax,
  }) {
    return SalesLoaded(
      sales: sales ?? this.sales,
      currentPage: currentPage ?? this.currentPage,
      totalPages: totalPages ?? this.totalPages,
      hasReachedMax: hasReachedMax ?? this.hasReachedMax,
    );
  }
}

class SaleCreated extends SalesState {
  final Sale sale;

  const SaleCreated(this.sale);
}

class SalesError extends SalesState {
  final String message;

  const SalesError(this.message);
}
