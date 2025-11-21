export class Expense {
  constructor({
    id,
    amount,
    type,
    description,
    frequency,
    expense_date,
    created_by,
    createdAt,
    updatedAt,
  }) {
    this.id = id;
    this.amount = amount;
    this.type = type;
    this.description = description;
    this.frequency = frequency;
    this.expense_date = expense_date;
    this.created_by = created_by;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  static fromJson(json) {
    return new Expense({
      id: json.id || json._id,
      amount: typeof json.amount === 'number' ? json.amount : parseFloat(json.amount || 0),
      type: json.type,
      description: json.description || null,
      frequency: json.frequency || null,
      expense_date: json.expense_date ? new Date(json.expense_date) : (json.expenseDate ? new Date(json.expenseDate) : new Date()),
      created_by: json.created_by || json.createdBy || null,
      createdAt: json.created_at ? new Date(json.created_at) : (json.createdAt ? new Date(json.createdAt) : new Date()),
      updatedAt: json.updated_at ? new Date(json.updated_at) : (json.updatedAt ? new Date(json.updatedAt) : new Date()),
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
    });
  }
}

