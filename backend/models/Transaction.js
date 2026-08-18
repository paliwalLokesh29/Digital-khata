const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    // ==========================================
    // TRANSACTION KIS SHOPKEEPER KI HAI
    // ==========================================

    shopkeeper: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shopkeeper",
      required: true,
      index: true,
    },

    // ==========================================
    // CUSTOMER
    // ==========================================

    // Kis customer ki transaction hai
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },

    // ==========================================
    // PRODUCT
    // ==========================================

    // Inventory ka kaunsa product tha
    // Payment transaction mein product nahi hoga
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      default: null,
    },

    // Product ka naam transaction ke time save rahega
    item: {
      type: String,
      required: true,
      trim: true,
    },

    // Ek product ki price transaction ke time
    // Payment ke liye 0 rahegi
    price: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Kitni quantity li
    quantity: {
      type: Number,
      default: 1,
      min: 1,
    },

    // Total transaction amount
    // Example: ₹10 × 2 = ₹20
    amount: {
      type: Number,
      required: true,
      min: 1,
    },

    // UDHAAR ya PAYMENT
    type: {
      type: String,
      enum: ["UDHAAR", "PAYMENT"],
      required: true,
    },

    // Optional note
    note: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const Transaction = mongoose.model(
  "Transaction",
  transactionSchema
);

module.exports = Transaction;