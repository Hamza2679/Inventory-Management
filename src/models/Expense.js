export class Expense {
  constructor({
    id,
    amount,
    type,
    description,
    frequency,
    expense_date,
    created_by,
    created_by_name,
    createdAt,
    updatedAt,
    // Ethiopian calendar fields
    expenseDateEthiopian,
    expenseDateEthiopianFormatted,
  }) {
    this.id = id;
    this.amount = amount;
    this.type = type;
    this.description = description;
    this.frequency = frequency;
    this.expense_date = expense_date;
    this.created_by = created_by;
    this.created_by_name = created_by_name;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
    // Ethiopian calendar fields
    this.expenseDateEthiopian = expenseDateEthiopian;
    this.expenseDateEthiopianFormatted = expenseDateEthiopianFormatted;
  }

  static fromJson(json) {
    return new Expense({
      id: json.id || json._id,
      amount: typeof json.amount === 'number' ? json.amount : parseFloat(json.amount || 0),
      type: json.expense_type || json.type,
      description: json.description || null,
      frequency: json.frequency || null,
      expense_date: json.expense_date ? new Date(json.expense_date) : (json.expenseDate ? new Date(json.expenseDate) : new Date()),
      created_by: json.created_by || json.createdBy || null,
      created_by_name: json.created_by_name || json.createdByName || null,
      createdAt: json.created_at ? new Date(json.created_at) : (json.createdAt ? new Date(json.createdAt) : new Date()),
      updatedAt: json.updated_at ? new Date(json.updatedAt) : (json.updatedAt ? new Date(json.updatedAt) : new Date()),
      // Ethiopian calendar fields
      expenseDateEthiopian: json.expenseDateEthiopian || json.expense_date_ethiopian || null,
      expenseDateEthiopianFormatted: json.expenseDateEthiopianFormatted || json.expense_date_ethiopian_formatted || null,
    });
  }

  toJson() {
    return {
      id: this.id,
      amount: this.amount,
      type: this.type,
      description: this.description,
      frequency: this.frequency,
      expense_date: this.expense_date?.toISOString(),
      created_at: this.createdAt?.toISOString(),
      updated_at: this.updatedAt?.toISOString(),
    };
  }

  copyWith({
    id = this.id,
    amount = this.amount,
    type = this.type,
    description = this.description,
    frequency = this.frequency,
    expense_date = this.expense_date,
    created_by = this.created_by,
    createdAt = this.createdAt,
    updatedAt = this.updatedAt,
      expenseDateEthiopian = this.expenseDateEthiopian,
      expenseDateEthiopianFormatted = this.expenseDateEthiopianFormatted,
  }) {
    return new Expense({
      id,
      amount,
      type,
      description,
      frequency,
      expense_date,
      created_by,
      createdAt,
      updatedAt,
      expenseDateEthiopian,
      expenseDateEthiopianFormatted,
    });
  }
}

