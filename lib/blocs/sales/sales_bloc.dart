import 'package:flutter_bloc/flutter_bloc.dart';

import 'package:inventory_management/models/sale.dart';
import 'package:inventory_management/repositories/sales_repository.dart';
import 'package:inventory_management/blocs/sales/sales_event.dart';
import 'package:inventory_management/blocs/sales/sales_state.dart';

class SalesBloc extends Bloc<SalesEvent, SalesState> {
  final SalesRepository _salesRepository;

  SalesBloc(this._salesRepository) : super(const SalesInitial()) {
    on<LoadSales>(_onLoadSales);
    on<CreateSale>(_onCreateSale);
    on<RefreshSales>(_onRefreshSales);
  }

  Future<void> _onLoadSales(
    LoadSales event,
    Emitter<SalesState> emit,
  ) async {
    emit(const SalesLoading());
    try {
      final response = await _salesRepository.getSales(
        page: event.page,
        limit: event.limit,
        startDate: event.startDate,
        endDate: event.endDate,
      );
      
      final sales = (response['data'] as List)
          .map((json) => Sale.fromJson(json))
          .toList();
      
      final currentPage = response['currentPage'] ?? 1;
      final totalPages = response['totalPages'] ?? 1;
      final hasReachedMax = currentPage >= totalPages;
      
      emit(SalesLoaded(
        sales: sales,
        currentPage: currentPage,
        totalPages: totalPages,
        hasReachedMax: hasReachedMax,
      ));
    } catch (e) {
      emit(SalesError(e.toString()));
    }
  }

  Future<void> _onCreateSale(
    CreateSale event,
    Emitter<SalesState> emit,
  ) async {
    emit(const SalesLoading());
    try {
      final sale = await _salesRepository.createSale(event.saleData);
      emit(SaleCreated(sale));
    } catch (e) {
      emit(SalesError(e.toString()));
    }
  }

  Future<void> _onRefreshSales(
    RefreshSales event,
    Emitter<SalesState> emit,
  ) async {
    add(const LoadSales());
  }
}
