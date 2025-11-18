abstract class SalesEvent {
  const SalesEvent();
}

class LoadSales extends SalesEvent {
  final int page;
  final int limit;
  final String? startDate;
  final String? endDate;

  const LoadSales({
    this.page = 1,
    this.limit = 10,
    this.startDate,
    this.endDate,
  });
}

class CreateSale extends SalesEvent {
  final Map<String, dynamic> saleData;

  const CreateSale(this.saleData);
}

class RefreshSales extends SalesEvent {
  const RefreshSales();
}
