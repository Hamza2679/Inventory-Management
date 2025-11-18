abstract class ProductEvent {
  const ProductEvent();
}

class LoadProducts extends ProductEvent {
  const LoadProducts();
}

class LoadProduct extends ProductEvent {
  final int id;

  const LoadProduct(this.id);
}

class CreateProduct extends ProductEvent {
  final Map<String, dynamic> productData;

  const CreateProduct(this.productData);
}

class UpdateProduct extends ProductEvent {
  final int id;
  final Map<String, dynamic> productData;

  const UpdateProduct({
    required this.id,
    required this.productData,
  });
}

class DeleteProduct extends ProductEvent {
  final int id;

  const DeleteProduct(this.id);
}

class UpdateStock extends ProductEvent {
  final int id;
  final int quantity;

  const UpdateStock({
    required this.id,
    required this.quantity,
  });
}

class RefreshProducts extends ProductEvent {
  const RefreshProducts();
}
